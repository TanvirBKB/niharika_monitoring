"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Check, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { amountInWords } from "@/lib/amount-in-words";

type Member = {
  user_id: string;
  member_number: string;
  profiles: { full_name: string | null } | null;
};

type Deposit = {
  id: string;
  member_id: string;
  amount: number;
  deposit_date: string;
  payment_method: string;
  bank_reference: string | null;
  status: "pending" | "approved" | "rejected";
};

export function DepositManagement() {
  const locale = useLocale();
  const bn = locale === "bn";
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    member_id: "",
    amount: "",
    deposit_date: new Date().toISOString().slice(0, 10),
    payment_method: "Cash",
    bank_reference: "",
    description: "",
  });

  async function load() {
    setLoading(true);
    const response = await fetch("/api/admin/deposits");
    const payload = await response.json();
    if (response.ok) {
      setDeposits(payload.deposits ?? []);
      setMembers(payload.members ?? []);
    } else {
      setMessage(payload.error ?? "Could not load deposits.");
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      const response = await fetch("/api/admin/deposits");
      const payload = await response.json();
      if (!active) return;
      if (response.ok) {
        setDeposits(payload.deposits ?? []);
        setMembers(payload.members ?? []);
      } else {
        setMessage(payload.error ?? "Could not load deposits.");
      }
      setLoading(false);
    }
    void initialLoad();
    return () => { active = false; };
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const response = await fetch("/api/admin/deposits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, amount: Number(form.amount) }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not add deposit.");
      return;
    }
    setMessage(payload.status === "approved"
      ? (bn ? "জমা অনুমোদনসহ যোগ হয়েছে।" : "Deposit added and approved.")
      : (bn ? "জমা অপেক্ষমাণ অবস্থায় যোগ হয়েছে।" : "Deposit added for manager approval."));
    setForm({ ...form, member_id: "", amount: "", bank_reference: "", description: "" });
    await load();
  }

  async function review(depositId: string, action: "approve" | "reject") {
    setMessage("");
    const response = await fetch("/api/admin/deposits", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deposit_id: depositId, action }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not review deposit.");
      return;
    }
    setMessage(action === "approve"
      ? (bn ? "জমা অনুমোদিত হয়েছে।" : "Deposit approved.")
      : (bn ? "জমা প্রত্যাখ্যান হয়েছে।" : "Deposit rejected."));
    await load();
  }

  const memberName = (memberId: string) =>
    members.find((member) => member.user_id === memberId)?.profiles?.full_name
    ?? members.find((member) => member.user_id === memberId)?.member_number
    ?? memberId.slice(0, 8);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{bn ? "সদস্য জমা" : "Member Deposits"}</h1>
        <p className="mt-1 text-sm text-slate-500">{bn ? "সদস্যের জমা যোগ ও অনুমোদন করুন।" : "Add member deposits and manage approval."}</p>
      </div>

      {message && <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">{message}</div>}

      <Card>
        <CardHeader><CardTitle>{bn ? "নতুন জমা" : "Add Deposit"}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "সদস্য" : "Member"}</label>
              <select required className="h-8 w-full rounded-lg border border-slate-200 px-2 text-sm" value={form.member_id} onChange={(event) => setForm({ ...form, member_id: event.target.value })}>
                <option value="">Select member</option>
                {members.map((member) => <option key={member.user_id} value={member.user_id}>{member.profiles?.full_name ?? member.member_number}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "পরিমাণ" : "Amount"}</label>
              <Input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />
              {form.amount && <p className="text-xs text-slate-500">{amountInWords(form.amount, locale)}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "তারিখ" : "Deposit date"}</label>
              <Input required type="date" value={form.deposit_date} onChange={(event) => setForm({ ...form, deposit_date: event.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "পেমেন্ট পদ্ধতি" : "Payment method"}</label>
              <select className="h-8 w-full rounded-lg border border-slate-200 px-2 text-sm" value={form.payment_method} onChange={(event) => setForm({ ...form, payment_method: event.target.value })}>
                <option>Cash</option><option>Bank</option><option>Mobile Banking</option><option>Cheque</option>
              </select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">{bn ? "রেফারেন্স / বিবরণ" : "Reference / Description"}</label>
              <Input value={form.bank_reference} onChange={(event) => setForm({ ...form, bank_reference: event.target.value })} />
            </div>
            <Button type="submit" className="bg-slate-900 md:col-span-2">{bn ? "জমা যোগ করুন" : "Add Deposit"}</Button>
            <Button
              type="button"
              variant="outline"
              className="md:col-span-2"
              onClick={() => setForm({
                member_id: "",
                amount: "",
                deposit_date: new Date().toISOString().slice(0, 10),
                payment_method: "Cash",
                bank_reference: "",
                description: "",
              })}
            >
              Reset Form
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{bn ? "জমা তালিকা" : "Deposit List"}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader><TableRow><TableHead>Member</TableHead><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>Method</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {loading ? <TableRow><TableCell colSpan={6} className="py-8 text-center">Loading...</TableCell></TableRow> : deposits.map((deposit) => (
                <TableRow key={deposit.id}>
                  <TableCell>{memberName(deposit.member_id)}</TableCell>
                  <TableCell>{deposit.deposit_date}</TableCell>
                  <TableCell className="font-semibold">৳{Number(deposit.amount).toLocaleString("en-BD")}</TableCell>
                  <TableCell>{deposit.payment_method}</TableCell>
                  <TableCell><Badge variant="secondary">{deposit.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    {deposit.status === "pending" && (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" onClick={() => void review(deposit.id, "approve")}><Check className="h-4 w-4" />Approve</Button>
                        <Button size="sm" variant="outline" onClick={() => void review(deposit.id, "reject")}><X className="h-4 w-4" />Reject</Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
