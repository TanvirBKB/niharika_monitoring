"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, CalendarDays, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatCurrency, formatNumber } from "@/lib/format";

export function MemberDashboard() {
  const t = useTranslations();
  const locale = useLocale();
  const [projectName, setProjectName] = useState("Niharika Housing");

  useEffect(() => {
    let active = true;
    async function loadProjectName() {
      const response = await fetch("/api/account", { cache: "no-store" });
      if (!response.ok) return;
      const payload = await response.json();
      if (active && payload.projectName) setProjectName(payload.projectName);
    }
    void loadProjectName();
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    { label: t("member.target"), value: formatCurrency(2800000, locale), icon: TrendingUp },
    { label: t("member.deposits"), value: formatCurrency(1850000, locale), icon: ArrowUpRight },
    { label: t("common.remaining"), value: formatCurrency(950000, locale), icon: CalendarDays },
  ];

  const purposes = [
    { name: locale === "bn" ? "জমি ক্রয়" : "Land purchase", approved: 1000000, target: 1200000 },
    { name: locale === "bn" ? "নিবন্ধন ও আইন" : "Registration & legal", approved: 450000, target: 600000 },
    { name: locale === "bn" ? "ভিত্তি নির্মাণ" : "Foundation construction", approved: 400000, target: 1000000 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">{projectName}</h1>
        <p className="mt-1 text-sm font-medium text-slate-700">{t("member.title")}</p>
        <p className="mt-1 text-sm text-slate-500">{t("common.welcome")}, Member 05</p>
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
              <p className="mt-2 text-xs font-medium text-emerald-700">{formatNumber(66, locale)}% {t("common.progress")}</p>
            </CardContent>
          </Card>
        ))}
        <Card className="border-slate-200 bg-slate-900 text-white shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">{t("member.projectBalance")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatCurrency(12850000, locale)}</p>
            <p className="mt-2 text-xs text-slate-400">{t("common.approved")} aggregate balance</p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle>{t("member.purposeProgress")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {purposes.map((item) => {
              const progress = Math.round((item.approved / item.target) * 100);
              return (
                <div key={item.name} className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-slate-800">{item.name}</p>
                    <p className="text-sm text-slate-500">{formatCurrency(item.approved, locale)} / {formatCurrency(item.target, locale)}</p>
                  </div>
                  <Progress value={progress} className="h-2" />
                  <p className="text-right text-xs font-medium text-slate-500">{formatNumber(progress, locale)}%</p>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle>{t("member.lowest")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-slate-950">{formatCurrency(1420000, locale)}</p>
            <div className="mt-4 rounded-lg border border-emerald-100 bg-emerald-50 p-4">
              <p className="text-xs font-medium text-emerald-700">Your difference</p>
              <p className="mt-1 text-xl font-semibold text-emerald-900">+{formatCurrency(430000, locale)}</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>{t("member.announcements")}</CardTitle>
            <Badge variant="secondary">2 new</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            {["Foundation work begins next week", "Monthly member meeting scheduled"].map((text, index) => (
              <div key={text} className="flex gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                <div className="mt-1 h-2 w-2 rounded-full bg-blue-600" />
                <div>
                  <p className="text-sm font-medium">{text}</p>
                  <p className="mt-1 text-xs text-slate-500">December {index === 0 ? "12" : "10"}, 2026</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm">
          <CardHeader><CardTitle>{t("member.milestones")}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {["Foundation construction", "Building approval"].map((text, index) => (
              <div key={text} className="flex items-center justify-between rounded-lg border border-slate-100 p-3">
                <div>
                  <p className="text-sm font-medium">{text}</p>
                  <p className="mt-1 text-xs text-slate-500">January {index === 0 ? "18" : "30"}, 2027</p>
                </div>
                <Badge className={index === 0 ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"} variant="secondary">
                  {index === 0 ? "In progress" : "Upcoming"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
