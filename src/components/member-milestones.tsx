"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatNumber } from "@/lib/format";

type Milestone = {
  id: string;
  parent_milestone_id: string | null;
  title_en: string;
  title_bn: string;
  description_en: string | null;
  description_bn: string | null;
  expected_completion_date: string | null;
  progress_percentage: number;
  weight: number;
  status: string;
};

export function MemberMilestones() {
  const locale = useLocale();
  const bn = locale === "bn";
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [overallProgress, setOverallProgress] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const response = await fetch("/api/member/milestones");
      const payload = await response.json();
      if (!active) return;
      if (response.ok) {
        setMilestones(payload.milestones ?? []);
        setOverallProgress(Number(payload.overallProgress ?? 0));
      }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{bn ? "প্রকল্প মাইলফলক" : "Project Milestones"}</h1>
      </div>
      <Card>
        <CardHeader><CardTitle>{bn ? "সামগ্রিক অগ্রগতি" : "Overall Progress"}</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between text-sm"><span>{bn ? "ওজন অনুযায়ী" : "Weight-adjusted"}</span><span className="font-semibold">{formatNumber(Math.round(overallProgress), locale)}%</span></div>
          <Progress value={overallProgress} />
        </CardContent>
      </Card>
      {loading ? (
        <p className="text-sm text-slate-500">Loading...</p>
      ) : milestones.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-slate-500">{bn ? "এখনও কোনো প্রকাশিত মাইলফলক নেই।" : "No published milestones yet."}</CardContent></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {milestones.filter((milestone) => !milestone.parent_milestone_id).map((milestone, index) => (
            <Card key={milestone.id}>
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {bn ? `ধাপ ${index + 1}` : `Step ${index + 1}`}
                  </p>
                  <CardTitle>{bn ? milestone.title_bn : milestone.title_en}</CardTitle>
                </div>
                <Badge variant="secondary" className="capitalize">{milestone.status.replace("_", " ")}</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-slate-600">{bn ? milestone.description_bn : milestone.description_en}</p>
                {milestones.some((sub) => sub.parent_milestone_id === milestone.id) && (
                  <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {bn ? "উপ-মাইলফলক" : "Sub-milestones"}
                    </p>
                    {milestones.filter((sub) => sub.parent_milestone_id === milestone.id).map((sub) => (
                      <div key={sub.id} className="flex items-center justify-between rounded-md bg-white p-2">
                        <span className="text-sm">{bn ? sub.title_bn : sub.title_en}</span>
                        <span className="text-xs font-semibold">{formatNumber(Number(sub.progress_percentage), locale)}%</span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-xs text-slate-500">
                  {bn ? "অগ্রগতির গুরুত্ব (Weight)" : "Progress importance (Weight)"}: {formatNumber(Number(milestone.weight), locale)}
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm"><span>{bn ? "অগ্রগতি" : "Progress"}</span><span className="font-semibold">{formatNumber(Number(milestone.progress_percentage), locale)}%</span></div>
                  <Progress value={Number(milestone.progress_percentage)} />
                </div>
                {milestone.expected_completion_date && (
                  <p className="flex items-center gap-2 text-xs text-slate-500"><CalendarDays className="h-3.5 w-3.5" />{milestone.expected_completion_date}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
