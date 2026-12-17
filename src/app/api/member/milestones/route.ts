import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: membership } = await supabase
    .from("project_members")
    .select("project_id")
    .eq("user_id", userData.user.id)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!membership?.project_id) {
    return NextResponse.json({ milestones: [], overallProgress: 0 });
  }

  const { data: milestones, error } = await supabase
    .from("milestones")
    .select("id, parent_milestone_id, title_en, title_bn, description_en, description_bn, start_date, expected_completion_date, actual_completion_date, progress_percentage, weight, status")
    .eq("project_id", membership.project_id)
    .eq("is_published", true)
    .order("expected_completion_date", { ascending: true, nullsFirst: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const weightSum = (milestones ?? []).reduce(
    (sum, milestone) => sum + Number(milestone.weight),
    0,
  );
  const weightedTotal = (milestones ?? []).reduce(
    (sum, milestone) =>
      sum + Number(milestone.weight) * Number(milestone.progress_percentage),
    0,
  );

  return NextResponse.json({
    milestones: milestones ?? [],
    overallProgress: weightSum > 0 ? weightedTotal / weightSum : 0,
  });
}
