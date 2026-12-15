"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, CalendarDays, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function MemberDashboard() {
  const t = useTranslations();
  const locale = useLocale();
  const [projectName, setProjectName] = useState("Niharika Housing");
  const [approvedDeposits, setApprovedDeposits] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      const supabase = createSupabaseBrowserClient();
      const { data: userData } = await supabase.auth.getUser();
      const [{ data: account }, { data: deposits }] = await Promise.all([
        fetch("/api/account", { cache: "no-store" }).then((response) =>
          response.ok ? response.json() : null,
        ),
        userData.user
          ? supabase
              .from("member_deposits")
              .select("amount")
              .eq("member_id", userData.user.id)
              .eq("status", "approved")
          : Promise.resolve({ data: null }),
      ]);

      if (!active) return;
      if (account?.projectName) setProjectName(account.projectName);
      setApprovedDeposits(
        (deposits ?? []).reduce((sum, deposit) => sum + Number(deposit.amount), 0),
      );
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    { label: t("member.target"), value: formatCurrency(0, locale), icon: TrendingUp },
    { label: t("member.deposits"), value: formatCurrency(approvedDeposits, locale), icon: ArrowUpRight },
    { label: t("common.remaining"), value: formatCurrency(0, locale), icon: CalendarDays },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">{projectName}</h1>
        <p className="mt-1 text-sm font-medium text-slate-700">{t("member.title")}</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label} className="border-slate-200 shadow-sm">
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">{card.label}</CardTitle>
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100">
                <card.icon className="h-4 w-4 text-slate-700" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tracking-tight text-slate-950">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle>{t("member.purposeProgress")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-500">
              {locale === "bn" ? "এখনও কোনো চাঁদার উদ্দেশ্য যোগ করা হয়নি।" : "No contribution purposes have been added yet."}
            </p>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle>{t("member.announcements")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-500">
              {locale === "bn" ? "এখনও কোনো ঘোষণা প্রকাশ করা হয়নি।" : "No announcements have been published yet."}
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
