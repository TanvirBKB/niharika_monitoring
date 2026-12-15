import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const createSchema = z.object({
  email: z.string().email(),
  full_name: z.string().trim().min(2).max(120),
  member_number: z.string().trim().min(1).max(50),
  role: z.enum(["manager", "treasurer", "project_administrator", "member"]),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(8).max(72),
});

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim().replace(/^=/, "");
  if (!url || !serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function requireManager(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return null;
  }

  const { data: roleRows, error: roleError } = await supabase
    .from("user_roles")
    .select("project_id, role")
    .eq("user_id", userData.user.id)
    .eq("role", "manager");

  if (roleError || !roleRows?.length) {
    return null;
  }

  return { userId: userData.user.id, projectId: roleRows[0].project_id };
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const manager = await requireManager(supabase);
  if (!manager) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: memberships, error: membershipError } = await supabase
    .from("project_members")
    .select("id, user_id, member_number, is_active, created_at")
    .eq("project_id", manager.projectId)
    .order("created_at", { ascending: true });

  if (membershipError) {
    return NextResponse.json({ error: membershipError.message }, { status: 500 });
  }

  const userIds = memberships?.map((item) => item.user_id) ?? [];
  const [{ data: profiles }, { data: roles }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, phone, preferred_language").in("id", userIds),
    supabase.from("user_roles").select("user_id, role").eq("project_id", manager.projectId).in("user_id", userIds),
  ]);

  const profileById = new Map(profiles?.map((profile) => [profile.id, profile]) ?? []);
  const roleById = new Map(roles?.map((role) => [role.user_id, role.role]) ?? []);

  const members = (memberships ?? []).map((membership) => ({
    ...membership,
    profile: profileById.get(membership.user_id) ?? null,
    role: roleById.get(membership.user_id) ?? "member",
  }));

  return NextResponse.json({ members });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const manager = await requireManager(supabase);
  if (!manager) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const admin = adminClient();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.full_name,
      must_change_password: true,
    },
  });

  if (createError || !created.user) {
    return NextResponse.json({ error: createError?.message ?? "Account creation failed" }, { status: 400 });
  }

  const userId = created.user.id;
  const { error: profileError } = await admin
    .from("profiles")
    .update({ full_name: parsed.data.full_name, phone: parsed.data.phone ?? null })
    .eq("id", userId);

  if (profileError) {
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  const { error: memberError } = await admin
    .from("project_members")
    .insert({
      project_id: manager.projectId,
      user_id: userId,
      member_number: parsed.data.member_number,
      is_active: true,
    });

  if (memberError) {
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: memberError.message }, { status: 400 });
  }

  const { error: roleError } = await admin
    .from("user_roles")
    .insert({
      project_id: manager.projectId,
      user_id: userId,
      role: parsed.data.role,
    });

  if (roleError) {
    await admin.from("project_members").delete().eq("project_id", manager.projectId).eq("user_id", userId);
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: roleError.message }, { status: 400 });
  }

  await admin.from("audit_logs").insert({
    project_id: manager.projectId,
    actor_id: manager.userId,
    action: "member_invited",
    table_name: "project_members",
    record_id: null,
    new_values: {
      email: parsed.data.email,
      full_name: parsed.data.full_name,
      member_number: parsed.data.member_number,
      phone: parsed.data.phone,
      role: parsed.data.role,
      password_provisioned: true,
    },
  });

  return NextResponse.json({
    success: true,
    user_id: userId,
    default_password: parsed.data.password,
  });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const manager = await requireManager(supabase);
  if (!manager) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = z.object({
    user_id: z.string().uuid(),
    role: z.enum(["manager", "treasurer", "project_administrator", "member"]).optional(),
    is_active: z.boolean().optional(),
  }).safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const body = parsed.data;
  if (body.user_id === manager.userId && (body.role && body.role !== "manager")) {
    return NextResponse.json({ error: "You cannot change your own manager role." }, { status: 400 });
  }
  if (body.user_id === manager.userId && body.is_active === false) {
    return NextResponse.json({ error: "You cannot deactivate your own account." }, { status: 400 });
  }

  const admin = adminClient();

  if (body.role) {
    await admin
      .from("user_roles")
      .delete()
      .eq("project_id", manager.projectId)
      .eq("user_id", body.user_id);

    const { error } = await admin
      .from("user_roles")
      .insert({ project_id: manager.projectId, user_id: body.user_id, role: body.role });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (typeof body.is_active === "boolean") {
    const { error } = await admin
      .from("project_members")
      .update({ is_active: body.is_active })
      .eq("project_id", manager.projectId)
      .eq("user_id", body.user_id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await admin.from("audit_logs").insert({
    project_id: manager.projectId,
    actor_id: manager.userId,
    action: "member_updated",
    table_name: "project_members",
    record_id: null,
    new_values: body,
  });

  return NextResponse.json({ success: true });
}
