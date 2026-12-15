import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const noStoreHeaders = { "Cache-Control": "no-store" };
  const supabase = await createSupabaseServerClient();
  const { data: userData, error } = await supabase.auth.getUser();

  if (error || !userData.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: noStoreHeaders });
  }

  const [{ data: profile }, { data: roleRows }, { data: membership }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, avatar_url")
      .eq("id", userData.user.id)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id),
    supabase
      .from("project_members")
      .select("project_id")
      .eq("user_id", userData.user.id)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle(),
  ]);

  const roleNames = roleRows?.map((row) => row.role) ?? [];
  let role =
    (roleNames.includes("manager") && "manager") ||
    (roleNames.includes("treasurer") && "treasurer") ||
    (roleNames.includes("project_administrator") && "project_administrator") ||
    (roleNames.includes("member") && "member") ||
    null;

  if (!role) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim().replace(/^=/, "");
    if (url && serviceRoleKey) {
      const admin = createClient(url, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data: authoritativeRoleRows } = await admin
        .from("user_roles")
        .select("role")
        .eq("user_id", userData.user.id);
      const authoritativeRoles = authoritativeRoleRows?.map((row) => row.role) ?? [];
      role =
        authoritativeRoles.includes("manager") ? "manager"
        : authoritativeRoles.includes("treasurer") ? "treasurer"
        : authoritativeRoles.includes("project_administrator") ? "project_administrator"
        : authoritativeRoles.includes("member") ? "member"
        : null;
    }
  }

  if (membership?.project_id) {
    const [{ data: managerCheck }, { data: treasurerCheck }, { data: administratorCheck }] =
      await Promise.all([
        supabase.rpc("is_manager", { p_project_id: membership.project_id }),
        supabase.rpc("is_treasurer", { p_project_id: membership.project_id }),
        supabase.rpc("is_project_administrator", { p_project_id: membership.project_id }),
      ]);

    if (managerCheck === true) role = "manager";
    else if (treasurerCheck === true) role = "treasurer";
    else if (administratorCheck === true) role = "project_administrator";
  }

  let projectName = "Niharika Housing";
  if (membership?.project_id) {
    const { data: project } = await supabase
      .from("projects")
      .select("name_en")
      .eq("id", membership.project_id)
      .maybeSingle();
    if (project?.name_en) projectName = project.name_en;
  }

  return NextResponse.json(
    {
      name: profile?.full_name?.trim() || userData.user.email || "Account",
      avatarUrl: profile?.avatar_url || null,
      role,
      projectName,
    },
    { headers: noStoreHeaders },
  );
}
