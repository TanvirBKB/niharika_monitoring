"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Landmark, ReceiptText, Users, WalletCards } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatNumber } from "@/lib/format";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function AdminDashboard() {
  const t = useTranslations();
  const locale = useLocale();
  const [projectName, setProjectName] = useState("Niharika Housing");
  const [memberCount, setMemberCount] = useState(0);
  const [depositTotal, setDepositTotal] = useState(0);
  const [pendingDeposits, setPendingDeposits] = useState(0);
  const [upcomingMilestones, setUpcomingMilestones] = useState<Array<{id:string; title_en:string; title_bn:string; expected_completion_date:string|null; progress_percentage:number}>>([]);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      const supabase = createSupabaseBrowserClient();
      const [{ data: account }, memberResult, { data: deposits }, { data: pending }, { data: milestoneRows }] =
        await Promise.all([
          fetch("/api/account", { cache: "no-store" }).then((response) =>
            response.ok ? response.json() : null,
          ),
          supabase
            .from("project_members")
            .select("id", { count: "exact", head: true })
            .eq("is_active", true),
          supabase.from("member_deposits").select("amount").eq("status", "approved"),
          supabase.from("member_deposits").select("id").eq("status", "pending"),
          supabase
            .from("milestones")
            .select("id, title_en, title_bn, expected_completion_date, progress_percentage")
            .is("deleted_at", null)
            .neq("status", "completed")
            .order("expected_completion_date", { ascending: true })
            .limit(3),
        ]);

      if (!active) return;
      if (account?.projectName) setProjectName(account.projectName);
      setMemberCount(memberResult.count ?? 0);
      setDepositTotal(
        (deposits ?? []).reduce((sum, deposit) => sum + Number(deposit.amount), 0),
      );
      setPendingDeposits(pending?.length ?? 0);
      setUpcomingMilestones(milestoneRows ?? []);
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const stats = [
    {
      label: t("admin.members"),
      value: formatNumber(memberCount, locale),
      icon: Users,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      label: t("admin.deposits"),
      value: formatCurrency(depositTotal, locale),
      icon: WalletCards,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: t("admin.income"),
      value: formatCurrency(0, locale),
      icon: Landmark,
      tone: "bg-cyan-50 text-cyan-700",
    },
    {
      label: t("admin.expenses"),
      value: formatCurrency(0, locale),
      icon: ReceiptText,
      tone: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">{projectName}</h1>
        <p className="mt-1 text-sm font-medium text-slate-700">{t("admin.title")}</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-slate-200 shadow-sm">
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">{stat.label}</CardTitle>
              <div className={`grid h-9 w-9 place-items-center rounded-lg ${stat.tone}`}>
                <stat.icon className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tracking-tight text-slate-950">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle>{t("admin.pending")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-slate-950">{formatNumber(pendingDeposits, locale)}</p>
            <p className="mt-2 text-sm text-slate-500">
              {locale === "bn" ? "অনুমোদনের অপেক্ষায় জমা" : "Deposits waiting for approval"}
            </p>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle>{t("admin.balance")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-slate-950">{formatCurrency(depositTotal, locale)}</p>
            <p className="mt-2 text-sm text-slate-500">
              {locale === "bn" ? "অনুমোদিত সদস্য জমা" : "Approved member deposits"}
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader><CardTitle>{locale === "bn" ? "আসন্ন মাইলফলক" : "Upcoming Milestones"}</CardTitle></CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-3">
            {upcomingMilestones.length === 0 ? (
              <p className="text-sm text-slate-500">{locale === "bn" ? "কোনো মাইলফলক নেই।" : "No upcoming milestones."}</p>
            ) : upcomingMilestones.map((milestone) => (
              <div key={milestone.id} className="rounded-lg border border-slate-100 p-3">
                <p className="font-medium">{locale === "bn" ? milestone.title_bn : milestone.title_en}</p>
                <p className="mt-1 text-xs text-slate-500">{milestone.expected_completion_date ?? "No date"}</p>
                <p className="mt-2 text-sm font-semibold">{formatNumber(Number(milestone.progress_percentage), locale)}%</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
