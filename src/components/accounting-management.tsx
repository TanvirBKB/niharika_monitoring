"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Check, Plus, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/format";
import { amountInWords } from "@/lib/amount-in-words";

type FinancialHead = {
  id: string;
  name_en: string;
  name_bn: string;
  type: "income" | "expense";
};

type Transaction = {
  id: string;
  head_id: string;
  transaction_type: "income" | "expense" | "refund" | "adjustment";
  amount: number;
  transaction_date: string;
  payment_method: string;
  reference_number: string | null;
  status: "pending" | "approved" | "rejected";
};

export function AccountingManagement() {
  const locale = useLocale();
  const bn = locale === "bn";
  const [heads, setHeads] = useState<FinancialHead[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [category, setCategory] = useState({
    name_en: "",
    name_bn: "",
    type: "income" as "income" | "expense",
  });
  const [form, setForm] = useState({
    head_id: "",
    transaction_type: "income" as "income" | "expense" | "refund" | "adjustment",
    amount: "",
    transaction_date: new Date().toISOString().slice(0, 10),
    payment_method: "Cash",
    reference_number: "",
    description: "",
  });

  async function load() {
    setLoading(true);
    const response = await fetch("/api/admin/accounting");
    const payload = await response.json();
    if (response.ok) {
      setHeads(payload.heads ?? []);
      setTransactions(payload.transactions ?? []);
    } else {
      setMessage(payload.error ?? "Could not load accounting records.");
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      const response = await fetch("/api/admin/accounting");
      const payload = await response.json();
      if (!active) return;
      if (response.ok) {
        setHeads(payload.heads ?? []);
        setTransactions(payload.transactions ?? []);
      } else {
        setMessage(payload.error ?? "Could not load accounting records.");
      }
      setLoading(false);
    }
    void initialLoad();
    return () => {
      active = false;
    };
  }, []);

  async function addCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const response = await fetch("/api/admin/accounting?action=head", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(category),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not add category.");
      return;
    }
    setCategory({ name_en: "", name_bn: "", type: "income" });
    setShowCategoryForm(false);
    setMessage(bn ? "বিভাগ যোগ হয়েছে।" : "Category added.");
    await load();
  }

  async function addTransaction(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const response = await fetch("/api/admin/accounting", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, amount: Number(form.amount) }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not add transaction.");
      return;
    }
    setMessage(
      payload.status === "approved"
        ? bn ? "লেনদেন অনুমোদনসহ যোগ হয়েছে।" : "Transaction added and approved."
        : bn ? "লেনদেন অনুমোদনের অপেক্ষায় আছে।" : "Transaction is waiting for Manager approval.",
    );
    setForm({
      head_id: "",
      transaction_type: "income",
      amount: "",
      transaction_date: new Date().toISOString().slice(0, 10),
      payment_method: "Cash",
      reference_number: "",
      description: "",
    });
    await load();
  }

  async function review(transactionId: string, action: "approve" | "reject") {
    setMessage("");
    const response = await fetch("/api/admin/accounting", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transaction_id: transactionId, action }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not review transaction.");
      return;
    }
    setMessage(action === "approve"
      ? bn ? "লেনদেন অনুমোদিত হয়েছে।" : "Transaction approved."
      : bn ? "লেনদেন প্রত্যাখ্যান হয়েছে।" : "Transaction rejected.");
    await load();
  }

  const headName = (headId: string) => {
    const head = heads.find((item) => item.id === headId);
    return head ? (bn ? head.name_bn : head.name_en) : "—";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {bn ? "আয় ও ব্যয়" : "Income and Expenses"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {bn ? "লেনদেন এবং আর্থিক বিভাগ পরিচালনা করুন।" : "Manage transactions and financial categories."}
          </p>
        </div>
        <Button type="button" onClick={() => setShowCategoryForm((visible) => !visible)} className="bg-slate-900">
          <Plus className="h-4 w-4" />
          {bn ? "নতুন বিভাগ" : "New Category"}
        </Button>
      </div>

      {message && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">{message}</div>
      )}

      {showCategoryForm && (
        <Card className="border-slate-200 shadow-sm">
          <CardHeader><CardTitle>{bn ? "আর্থিক বিভাগ" : "Financial Category"}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={addCategory} className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <label className="text-sm font-medium">{bn ? "ইংরেজি নাম" : "English Name"}</label>
                <Input required value={category.name_en} onChange={(event) => setCategory({ ...category, name_en: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{bn ? "বাংলা নাম" : "Bangla Name"}</label>
                <Input required value={category.name_bn} onChange={(event) => setCategory({ ...category, name_bn: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{bn ? "প্রকার" : "Type"}</label>
                <select
                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm"
                  value={category.type}
                  onChange={(event) => setCategory({ ...category, type: event.target.value as "income" | "expense" })}
                >
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
              </div>
              <div className="md:col-span-3">
                <Button type="submit" className="bg-slate-900">{bn ? "বিভাগ যোগ করুন" : "Add Category"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-200 shadow-sm">
        <CardHeader><CardTitle>{bn ? "নতুন লেনদেন" : "New Transaction"}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={addTransaction} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "বিভাগ" : "Category"}</label>
              <select required className="h-8 w-full rounded-lg border border-slate-200 px-2 text-sm" value={form.head_id} onChange={(event) => setForm({ ...form, head_id: event.target.value })}>
                <option value="">Select category</option>
                {heads.map((head) => (
                  <option key={head.id} value={head.id}>{bn ? head.name_bn : head.name_en}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "লেনদেনের প্রকার" : "Transaction Type"}</label>
              <select className="h-8 w-full rounded-lg border border-slate-200 px-2 text-sm" value={form.transaction_type} onChange={(event) => setForm({ ...form, transaction_type: event.target.value as "income" | "expense" | "refund" | "adjustment" })}>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
                <option value="refund">Refund</option>
                <option value="adjustment">Adjustment</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "পরিমাণ" : "Amount"}</label>
              <Input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />
              {form.amount && <p className="text-xs text-slate-500">{amountInWords(form.amount, locale)}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "তারিখ" : "Transaction Date"}</label>
              <Input required type="date" value={form.transaction_date} onChange={(event) => setForm({ ...form, transaction_date: event.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "পেমেন্ট পদ্ধতি" : "Payment Method"}</label>
              <select className="h-8 w-full rounded-lg border border-slate-200 px-2 text-sm" value={form.payment_method} onChange={(event) => setForm({ ...form, payment_method: event.target.value })}>
                <option>Cash</option>
                <option>Bank</option>
                <option>Mobile Banking</option>
                <option>Cheque</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "রেফারেন্স নম্বর" : "Reference Number"}</label>
              <Input value={form.reference_number} onChange={(event) => setForm({ ...form, reference_number: event.target.value })} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">{bn ? "বিবরণ" : "Description"}</label>
              <Input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" className="bg-slate-900">{bn ? "লেনদেন যোগ করুন" : "Add Transaction"}</Button>
              <Button
                type="button"
                variant="outline"
                className="ml-2"
                onClick={() => setForm({
                  head_id: "",
                  transaction_type: "income",
                  amount: "",
                  transaction_date: new Date().toISOString().slice(0, 10),
                  payment_method: "Cash",
                  reference_number: "",
                  description: "",
                })}
              >
                Reset Form
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader><CardTitle>{bn ? "লেনদেন তালিকা" : "Transactions"}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{bn ? "তারিখ" : "Date"}</TableHead>
                <TableHead>{bn ? "বিভাগ" : "Category"}</TableHead>
                <TableHead>{bn ? "প্রকার" : "Type"}</TableHead>
                <TableHead className="text-right">{bn ? "পরিমাণ" : "Amount"}</TableHead>
                <TableHead>{bn ? "অবস্থা" : "Status"}</TableHead>
                <TableHead className="text-right">{bn ? "কর্ম" : "Actions"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center">Loading...</TableCell></TableRow>
              ) : transactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell>{transaction.transaction_date}</TableCell>
                  <TableCell>{headName(transaction.head_id)}</TableCell>
                  <TableCell className="capitalize">{transaction.transaction_type}</TableCell>
                  <TableCell className={`text-right font-semibold ${transaction.transaction_type === "expense" ? "text-red-700" : "text-emerald-700"}`}>
                    {formatCurrency(Number(transaction.amount), locale)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{transaction.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {transaction.status === "pending" && (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" onClick={() => void review(transaction.id, "approve")}><Check className="h-4 w-4" />Approve</Button>
                        <Button size="sm" variant="outline" onClick={() => void review(transaction.id, "reject")}><X className="h-4 w-4" />Reject</Button>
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
