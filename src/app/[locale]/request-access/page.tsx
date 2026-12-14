"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Link } from "@/i18n/navigation";

export default function RequestAccessPage() {
  const locale = useLocale();
  const bn = locale === "bn";
  const [form, setForm] = useState({ full_name: "", email: "", phone: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    const response = await fetch("/api/access-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const payload = await response.json();
    setBusy(false);

    if (!response.ok) {
      setError(payload.error ?? "Could not submit the request.");
      return;
    }

    setMessage(bn
      ? "অনুরোধ পাঠানো হয়েছে। ম্যানেজার অনুমোদন করলে লগইন করবেন।"
      : "Request submitted. You can log in after the Manager approves it.");
    setForm({ full_name: "", email: "", phone: "" });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-5 flex justify-end"><LanguageSwitcher /></div>
        <form onSubmit={submit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <p className="text-sm font-medium text-blue-700">{bn ? "সদস্য অ্যাক্সেস" : "Member access"}</p>
            <h1 className="mt-1 text-2xl font-semibold">{bn ? "অ্যাকাউন্টের অনুরোধ" : "Request an account"}</h1>
            <p className="mt-2 text-sm text-slate-500">
              {bn ? "ম্যানেজার আপনার অনুরোধ যাচাই ও অনুমোদন করবেন।" : "The Manager will review and approve your request."}
            </p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{bn ? "পূর্ণ নাম" : "Full name"}</label>
            <Input required minLength={2} value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{bn ? "ইমেইল" : "Email"}</label>
            <Input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{bn ? "ফোন নম্বর" : "Phone number"}</label>
            <Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {message && <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
          <Button type="submit" disabled={busy} className="h-11 w-full bg-slate-900">
            {busy ? "..." : bn ? "অনুরোধ পাঠান" : "Submit Request"}
          </Button>
          <Link href="/" className="block text-center text-sm text-slate-600 hover:text-slate-950">
            {bn ? "লগইন পৃষ্ঠায় ফিরে যান" : "Back to login"}
          </Link>
        </form>
      </div>
    </main>
  );
}
