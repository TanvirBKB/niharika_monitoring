"use client";

import {
  Bell,
  Building2,
  CalendarDays,
  ChevronDown,
  FileText,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Settings,
  Users,
  WalletCards,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { LanguageSwitcher } from "@/components/language-switcher";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { useRouter } from "@/i18n/navigation";

type AppShellProps = {
  role: "member" | "admin";
  children: React.ReactNode;
};

export function AppShell({ role, children }: AppShellProps) {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [effectiveRole, setEffectiveRole] = useState(role);
  const isAdmin = effectiveRole === "admin";
  const [supabase] = useState(() => createSupabaseBrowserClient());
  const [accountName, setAccountName] = useState(isAdmin ? "Administrator" : "Member");
  const [accountRole, setAccountRole] = useState(isAdmin ? "Administrator" : "Member");
  const [projectName, setProjectName] = useState("Niharika Housing");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      const { data: userData } = await supabase.auth.getUser();
      if (!active || !userData.user) return;

      const response = await fetch("/api/account", { cache: "no-store" });
      if (!active) return;
      const payload = response.ok ? await response.json() : null;
      let resolvedRole = payload?.role as string | null;

      if (!resolvedRole) {
        const { data: roleRows } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", userData.user.id);
        const roleNames = roleRows?.map((row) => row.role) ?? [];
        resolvedRole =
          (roleNames.includes("manager") && "manager") ||
          (roleNames.includes("treasurer") && "treasurer") ||
          (roleNames.includes("project_administrator") && "project_administrator") ||
          (roleNames.includes("member") && "member") ||
          null;
      }

      const { data: projectMembership } = await supabase
        .from("project_members")
        .select("project_id")
        .eq("user_id", userData.user.id)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();

      if (projectMembership?.project_id) {
        const { data: managerCheck } = await supabase.rpc("is_manager", {
          p_project_id: projectMembership.project_id,
        });
        if (managerCheck === true) resolvedRole = "manager";
      }

      setAccountName(payload?.name?.trim() || userData.user.email || (isAdmin ? "Administrator" : "Member"));
      setAvatarUrl(payload?.avatarUrl ?? null);
      setProjectName(payload?.projectName?.trim() || "Niharika Housing");
      setEffectiveRole(
        resolvedRole === "manager" ||
        resolvedRole === "treasurer" ||
        resolvedRole === "project_administrator"
          ? "admin"
          : "member",
      );
      setAccountRole(
        resolvedRole === "manager"
          ? "Manager"
          : resolvedRole === "treasurer"
            ? "Treasurer"
            : resolvedRole === "project_administrator"
              ? "Project Administrator"
              : "Member",
      );
    }

    void loadAccount();
    return () => {
      active = false;
    };
  }, [isAdmin, supabase]);

  useEffect(() => {
    if (isAdmin && pathname.startsWith("/member")) {
      router.replace("/admin", { locale });
    } else if (!isAdmin && pathname.startsWith("/admin")) {
      router.replace("/member", { locale });
    }
  }, [isAdmin, locale, pathname, router]);

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/", { locale });
  }

  const memberItems = [
    { icon: LayoutDashboard, label: t("nav.dashboard"), href: "/member" },
    { icon: WalletCards, label: t("nav.contributions"), href: "/member/contributions" },
    { icon: ReceiptText, label: t("nav.depositHistory"), href: "/member/deposit-history" },
    { icon: Landmark, label: t("nav.financials"), href: "/member/financials" },
    { icon: Building2, label: t("nav.milestones"), href: "/member/milestones" },
    { icon: FileText, label: t("nav.announcements"), href: "/member/announcements" },
  ];

  const adminItems = [
    { icon: LayoutDashboard, label: t("nav.dashboard"), href: "/admin" },
    { icon: Users, label: t("nav.members"), href: "/admin/members" },
    { icon: ReceiptText, label: locale === "bn" ? "সদস্য জমা" : "Member Deposits", href: "/admin/deposits" },
    { icon: WalletCards, label: locale === "bn" ? "আয় ও ব্যয়" : "Income and Expenses", href: "/admin/accounting" },
    { icon: Landmark, label: locale === "bn" ? "আর্থিক সারসংক্ষেপ" : "Financial Summary", href: "/admin/reports" },
    { icon: Building2, label: locale === "bn" ? "মাইলফলক" : "Milestones", href: "/admin/milestones" },
    { icon: FileText, label: locale === "bn" ? "ঘোষণা" : "Announcements", href: "/admin/announcements" },
    { icon: CalendarDays, label: locale === "bn" ? "ঘোষণা ও মিটিং" : "Announcements and Meetings", href: "/admin/communications" },
  ];

  const items = isAdmin ? adminItems : memberItems;

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/" className="flex h-[72px] items-center gap-3 border-b border-slate-200 px-5">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900 text-sm font-bold text-white">JV</div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-950">{t("app.name")}</p>
          <p className="truncate text-xs text-slate-500">{projectName}</p>
        </div>
      </Link>
      <nav className="flex-1 space-y-1 px-3 py-5">
        {items.map((item, index) => (
          <Link
            key={`${item.label}-${index}`}
            href={item.href}
            className={`flex h-11 items-center gap-3 rounded-lg px-3 text-sm transition ${
              pathname === item.href ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            <item.icon className="h-[18px] w-[18px]" />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
      {isAdmin && (
        <div className="border-t border-slate-200 p-3">
          <Link href="/admin/settings" className="flex h-11 items-center gap-3 rounded-lg px-3 text-sm text-slate-600 hover:bg-slate-100">
            <Settings className="h-[18px] w-[18px]" />
            {t("nav.settings")}
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-slate-200 bg-white md:block">
        {sidebar}
      </aside>

      <div className="md:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Sheet>
              <SheetTrigger
                render={
                  <Button variant="ghost" size="icon" className="md:hidden">
                    <Menu className="h-5 w-5" />
                    <span className="sr-only">Menu</span>
                  </Button>
                }
              />
              <SheetContent side="left" className="w-[280px] p-0">
                {sidebar}
              </SheetContent>
            </Sheet>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-slate-950">
                {t(isAdmin ? "admin.title" : "member.title")}
              </p>
              <p className="text-xs text-slate-500">{projectName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-[19px] w-[19px]" />
              <Badge className="absolute right-1 top-1 h-4 min-w-4 rounded-full px-1 text-[9px]">3</Badge>
            </Button>
            <Link
              href={isAdmin ? "/admin/profile" : "/member/profile"}
              className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex"
            >
              <Avatar className="h-9 w-9">
                {avatarUrl && <AvatarImage src={avatarUrl} alt={accountName} />}
                <AvatarFallback className="bg-slate-900 text-xs text-white">
                  {accountName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="hidden lg:block">
                <p className="max-w-40 truncate text-sm font-medium">{accountName}</p>
                <p className="text-xs text-slate-500">{accountRole}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </Link>
            <Button variant="ghost" size="icon" onClick={signOut} title="Sign out">
              <LogOut className="h-[18px] w-[18px]" />
              <span className="sr-only">Sign out</span>
            </Button>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
