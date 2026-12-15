import createMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const handleI18n = createMiddleware(routing);

export default async function proxy(request: NextRequest) {
  const response = handleI18n(request);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const { data: userData } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;
  const isProtected = /\/(member|admin)(\/|$)/.test(pathname);
  const localeMatch = pathname.match(/^\/(en|bn)(\/|$)/);
  const locale = localeMatch?.[1] ?? routing.defaultLocale;

  if (isProtected && !userData.user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = `/${locale}`;
    return NextResponse.redirect(loginUrl);
  }

  if (userData.user && /\/(member|admin)(\/|$)/.test(pathname)) {
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id);

    const roleNames = roles?.map((row) => row.role) ?? [];
    let role =
      (roleNames.includes("manager") && "manager") ||
      (roleNames.includes("treasurer") && "treasurer") ||
      (roleNames.includes("project_administrator") && "project_administrator") ||
      (roleNames.includes("member") && "member") ||
      null;

    if (role !== "manager" && role !== "treasurer" && role !== "project_administrator") {
      const projectMembership = await supabase
        .from("project_members")
        .select("project_id")
        .eq("user_id", userData.user.id)
        .eq("is_active", true)
        .maybeSingle();
      if (projectMembership.data?.project_id) {
        const managerCheck = await supabase.rpc("is_manager", {
          p_project_id: projectMembership.data.project_id,
        });
        if (managerCheck.data === true) role = "manager";
      }
    }
    const isAdministrator = ["manager", "treasurer", "project_administrator"].includes(role ?? "");

    if (pathname.includes("/admin") && role !== "manager" && role !== "treasurer" && role !== "project_administrator") {
      const memberUrl = request.nextUrl.clone();
      memberUrl.pathname = `/${locale}/member`;
      return NextResponse.redirect(memberUrl);
    }

    if (/\/member(?:\/|$)/.test(pathname) && isAdministrator) {
      const adminUrl = request.nextUrl.clone();
      adminUrl.pathname = `/${locale}/admin`;
      return NextResponse.redirect(adminUrl);
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
