"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Building2, Clock3, Landmark, ReceiptText, Users, WalletCards } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatNumber } from "@/lib/format";

export function AdminDashboard() {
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

  const stats = [
    { label: t("admin.members"), value: formatNumber(12, locale), icon: Users, tone: "bg-blue-50 text-blue-700" },
    { label: t("admin.deposits"), value: formatCurrency(22400000, locale), icon: WalletCards, tone: "bg-emerald-50 text-emerald-700" },
    { label: t("admin.income"), value: formatCurrency(485000, locale), icon: Landmark, tone: "bg-cyan-50 text-cyan-700" },
    { label: t("admin.expenses"), value: formatCurrency(15700000, locale), icon: ReceiptText, tone: "bg-amber-50 text-amber-700" },
  ];

  const chartData = [
    { month: "Jul", deposits: 2200, expenses: 1300 },
    { month: "Aug", deposits: 3100, expenses: 1700 },
    { month: "Sep", deposits: 2800, expenses: 2200 },
    { month: "Oct", deposits: 4200, expenses: 2600 },
    { month: "Nov", deposits: 3900, expenses: 3100 },
    { month: "Dec", deposits: 5200, expenses: 3400 },
  ];

  const transactions = [
    { date: "Dec 12", member: "Member 08", type: "Member deposit", amount: 250000, status: "Approved" },
    { date: "Dec 11", member: "Treasurer", type: "Construction materials", amount: -480000, status: "Pending" },
    { date: "Dec 10", member: "Member 03", type: "Member deposit", amount: 180000, status: "Approved" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">{projectName}</h1>
        <p className="mt-1 text-sm font-medium text-slate-700">{t("admin.title")}</p>
        <p className="mt-1 text-sm text-slate-500">{t("common.welcome")}, Manager</p>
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

      <section className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle>{t("admin.collection")}</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="deposits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f172a" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenses" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d97706" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="deposits" stroke="#0f172a" fill="url(#deposits)" strokeWidth={2} />
                <Area type="monotone" dataKey="expenses" stroke="#d97706" fill="url(#expenses)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle>{t("admin.balance")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-slate-950">{formatCurrency(11535000, locale)}</p>
            <div className="mt-6 space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                <span className="text-sm text-slate-600">{t("admin.pending")}</span>
                <Badge className="bg-amber-100 text-amber-800">7</Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                <span className="text-sm text-slate-600">Project completion</span>
                <span className="text-sm font-semibold">42%</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader><CardTitle>{t("admin.transactions")}</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Entry</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((item) => (
                  <TableRow key={item.date + item.member}>
                    <TableCell className="text-slate-500">{item.date}</TableCell>
                    <TableCell className="font-medium">{item.member}</TableCell>
                    <TableCell>{item.type}</TableCell>
                    <TableCell className={`text-right font-semibold ${item.amount < 0 ? "text-red-700" : "text-emerald-700"}`}>
                      {formatCurrency(Math.abs(item.amount), locale)}
                    </TableCell>
                    <TableCell>
                      <Badge className={item.status === "Approved" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}>
                        {item.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader><CardTitle>{t("admin.upcoming")}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {["Foundation construction", "Structural construction", "Electrical installation"].map((item, index) => (
              <div key={item} className="flex items-start gap-3 rounded-lg border border-slate-100 p-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100">
                  <Building2 className="h-4 w-4 text-slate-700" />
                </div>
                <div>
                  <p className="text-sm font-medium">{item}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <Clock3 className="h-3 w-3" />
                    {index === 0 ? "January 18" : index === 1 ? "March 30" : "June 12"}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
