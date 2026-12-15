import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function requireDepositor(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  const { data: userData, error } = await supabase.auth.getUser();
  if (error || !userData.user) return null;

  const [{ data: roleRows }, { data: memberships }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", userData.user.id),
    supabase.from("project_members").select("project_id").eq("user_id", userData.user.id).eq("is_active", true),
  ]);

  const roles = roleRows?.map((row) => row.role) ?? [];
  const role =
    (roles.includes("manager") && "manager") ||
    (roles.includes("treasurer") && "treasurer") ||
    (roles.includes("project_administrator") && "project_administrator") ||
    null;

  let resolvedRole = role;
  if (memberships?.[0]) {
    if (!resolvedRole) {
      const { data: managerCheck } = await supabase.rpc("is_manager", {
        p_project_id: memberships[0].project_id,
      });
      if (managerCheck === true) resolvedRole = "manager";
    }
  }

  return resolvedRole && memberships?.[0]
    ? { userId: userData.user.id, role: resolvedRole, projectId: memberships[0].project_id }
    : null;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const actor = await requireDepositor(supabase);
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [{ data: deposits, error }, { data: members }, { data: purposes }] = await Promise.all([
    supabase
      .from("member_deposits")
      .select("id, member_id, purpose_id, amount, deposit_date, payment_method, bank_reference, description, status, rejection_reason, created_at")
      .eq("project_id", actor.projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("project_members")
      .select("user_id, member_number, profiles(full_name)")
      .eq("project_id", actor.projectId)
      .eq("is_active", true),
    supabase
      .from("contribution_purposes")
      .select("id, name_en, name_bn")
      .eq("project_id", actor.projectId)
      .eq("status", "active"),
  ]);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deposits: deposits ?? [], members: members ?? [], purposes: purposes ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const actor = await requireDepositor(supabase);
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = z.object({
    member_id: z.string().uuid(),
    purpose_id: z.string().uuid().nullable().optional(),
    amount: z.number().positive().max(999999999999),
    deposit_date: z.string().date(),
    payment_method: z.enum(["Cash", "Bank", "Mobile Banking", "Cheque"]),
    bank_reference: z.string().trim().max(120).optional(),
    description: z.string().trim().max(1000).optional(),
  }).safeParse(await request.json());

  if (!parsed.success) return NextResponse.json({ error: "Invalid deposit" }, { status: 400 });

  const status = actor.role === "manager" ? "approved" : "pending";
  const { data, error } = await supabase
    .from("member_deposits")
    .insert({
      project_id: actor.projectId,
      member_id: parsed.data.member_id,
      purpose_id: parsed.data.purpose_id ?? null,
      amount: parsed.data.amount,
      deposit_date: parsed.data.deposit_date,
      payment_method: parsed.data.payment_method,
      bank_reference: parsed.data.bank_reference ?? null,
      description: parsed.data.description ?? null,
      entered_by: actor.userId,
      status,
      approved_by: actor.role === "manager" ? actor.userId : null,
      approved_at: actor.role === "manager" ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, deposit_id: data.id, status });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const actor = await requireDepositor(supabase);
  if (!actor || actor.role !== "manager") {
    return NextResponse.json({ error: "Only the manager can approve or reject deposits" }, { status: 403 });
  }

  const parsed = z.object({
    deposit_id: z.string().uuid(),
    action: z.enum(["approve", "reject"]),
    rejection_reason: z.string().trim().max(500).optional(),
  }).safeParse(await request.json());

  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const update =
    parsed.data.action === "approve"
      ? {
          status: "approved",
          approved_by: actor.userId,
          approved_at: new Date().toISOString(),
          rejection_reason: null,
        }
      : {
          status: "rejected",
          approved_by: actor.userId,
          approved_at: new Date().toISOString(),
          rejection_reason: parsed.data.rejection_reason ?? null,
        };

  const { error } = await supabase
    .from("member_deposits")
    .update(update)
    .eq("id", parsed.data.deposit_id)
    .eq("project_id", actor.projectId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
