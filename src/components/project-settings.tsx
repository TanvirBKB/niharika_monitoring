"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";

export function ProjectSettings() {
  const locale = useLocale();
  const bn = locale === "bn";
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    name_en: "",
    name_bn: "",
    description_en: "",
    description_bn: "",
  });

  useEffect(() => {
    void fetch("/api/admin/project")
      .then((response) => response.json())
      .then((payload) => {
        if (payload.project) {
          setForm({
            name_en: payload.project.name_en ?? "",
            name_bn: payload.project.name_bn ?? "",
            description_en: payload.project.description_en ?? "",
            description_bn: payload.project.description_bn ?? "",
          });
        }
      });
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const response = await fetch("/api/admin/project", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const payload = await response.json();
    setSaving(false);
    if (!response.ok) {
      setMessage(payload.error ?? "Could not save project settings.");
      return;
    }
    setMessage(bn ? "প্রকল্প সেটিংস সংরক্ষিত হয়েছে।" : "Project settings saved.");
  }

  async function seedMilestones() {
    setSaving(true);
    setMessage("");
    const response = await fetch("/api/admin/project", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "X-Action": "seed-milestones",
      },
      body: JSON.stringify(form),
    });
    const payload = await response.json();
    setSaving(false);
    if (!response.ok) {
      setMessage(payload.error ?? "Could not create milestone template.");
      return;
    }
    setMessage(
      bn
        ? "ডিফল্ট মাইলফলক কাঠামো প্রস্তুত/যাচাই হয়েছে।"
        : "Default milestone structure was created or already existed.",
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{bn ? "প্রকল্প সেটিংস" : "Project Settings"}</h1>
        <p className="mt-1 text-sm text-slate-500">{bn ? "প্রকল্পের নাম ও বিবরণ পরিচালনা করুন।" : "Manage project names and descriptions."}</p>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader><CardTitle>{bn ? "প্রকল্প তথ্য" : "Project information"}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={save} className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "ইংরেজি নাম" : "English name"}</label>
              <Input required value={form.name_en} onChange={(event) => setForm({ ...form, name_en: event.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "বাংলা নাম" : "Bangla name"}</label>
              <Input required value={form.name_bn} onChange={(event) => setForm({ ...form, name_bn: event.target.value })} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">{bn ? "ইংরেজি বিবরণ" : "English description"}</label>
              <textarea
                className="min-h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={form.description_en}
                onChange={(event) => setForm({ ...form, description_en: event.target.value })}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">{bn ? "বাংলা বিবরণ" : "Bangla description"}</label>
              <textarea
                className="min-h-24 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={form.description_bn}
                onChange={(event) => setForm({ ...form, description_bn: event.target.value })}
              />
            </div>
            {message && <p className="text-sm text-slate-700 md:col-span-2">{message}</p>}
            <div className="md:col-span-2">
              <Button type="submit" disabled={saving} className="bg-slate-900">
                <Save className="h-4 w-4" />
                {saving ? "..." : bn ? "সংরক্ষণ" : "Save changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle>{bn ? "ডিফল্ট প্রকল্প কাঠামো" : "Default Project Structure"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm leading-6 text-slate-600">
            {bn
              ? "প্রথমবারের জন্য সাধারণ নির্মাণ ধাপ স্বয়ংক্রিয়ভাবে তৈরি করুন। তৈরি হওয়ার পর মিলestones পৃষ্ঠায় নাম, অগ্রগতি, ওজন ও কাজের উপ-হেড পরিবর্তন করতে পারবেন।"
              : "Create a standard construction structure for the first setup. After creation, edit names, progress, weights, and sub-tasks on the Milestones page."}
          </p>
          <Button type="button" variant="outline" disabled={saving} onClick={() => void seedMilestones()}>
            {bn ? "ডিফল্ট মাইলফলক তৈরি করুন" : "Create Default Milestones"}
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          { title: bn ? "সদস্য ব্যবস্থাপনা" : "Member Management", href: "/admin/members" },
          { title: bn ? "অ্যাকাউন্ট অনুরোধ" : "Access Requests", href: "/admin/access-requests" },
          { title: bn ? "আয় ও ব্যয়" : "Income and Expenses", href: "/admin/accounting" },
          { title: bn ? "সদস্য জমা" : "Member Deposits", href: "/admin/deposits" },
          { title: bn ? "আয় তালিকাভুক্ত করুন" : "Record Income", href: "/admin/income" },
          { title: bn ? "ব্যয় তালিকাভুক্ত করুন" : "Record Expense", href: "/admin/expenses" },
          { title: bn ? "আর্থিক বিভাগ" : "Financial Categories", href: "/admin/purposes" },
          { title: bn ? "অপেক্ষমাণ অনুমোদন" : "Pending Approvals", href: "/admin/approvals" },
          { title: bn ? "আর্থিক প্রতিবেদন" : "Financial Reports", href: "/admin/reports" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-xl border border-slate-200 bg-white p-5 text-sm font-semibold shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            {item.title}
          </Link>
        ))}
      </div>
    </div>
  );
}
