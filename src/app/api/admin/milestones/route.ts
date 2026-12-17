import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function requireAdministrator(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  const { data: userData, error } = await supabase.auth.getUser();
  if (error || !userData.user) return null;

  const [{ data: memberships }, { data: roles }] = await Promise.all([
    supabase
      .from("project_members")
      .select("project_id")
      .eq("user_id", userData.user.id)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userData.user.id),
  ]);

  const roleNames = roles?.map((row) => row.role) ?? [];
  let role =
    roleNames.includes("manager") ? "manager"
    : roleNames.includes("project_administrator") ? "project_administrator"
    : roleNames.includes("treasurer") ? "treasurer"
    : null;

  if (memberships?.project_id && role !== "manager" && role !== "project_administrator") {
    const [{ data: managerCheck }, { data: administratorCheck }] = await Promise.all([
      supabase.rpc("is_manager", { p_project_id: memberships.project_id }),
      supabase.rpc("is_project_administrator", { p_project_id: memberships.project_id }),
    ]);
    if (managerCheck === true) role = "manager";
    else if (administratorCheck === true) role = "project_administrator";
  }

  return memberships?.project_id && ["manager", "project_administrator"].includes(role ?? "")
    ? { userId: userData.user.id, role, projectId: memberships.project_id }
    : null;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const actor = await requireAdministrator(supabase);
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  if (actor.role === "manager") {
    const { error: seedError } = await supabase.rpc("seed_default_milestones", {
      p_project_id: actor.projectId,
    });
    if (seedError && !seedError.message.includes("does not exist")) {
      // Existing milestones and migrations should still load if seeding is unavailable.
    }
  }

  const { data: activeMilestones, error } = await supabase
    .from("milestones")
    .select("id, parent_milestone_id, title_en, title_bn, description_en, description_bn, start_date, expected_completion_date, actual_completion_date, progress_percentage, weight, budget, status, is_published, created_at")
    .eq("project_id", actor.projectId)
    .is("deleted_at", null)
    .order("expected_completion_date", { ascending: true, nullsFirst: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: archivedMilestones } = await supabase
    .from("milestones")
    .select("id, title_en, title_bn, deleted_at")
    .eq("project_id", actor.projectId)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });

  const milestonesWithUpdates = await Promise.all(
    (activeMilestones ?? []).map(async (milestone) => {
      const [{ data: updates }, { data: tasks }, { data: allocations }] = await Promise.all([
        supabase
        .from("milestone_updates")
        .select("id, progress_percentage, title_en, title_bn, note_en, note_bn, status, created_at")
        .eq("milestone_id", milestone.id)
        .order("created_at", { ascending: false })
        .limit(10),
        supabase
          .from("milestone_tasks")
          .select("id, title_en, title_bn, budget, progress_percentage, status, sort_order")
          .eq("milestone_id", milestone.id)
          .order("sort_order"),
        supabase
          .from("milestone_member_allocations")
          .select("id, member_id, amount, calculation_method")
          .eq("milestone_id", milestone.id),
      ]);
      return { ...milestone, updates: updates ?? [], tasks: tasks ?? [], allocations: allocations ?? [] };
    }),
  );

  const weightedTotal = milestonesWithUpdates.reduce(
    (sum, milestone) => sum + Number(milestone.weight) * Number(milestone.progress_percentage),
    0,
  );
  const weightSum = milestonesWithUpdates.reduce(
    (sum, milestone) => sum + Number(milestone.weight),
    0,
  );
  const overallProgress = weightSum > 0 ? weightedTotal / weightSum : 0;

  return NextResponse.json({
    milestones: milestonesWithUpdates,
    archivedMilestones: archivedMilestones ?? [],
    overallProgress,
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const actor = await requireAdministrator(supabase);
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const url = new URL(request.url);
  if (["archive", "restore", "reset"].includes(url.searchParams.get("action") ?? "")) {
    const action = url.searchParams.get("action");
    const parsed = z.object({
      milestone_id: z.string().uuid(),
      reason: z.string().trim().max(500).optional(),
    }).safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

    if (action === "archive") {
      const { error } = await supabase
        .from("milestones")
        .update({ deleted_at: new Date().toISOString(), deleted_by: actor.userId, reset_reason: parsed.data.reason ?? null })
        .eq("id", parsed.data.milestone_id)
        .eq("project_id", actor.projectId);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    if (action === "restore") {
      const { error } = await supabase
        .from("milestones")
        .update({ deleted_at: null, deleted_by: null, reset_reason: null })
        .eq("id", parsed.data.milestone_id)
        .eq("project_id", actor.projectId);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    const { error } = await supabase
      .from("milestones")
      .update({
        progress_percentage: 0,
        status: "not_started",
        actual_completion_date: null,
        reset_reason: parsed.data.reason ?? null,
      })
      .eq("id", parsed.data.milestone_id)
      .eq("project_id", actor.projectId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (url.searchParams.get("action") === "edit") {
    const parsed = z.object({
      milestone_id: z.string().uuid(),
      title_en: z.string().trim().min(2).max(120),
      title_bn: z.string().trim().min(2).max(120),
      weight: z.number().min(0).max(10000),
      is_published: z.boolean(),
    }).safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid milestone" }, { status: 400 });

    const { error } = await supabase
      .from("milestones")
      .update({
        title_en: parsed.data.title_en,
        title_bn: parsed.data.title_bn,
        weight: parsed.data.weight,
        is_published: parsed.data.is_published,
      })
      .eq("id", parsed.data.milestone_id)
      .eq("project_id", actor.projectId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (url.searchParams.get("action") === "update") {
    const parsed = z.object({
      milestone_id: z.string().uuid(),
      progress_percentage: z.number().min(0).max(100),
      title_en: z.string().trim().max(120).optional(),
      title_bn: z.string().trim().max(120).optional(),
      note_en: z.string().trim().max(2000).optional(),
      note_bn: z.string().trim().max(2000).optional(),
      status: z.enum(["not_started", "in_progress", "completed", "on_hold", "delayed"]),
      is_published: z.boolean().default(true),
    }).safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid milestone update" }, { status: 400 });
    }

    const { data: milestone, error: milestoneError } = await supabase
      .from("milestones")
      .select("id")
      .eq("id", parsed.data.milestone_id)
      .eq("project_id", actor.projectId)
      .single();

    if (milestoneError || !milestone) {
      return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
    }

    const { error: updateError } = await supabase
      .from("milestone_updates")
      .insert({
        milestone_id: milestone.id,
        progress_percentage: parsed.data.progress_percentage,
        title_en: parsed.data.title_en || null,
        title_bn: parsed.data.title_bn || null,
        note_en: parsed.data.note_en || null,
        note_bn: parsed.data.note_bn || null,
        status: parsed.data.status,
        created_by: actor.userId,
      });
    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 400 });

    const actualCompletion =
      parsed.data.status === "completed"
        ? new Date().toISOString().slice(0, 10)
        : null;

    const { error: milestoneUpdateError } = await supabase
      .from("milestones")
      .update({
        progress_percentage: parsed.data.progress_percentage,
        status: parsed.data.status,
        is_published: parsed.data.is_published,
        actual_completion_date: actualCompletion,
      })
      .eq("id", milestone.id)
      .eq("project_id", actor.projectId);

    if (milestoneUpdateError) {
      return NextResponse.json({ error: milestoneUpdateError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  }

  if (url.searchParams.get("action") === "budget") {
    const parsed = z.object({
      milestone_id: z.string().uuid(),
      budget: z.number().min(0).max(999999999999),
      tasks: z.array(z.object({
        title_en: z.string().trim().min(2).max(120),
        title_bn: z.string().trim().min(2).max(120),
        budget: z.number().min(0).max(999999999999),
      })).default([]),
      distribute_equally: z.boolean().default(true),
    }).safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid budget" }, { status: 400 });
    }

    const { data: milestone } = await supabase
      .from("milestones")
      .select("id")
      .eq("id", parsed.data.milestone_id)
      .eq("project_id", actor.projectId)
      .single();
    if (!milestone) return NextResponse.json({ error: "Milestone not found" }, { status: 404 });

    const { error: budgetError } = await supabase
      .from("milestones")
      .update({ budget: parsed.data.budget })
      .eq("id", milestone.id);
    if (budgetError) return NextResponse.json({ error: budgetError.message }, { status: 400 });

    await supabase.from("milestone_tasks").delete().eq("milestone_id", milestone.id);
    if (parsed.data.tasks.length) {
      const { error: taskError } = await supabase.from("milestone_tasks").insert(
        parsed.data.tasks.map((task, index) => ({
          milestone_id: milestone.id,
          title_en: task.title_en,
          title_bn: task.title_bn,
          budget: task.budget,
          sort_order: index,
        })),
      );
      if (taskError) return NextResponse.json({ error: taskError.message }, { status: 400 });
    }

    if (parsed.data.distribute_equally) {
      const { data: members } = await supabase
        .from("project_members")
        .select("user_id")
        .eq("project_id", actor.projectId)
        .eq("is_active", true);
      if (members?.length) {
        const share = Math.round((parsed.data.budget / members.length) * 100) / 100;
        await supabase.from("milestone_member_allocations").delete().eq("milestone_id", milestone.id);
        const { error: allocationError } = await supabase
          .from("milestone_member_allocations")
          .insert(members.map((member) => ({
            milestone_id: milestone.id,
            member_id: member.user_id,
            amount: share,
            calculation_method: "equal_share",
          })));
        if (allocationError) return NextResponse.json({ error: allocationError.message }, { status: 400 });
      }
    }

    return NextResponse.json({ success: true });
  }

  const parsed = z.object({
    parent_milestone_id: z.string().uuid().nullable().optional(),
    title_en: z.string().trim().min(2).max(120),
    title_bn: z.string().trim().min(2).max(120),
    description_en: z.string().trim().max(2000).optional(),
    description_bn: z.string().trim().max(2000).optional(),
    start_date: z.string().date().optional(),
    expected_completion_date: z.string().date().optional(),
    weight: z.number().min(0).max(10000).default(1),
    status: z.enum(["not_started", "in_progress", "completed", "on_hold", "delayed"]).default("not_started"),
    progress_percentage: z.number().min(0).max(100).default(0),
    is_published: z.boolean().default(false),
  }).safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid milestone" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("milestones")
    .insert({
      project_id: actor.projectId,
      parent_milestone_id: parsed.data.parent_milestone_id || null,
      title_en: parsed.data.title_en,
      title_bn: parsed.data.title_bn,
      description_en: parsed.data.description_en || null,
      description_bn: parsed.data.description_bn || null,
      start_date: parsed.data.start_date || null,
      expected_completion_date: parsed.data.expected_completion_date || null,
      weight: parsed.data.weight,
      status: parsed.data.status,
      progress_percentage: parsed.data.progress_percentage,
      is_published: parsed.data.is_published,
      actual_completion_date: parsed.data.status === "completed"
        ? new Date().toISOString().slice(0, 10)
        : null,
      created_by: actor.userId,
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, milestone_id: data.id });
}
