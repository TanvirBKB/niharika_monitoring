import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: roleRows } = await supabase
    .from("user_roles")
    .select("project_id")
    .eq("user_id", userData.user.id)
    .eq("role", "manager");

  if (!roleRows?.length) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: project, error } = await supabase
    .from("projects")
    .select("id, name_en, name_bn, description_en, description_bn, status")
    .eq("id", roleRows[0].project_id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ project });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: roleRows } = await supabase
    .from("user_roles")
    .select("project_id")
    .eq("user_id", userData.user.id)
    .eq("role", "manager");

  if (!roleRows?.length) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = z.object({
    name_en: z.string().trim().min(2).max(120),
    name_bn: z.string().trim().min(2).max(120),
    description_en: z.string().trim().max(1000).optional(),
    description_bn: z.string().trim().max(1000).optional(),
  }).safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const body = parsed.data;

  if (request.headers.get("x-action") === "seed-milestones") {
    const { data: seededCount, error: seedError } = await supabase.rpc(
      "seed_default_milestones",
      { p_project_id: roleRows[0].project_id },
    );
    if (seedError) {
      return NextResponse.json({ error: seedError.message }, { status: 400 });
    }
    return NextResponse.json({ success: true, seededCount });
  }

  const projectId = roleRows[0].project_id;
  const { data: oldProject } = await supabase
    .from("projects")
    .select("name_en, name_bn, description_en, description_bn")
    .eq("id", projectId)
    .single();

  const { data: project, error } = await supabase
    .from("projects")
    .update(body)
    .eq("id", projectId)
    .select("id, name_en, name_bn, description_en, description_bn, status")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("audit_logs").insert({
    project_id: projectId,
    actor_id: userData.user.id,
    action: "project_updated",
    table_name: "projects",
    record_id: projectId,
    old_values: oldProject,
    new_values: body,
  });

  return NextResponse.json({ project });
}
