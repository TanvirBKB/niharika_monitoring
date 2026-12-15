import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function requireActor(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  const { data: userData, error } = await supabase.auth.getUser();
  if (error || !userData.user) return null;

  const [{ data: roleRows }, { data: membership }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", userData.user.id),
    supabase
      .from("project_members")
      .select("project_id")
      .eq("user_id", userData.user.id)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle(),
  ]);

  const roles = roleRows?.map((row) => row.role) ?? [];
  let role =
    (roles.includes("manager") && "manager") ||
    (roles.includes("treasurer") && "treasurer") ||
    (roles.includes("project_administrator") && "project_administrator") ||
    null;

  if (membership?.project_id && !role) {
    const { data: managerCheck } = await supabase.rpc("is_manager", {
      p_project_id: membership.project_id,
    });
    if (managerCheck === true) role = "manager";
  }

  return role && membership?.project_id
    ? { userId: userData.user.id, role, projectId: membership.project_id }
    : null;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const actor = await requireActor(supabase);
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [{ data: heads, error: headsError }, { data: transactions, error: transactionError }] =
    await Promise.all([
      supabase
        .from("financial_heads")
        .select("id, name_en, name_bn, type, is_active")
        .eq("project_id", actor.projectId)
        .eq("is_active", true)
        .order("type")
        .order("name_en"),
      supabase
        .from("financial_transactions")
        .select("id, head_id, member_id, transaction_type, amount, transaction_date, payment_method, reference_number, description, status, rejection_reason, entered_by, created_at")
        .eq("project_id", actor.projectId)
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);

  if (headsError) return NextResponse.json({ error: headsError.message }, { status: 500 });
  if (transactionError) {
    return NextResponse.json({ error: transactionError.message }, { status: 500 });
  }

  return NextResponse.json({
    heads: heads ?? [],
    transactions: transactions ?? [],
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const actor = await requireActor(supabase);
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const url = new URL(request.url);
  if (url.searchParams.get("action") === "head") {
    const parsed = z.object({
      name_en: z.string().trim().min(2).max(120),
      name_bn: z.string().trim().min(2).max(120),
      type: z.enum(["income", "expense"]),
    }).safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("financial_heads")
      .insert({
        project_id: actor.projectId,
        name_en: parsed.data.name_en,
        name_bn: parsed.data.name_bn,
        type: parsed.data.type,
        created_by: actor.userId,
      })
      .select("id")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true, head_id: data.id });
  }

  const parsed = z.object({
    head_id: z.string().uuid(),
    transaction_type: z.enum(["income", "expense", "refund", "adjustment"]),
    amount: z.number().positive().max(999999999999),
    transaction_date: z.string().date(),
    payment_method: z.enum(["Cash", "Bank", "Mobile Banking", "Cheque"]),
    reference_number: z.string().trim().max(120).optional(),
    description: z.string().trim().max(1000).optional(),
  }).safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid transaction" }, { status: 400 });
  }

  const status = actor.role === "manager" ? "approved" : "pending";
  const { data, error } = await supabase
    .from("financial_transactions")
    .insert({
      project_id: actor.projectId,
      head_id: parsed.data.head_id,
      transaction_type: parsed.data.transaction_type,
      amount: parsed.data.amount,
      transaction_date: parsed.data.transaction_date,
      payment_method: parsed.data.payment_method,
      reference_number: parsed.data.reference_number ?? null,
      description: parsed.data.description ?? null,
      entered_by: actor.userId,
      status,
      approved_by: actor.role === "manager" ? actor.userId : null,
      approved_at: actor.role === "manager" ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, transaction_id: data.id, status });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const actor = await requireActor(supabase);
  if (!actor || actor.role !== "manager") {
    return NextResponse.json({ error: "Only the Manager can approve transactions" }, { status: 403 });
  }

  const parsed = z.object({
    transaction_id: z.string().uuid(),
    action: z.enum(["approve", "reject"]),
    rejection_reason: z.string().trim().max(500).optional(),
  }).safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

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
    .from("financial_transactions")
    .update(update)
    .eq("id", parsed.data.transaction_id)
    .eq("project_id", actor.projectId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
