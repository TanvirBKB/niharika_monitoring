import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim().replace(/^=/, "");
  if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function initialsForName(fullName: string) {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "MM";
  const letters = words.slice(0, 2).map((word) => word[0]?.toUpperCase() ?? "");
  return letters.join("").replace(/[^A-Z]/g, "").slice(0, 2).padEnd(2, "M");
}

async function nextMemberNumber(admin: ReturnType<typeof adminClient>, projectId: string, fullName: string) {
  const prefix = initialsForName(fullName);
  const { data: memberships, error } = await admin
    .from("project_members")
    .select("member_number")
    .eq("project_id", projectId)
    .like("member_number", `${prefix}-%`);

  if (error) throw new Error(error.message);

  let maxSequence = 0;
  for (const membership of memberships ?? []) {
    const match = membership.member_number?.match(new RegExp(`^${prefix}-([0-9]+)$`, "i"));
    if (match) maxSequence = Math.max(maxSequence, Number(match[1]) || 0);
  }
  return `${prefix}-${String(maxSequence + 1).padStart(2, "0")}`;
}

async function requireManager(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  const { data: userData, error } = await supabase.auth.getUser();
  if (error || !userData.user) return null;

  const { data: roles } = await supabase
    .from("user_roles")
    .select("project_id, role")
    .eq("user_id", userData.user.id);

  const managerRole = roles?.find((role) => role.role === "manager");
  return managerRole ? { userId: userData.user.id, projectId: managerRole.project_id } : null;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const manager = await requireManager(supabase);
  if (!manager) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data, error } = await supabase
    .from("membership_requests")
    .select("id, email, full_name, phone, status, requested_at, rejection_reason")
    .eq("project_id", manager.projectId)
    .order("requested_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ requests: data ?? [] });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const manager = await requireManager(supabase);
  if (!manager) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = z.object({
    request_id: z.string().uuid(),
    action: z.enum(["approve", "reject"]),
    member_number: z.string().trim().min(1).max(50).optional(),
    role: z.enum(["manager", "treasurer", "project_administrator", "member"]).default("member"),
    rejection_reason: z.string().trim().max(500).optional(),
  }).safeParse(await request.json());

  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const admin = adminClient();
  const { data: accessRequest, error: requestError } = await admin
    .from("membership_requests")
    .select("id, project_id, email, full_name, phone, status")
    .eq("id", parsed.data.request_id)
    .eq("project_id", manager.projectId)
    .single();

  if (requestError || !accessRequest) {
    return NextResponse.json({
      error: "Request not found",
      detail: requestError?.message ?? "The request ID or project does not match.",
    }, { status: 404 });
  }
  if (accessRequest.status !== "pending") {
    return NextResponse.json({ error: "This request was already reviewed" }, { status: 400 });
  }

  if (parsed.data.action === "reject") {
    const { error } = await admin
      .from("membership_requests")
      .update({
        status: "rejected",
        reviewed_at: new Date().toISOString(),
        reviewed_by: manager.userId,
        rejection_reason: parsed.data.rejection_reason ?? null,
      })
      .eq("id", accessRequest.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  const memberNumber = parsed.data.member_number?.trim()
    || await nextMemberNumber(admin, manager.projectId, accessRequest.full_name);

  const password = randomBytes(6).toString("base64url").replace(/[^a-zA-Z0-9]/g, "").slice(0, 12);
  if (password.length < 8) {
    return NextResponse.json({ error: "Could not generate a secure password" }, { status: 500 });
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: accessRequest.email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: accessRequest.full_name,
      must_change_password: true,
    },
  });

  if (createError || !created.user) {
    return NextResponse.json({ error: createError?.message ?? "Could not create account" }, { status: 400 });
  }

  const userId = created.user.id;
  const { error: profileError } = await admin
    .from("profiles")
    .update({ full_name: accessRequest.full_name, phone: accessRequest.phone })
    .eq("id", userId);

  if (profileError) {
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  const { error: memberError } = await admin
    .from("project_members")
    .insert({
      project_id: accessRequest.project_id,
      user_id: userId,
      member_number: memberNumber,
      is_active: true,
    });

  if (memberError) {
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: memberError.message }, { status: 400 });
  }

  const { error: roleError } = await admin
    .from("user_roles")
    .insert({
      project_id: accessRequest.project_id,
      user_id: userId,
      role: parsed.data.role,
    });

  if (roleError) {
    await admin.from("project_members").delete().eq("project_id", accessRequest.project_id).eq("user_id", userId);
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: roleError.message }, { status: 400 });
  }

  const { error: approvalError } = await admin
    .from("membership_requests")
    .update({
      status: "approved",
      reviewed_at: new Date().toISOString(),
      reviewed_by: manager.userId,
      user_id: userId,
    })
    .eq("id", accessRequest.id);

  if (approvalError) {
    return NextResponse.json({ error: approvalError.message }, { status: 500 });
  }

  await admin.from("audit_logs").insert({
    project_id: accessRequest.project_id,
    actor_id: manager.userId,
    action: "membership_request_approved",
    table_name: "membership_requests",
    record_id: accessRequest.id,
    new_values: { user_id: userId, member_number: memberNumber, role: parsed.data.role },
  });

  return NextResponse.json({
    success: true,
    email: accessRequest.email,
    default_password: password,
    member_number: memberNumber,
  });
}
