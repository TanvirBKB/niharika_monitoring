import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error } = await supabase.auth.getUser();

  if (error || !userData.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", userData.user.id)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id),
  ]);

  const roleNames = roleRows?.map((row) => row.role) ?? [];
  const role =
    (roleNames.includes("manager") && "manager") ||
    (roleNames.includes("treasurer") && "treasurer") ||
    (roleNames.includes("project_administrator") && "project_administrator") ||
    (roleNames.includes("member") && "member") ||
    null;

  return NextResponse.json({
    name: profile?.full_name?.trim() || userData.user.email || "Account",
    role,
  });
}
