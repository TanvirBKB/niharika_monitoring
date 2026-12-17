"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { CalendarDays, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatNumber } from "@/lib/format";
import { amountInWords } from "@/lib/amount-in-words";

type Milestone = {
  id: string;
  parent_milestone_id: string | null;
  title_en: string;
  title_bn: string;
  description_en: string | null;
  description_bn: string | null;
  start_date: string | null;
  expected_completion_date: string | null;
  actual_completion_date: string | null;
  progress_percentage: number;
  weight: number;
  status: "not_started" | "in_progress" | "completed" | "on_hold" | "delayed";
  is_published: boolean;
  budget: number;
  tasks: Array<{ id: string; title_en: string; title_bn: string; budget: number }>;
  updates: unknown[];
};

export function MilestoneManagement() {
  const locale = useLocale();
  const bn = locale === "bn";
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [archivedMilestones, setArchivedMilestones] = useState<Array<{id:string; title_en:string; title_bn:string}>>([]);
  const [overallProgress, setOverallProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [parentMode, setParentMode] = useState<"main" | "existing">("main");
  const [budgetMilestoneId, setBudgetMilestoneId] = useState("");
  const [budgetForm, setBudgetForm] = useState({
    budget: "",
    tasks: [{ title_en: "", title_bn: "", budget: "" }],
  });
  const [form, setForm] = useState({
    parent_milestone_id: "",
    title_en: "",
    title_bn: "",
    description_en: "",
    description_bn: "",
    start_date: "",
    expected_completion_date: "",
    weight: "1",
    status: "not_started",
    progress_percentage: "0",
    is_published: true,
  });

  async function load() {
    setLoading(true);
    const response = await fetch("/api/admin/milestones");
    const payload = await response.json();
    if (response.ok) {
      setMilestones(payload.milestones ?? []);
      setArchivedMilestones(payload.archivedMilestones ?? []);
      setOverallProgress(Number(payload.overallProgress ?? 0));
    } else {
      setMessage(payload.error ?? "Could not load milestones.");
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      const response = await fetch("/api/admin/milestones");
      const payload = await response.json();
      if (!active) return;
      if (response.ok) {
        setMilestones(payload.milestones ?? []);
        setArchivedMilestones(payload.archivedMilestones ?? []);
        setOverallProgress(Number(payload.overallProgress ?? 0));
      } else {
        setMessage(payload.error ?? "Could not load milestones.");
      }
      setLoading(false);
    }
    void initialLoad();
    return () => { active = false; };
  }, []);

  async function createMilestone(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const response = await fetch("/api/admin/milestones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        parent_milestone_id: parentMode === "existing" && form.parent_milestone_id
          ? form.parent_milestone_id
          : null,
        weight: Number(form.weight),
        progress_percentage: Number(form.progress_percentage),
        status: form.status,
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not create milestone.");
      return;
    }
    setMessage(bn ? "মাইলফলক তৈরি হয়েছে।" : "Milestone created.");
    setForm({
      parent_milestone_id: "",
      title_en: "",
      title_bn: "",
      description_en: "",
      description_bn: "",
      start_date: "",
      expected_completion_date: "",
      weight: "1",
      status: "not_started",
      progress_percentage: "0",
      is_published: true,
    });
    setShowForm(false);
    await load();
  }

  async function publishUpdate(milestoneId: string, progress: number, status: Milestone["status"], isPublished: boolean) {
    setMessage("");
    const response = await fetch("/api/admin/milestones?action=update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        milestone_id: milestoneId,
        progress_percentage: progress,
        status,
        is_published: isPublished,
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not publish update.");
      return;
    }
    setMessage(bn ? "মাইলফলক আপডেট প্রকাশ করা হয়েছে।" : "Milestone update published.");
    await load();
  }

  async function saveBudget(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const tasks = budgetForm.tasks
      .filter((task) => task.title_en.trim() && task.title_bn.trim())
      .map((task) => ({
        title_en: task.title_en,
        title_bn: task.title_bn,
        budget: Number(task.budget || 0),
      }));
    const response = await fetch("/api/admin/milestones?action=budget", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        milestone_id: budgetMilestoneId,
        budget: Number(budgetForm.budget || 0),
        tasks,
        distribute_equally: true,
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not save budget.");
      return;
    }
    setMessage(bn ? "মাইলফলক বাজেট ও সদস্য বণ্টন সংরক্ষিত হয়েছে।" : "Milestone budget and member allocation saved.");
    setBudgetMilestoneId("");
    setBudgetForm({ budget: "", tasks: [{ title_en: "", title_bn: "", budget: "" }] });
    await load();
  }

  async function milestoneAction(action: "archive" | "restore" | "reset", milestoneId: string) {
    const caution =
      action === "archive"
        ? "Archive this milestone? It can be restored later."
        : action === "reset"
          ? "Reset this milestone progress and status? The milestone will become Not Started."
          : "Restore this milestone?";
    if (!window.confirm(caution)) return;

    const response = await fetch(`/api/admin/milestones?action=${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ milestone_id: milestoneId, reason: "Manager action" }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Milestone action failed.");
      return;
    }
    setMessage(action === "restore" ? "Milestone restored." : action === "reset" ? "Milestone reset." : "Milestone archived.");
    await load();
  }

  async function editMilestone(milestone: Milestone) {
    const titleEn = window.prompt("English title", milestone.title_en);
    if (titleEn === null) return;
    const titleBn = window.prompt("Bangla title", milestone.title_bn);
    if (titleBn === null) return;
    const weight = window.prompt("Weight", String(milestone.weight));
    if (weight === null) return;
    const response = await fetch("/api/admin/milestones?action=edit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        milestone_id: milestone.id,
        title_en: titleEn,
        title_bn: titleBn,
        weight: Number(weight),
        is_published: milestone.is_published,
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not edit milestone.");
      return;
    }
    setMessage("Milestone updated.");
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {bn ? "মাইলফলক ও অগ্রগতি" : "Milestones and Progress"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {bn ? "ওজনযুক্ত প্রকল্প অগ্রগতি ও নির্মাণ সময়রেখা পরিচালনা করুন।" : "Manage weighted project progress and construction timeline."}
          </p>
        </div>
        <Button type="button" onClick={() => setShowForm((visible) => !visible)} className="bg-slate-900">
          <Plus className="h-4 w-4" />
          {bn ? "নতুন মাইলফলক" : "New Milestone"}
        </Button>
      </div>

      {message && <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">{message}</div>}

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <div className="flex w-full items-center justify-between gap-3">
            <CardTitle>{bn ? "সামগ্রিক অগ্রগতি" : "Overall Project Progress"}</CardTitle>
            <Button type="button" variant="link" size="sm" onClick={() => setShowCompleted((visible) => !visible)}>
              {bn ? "সম্পন্ন মাইলফলক" : "Completed milestones"} ({milestones.filter((milestone) => milestone.status === "completed").length})
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">{bn ? "ওজন অনুযায়ী" : "Weight-adjusted"}</span>
            <span className="text-lg font-semibold">{formatNumber(Math.round(overallProgress), locale)}%</span>
          </div>
          <Progress value={overallProgress} className="h-3" />
        </CardContent>
      </Card>

      {showCompleted && (
        <Card className="border-emerald-200 shadow-sm">
          <CardHeader><CardTitle>{bn ? "সম্পন্ন মাইলফলক" : "Completed Milestones"}</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {milestones.filter((milestone) => milestone.status === "completed").length === 0 ? (
              <p className="text-sm text-slate-500">{bn ? "কোনো সম্পন্ন মাইলফলক নেই।" : "No completed milestones."}</p>
            ) : milestones.filter((milestone) => milestone.status === "completed").map((milestone) => (
              <div key={milestone.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 p-3">
                <div>
                  <p className="text-sm font-medium">{bn ? milestone.title_bn : milestone.title_en}</p>
                  <p className="text-xs text-slate-500">100%</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void publishUpdate(milestone.id, 0, "not_started", milestone.is_published)}
                >
                  Mark Undone
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {showForm && (
        <Card className="border-slate-200 shadow-sm">
          <CardHeader><CardTitle>{bn ? "নতুন মাইলফলক" : "Create Milestone"}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={createMilestone} className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">Main / Parent Milestone</label>
                <select
                  className="h-8 w-full rounded-lg border border-slate-200 px-2 text-sm"
                  value={parentMode}
                  onChange={(event) => setParentMode(event.target.value as "main" | "existing")}
                >
                  <option value="main">Create as a new main milestone</option>
                  <option value="existing">Add sub-milestone under an existing milestone</option>
                </select>
              </div>
              {parentMode === "existing" && (
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium">Select Main Milestone</label>
                  <select
                    required
                    className="h-8 w-full rounded-lg border border-slate-200 px-2 text-sm"
                    value={form.parent_milestone_id}
                    onChange={(event) => setForm({ ...form, parent_milestone_id: event.target.value })}
                  >
                    <option value="">Select parent milestone</option>
                    {milestones.map((milestone) => (
                      <option key={milestone.id} value={milestone.id}>{bn ? milestone.title_bn : milestone.title_en}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="space-y-2">
                <label className="text-sm font-medium">English Title</label>
                <Input required value={form.title_en} onChange={(event) => setForm({ ...form, title_en: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Bangla Title</label>
                <Input required value={form.title_bn} onChange={(event) => setForm({ ...form, title_bn: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Start Date</label>
                <Input type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Expected Completion</label>
                <Input type="date" value={form.expected_completion_date} onChange={(event) => setForm({ ...form, expected_completion_date: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Weight</label>
                <Input type="number" min="0" step="0.25" value={form.weight} onChange={(event) => setForm({ ...form, weight: event.target.value })} />
                <p className="text-xs leading-5 text-slate-500">
                  Weight shows relative importance. Use 1 for equal importance, 2 for twice the importance, and 3 for three times the importance.
                </p>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3].map((weight) => (
                    <Button
                      key={weight}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setForm({ ...form, weight: String(weight) })}
                    >
                      {weight === 1 ? "Equal" : weight === 2 ? "Important" : "Major"}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <select
                  className="h-8 w-full rounded-lg border border-slate-200 px-2 text-sm"
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value })}
                >
                  <option value="not_started">Not Started</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="on_hold">On Hold</option>
                  <option value="delayed">Delayed</option>
                </select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">English Description</label>
                <textarea className="min-h-20 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" value={form.description_en} onChange={(event) => setForm({ ...form, description_en: event.target.value })} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">Bangla Description</label>
                <textarea className="min-h-20 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" value={form.description_bn} onChange={(event) => setForm({ ...form, description_bn: event.target.value })} />
              </div>
              <div className="flex items-center gap-2 md:col-span-2">
                <input type="checkbox" checked={form.is_published} onChange={(event) => setForm({ ...form, is_published: event.target.checked })} />
                <span className="text-sm">Publish to Members</span>
              </div>
              <div className="md:col-span-2">
                <Button type="submit" className="bg-slate-900">{bn ? "মাইলফলক তৈরি করুন" : "Create Milestone"}</Button>
                <Button
                  type="button"
                  variant="outline"
                  className="ml-2"
                  onClick={() => setForm({
                    parent_milestone_id: "",
                    title_en: "",
                    title_bn: "",
                    description_en: "",
                    description_bn: "",
                    start_date: "",
                    expected_completion_date: "",
                    weight: "1",
                    status: "not_started",
                    progress_percentage: "0",
                    is_published: true,
                  })}
                >
                  Reset Form
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {milestones.length > 0 && (
        <Card className="border-slate-200 shadow-sm">
          <CardHeader><CardTitle>{bn ? "মাইলফলক বাজেট" : "Milestone Budget"}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={saveBudget} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{bn ? "মাইলফলক" : "Milestone"}</label>
                <select
                  required
                  className="h-8 w-full rounded-lg border border-slate-200 px-2 text-sm"
                  value={budgetMilestoneId}
                  onChange={(event) => setBudgetMilestoneId(event.target.value)}
                >
                  <option value="">Select milestone</option>
                  {milestones.map((milestone) => (
                    <option key={milestone.id} value={milestone.id}>{bn ? milestone.title_bn : milestone.title_en}</option>
                  ))}
                </select>
              </div>
              <div className="grid gap-3 md:grid-cols-[1fr_1.5fr] md:items-end">
                <div className="space-y-2">
                  <label className="text-sm font-medium">{bn ? "মোট বাজেট" : "Total Budget"}</label>
                  <Input type="number" min="0" step="0.01" value={budgetForm.budget} onChange={(event) => setBudgetForm({ ...budgetForm, budget: event.target.value })} />
                </div>
                {budgetForm.budget && (
                  <p className="pb-2 text-sm text-slate-500">{amountInWords(budgetForm.budget, locale)}</p>
                )}
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{bn ? "সাব-হেড" : "Sub-tasks"}</p>
                  <Button type="button" size="sm" variant="outline" onClick={() => setBudgetForm({ ...budgetForm, tasks: [...budgetForm.tasks, { title_en: "", title_bn: "", budget: "" }] })}>
                    <Plus className="h-4 w-4" /> Add
                  </Button>
                </div>
                {budgetForm.tasks.map((task, index) => (
                  <div key={index} className="grid gap-2 md:grid-cols-[1fr_1fr_180px]">
                    <Input placeholder="English title" value={task.title_en} onChange={(event) => {
                      const tasks = [...budgetForm.tasks];
                      tasks[index] = { ...tasks[index], title_en: event.target.value };
                      setBudgetForm({ ...budgetForm, tasks });
                    }} />
                    <Input placeholder="Bangla title" value={task.title_bn} onChange={(event) => {
                      const tasks = [...budgetForm.tasks];
                      tasks[index] = { ...tasks[index], title_bn: event.target.value };
                      setBudgetForm({ ...budgetForm, tasks });
                    }} />
                    <Input type="number" min="0" step="0.01" placeholder="Budget" value={task.budget} onChange={(event) => {
                      const tasks = [...budgetForm.tasks];
                      tasks[index] = { ...tasks[index], budget: event.target.value };
                      setBudgetForm({ ...budgetForm, tasks });
                    }} />
                    {task.budget && <p className="text-xs text-slate-500 md:col-span-3">{amountInWords(task.budget, locale)}</p>}
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500">The budget will be divided equally among active members unless custom allocation is configured later.</p>
              <Button type="submit" className="bg-slate-900">Save Budget</Button>
              <Button
                type="button"
                variant="outline"
                className="ml-2"
                onClick={() => {
                  setBudgetMilestoneId("");
                  setBudgetForm({ budget: "", tasks: [{ title_en: "", title_bn: "", budget: "" }] });
                }}
              >
                Reset Form
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {archivedMilestones.length > 0 && (
        <Card className="border-amber-200 shadow-sm">
          <CardHeader><CardTitle>{bn ? "আর্কাইভকৃত মাইলফলক" : "Archived Milestones"}</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {archivedMilestones.map((milestone) => (
              <div key={milestone.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3">
                <span className="text-sm font-medium">{bn ? milestone.title_bn : milestone.title_en}</span>
                <Button size="sm" variant="outline" onClick={() => void milestoneAction("restore", milestone.id)}>
                  Restore
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {loading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : milestones.filter((milestone) => !milestone.parent_milestone_id).map((milestone, index) => (
          <Card key={milestone.id} className="border-slate-200 shadow-sm">
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Step {index + 1}
                </p>
                <CardTitle>{bn ? milestone.title_bn : milestone.title_en}</CardTitle>
                <p className="mt-1 text-xs text-slate-500">Weight: {milestone.weight}</p>
              </div>
              <Badge variant="secondary" className="capitalize">{milestone.status.replace("_", " ")}</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-slate-600">{bn ? milestone.description_bn : milestone.description_en}</p>
              {milestones.some((sub) => sub.parent_milestone_id === milestone.id) && (
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Sub-milestones</p>
                  <div className="space-y-2">
                    {milestones.filter((sub) => sub.parent_milestone_id === milestone.id).map((sub) => (
                      <div key={sub.id} className="flex items-center justify-between gap-3 rounded-md bg-white p-2">
                        <span className="text-sm font-medium">{bn ? sub.title_bn : sub.title_en}</span>
                        <Badge variant="secondary">{formatNumber(Number(sub.progress_percentage), locale)}%</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-sm font-medium">Budget: ৳{Number(milestone.budget ?? 0).toLocaleString(locale)}</p>
              {milestone.tasks?.length > 0 && (
                <div className="space-y-1">
                  {milestone.tasks.map((task) => (
                    <p key={task.id} className="text-xs text-slate-500">
                      {bn ? task.title_bn : task.title_en}: ৳{Number(task.budget).toLocaleString(locale)}
                    </p>
                  ))}
                </div>
              )}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Progress</span>
                  <span className="font-semibold">{formatNumber(Number(milestone.progress_percentage), locale)}%</span>
                </div>
                <Progress value={Number(milestone.progress_percentage)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  onClick={() => void publishUpdate(milestone.id, Math.min(100, Number(milestone.progress_percentage) + 10), "in_progress", milestone.is_published)}
                >
                  +10% Update
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void publishUpdate(milestone.id, 100, "completed", true)}
                >
                  Mark Completed
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => void editMilestone(milestone)}>Edit</Button>
                <Button size="sm" variant="outline" onClick={() => void milestoneAction("reset", milestone.id)}>Reset Status</Button>
                <Button size="sm" variant="outline" onClick={() => void milestoneAction("archive", milestone.id)}>Archive</Button>
              </div>
              {milestone.expected_completion_date && (
                <p className="flex items-center gap-2 text-xs text-slate-500">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {milestone.expected_completion_date}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
