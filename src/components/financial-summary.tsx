"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/format";

type Transaction = {
  id: string;
  head_id?: string;
  transaction_type: "income" | "expense" | "refund" | "adjustment";
  amount: number;
  transaction_date: string;
  status: "pending" | "approved" | "rejected";
};

type Deposit = {
  id: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
};

type FinancialHead = {
  id: string;
  name_en: string;
};

export function FinancialSummary() {
  const locale = useLocale();
  const bn = locale === "bn";
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [heads, setHeads] = useState<FinancialHead[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const [accountingResponse, depositResponse] = await Promise.all([
        fetch("/api/admin/accounting"),
        fetch("/api/admin/deposits"),
      ]);
      const accounting = await accountingResponse.json();
      const depositPayload = await depositResponse.json();
      if (!active) return;
      if (!accountingResponse.ok) setMessage(accounting.error ?? "Could not load financial summary.");
      if (!depositResponse.ok) setMessage(depositPayload.error ?? "Could not load deposits.");
      setTransactions(accounting.transactions ?? []);
      setHeads(accounting.heads ?? []);
      setDeposits(depositPayload.deposits ?? []);
    }
    void load();
    return () => { active = false; };
  }, []);

  const approvedTransactions = transactions.filter((item) => item.status === "approved");
  const approvedDeposits = deposits.filter((item) => item.status === "approved");
  const memberDeposits = approvedDeposits.reduce((sum, item) => sum + Number(item.amount), 0);
  const memberDepositHeadIds = new Set(
    heads
      .filter((head) => head.name_en.toLowerCase().includes("member deposit"))
      .map((head) => head.id),
  );
  const income = approvedTransactions
    .filter((item) =>
      (item.transaction_type === "income" || item.transaction_type === "refund")
      && !memberDepositHeadIds.has(item.head_id ?? ""),
    )
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const expenses = approvedTransactions
    .filter((item) => item.transaction_type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const adjustments = approvedTransactions
    .filter((item) => item.transaction_type === "adjustment")
    .reduce((sum, item) => sum + (Number(item.amount) > 0 ? Number(item.amount) : 0), 0);
  const balance = memberDeposits + income - expenses + adjustments;

  const cards = [
    { label: bn ? "অনুমোদিত সদস্য জমা" : "Approved Member Deposits", value: memberDeposits },
    { label: bn ? "অন্যান্য আয়" : "Other Income", value: income },
    { label: bn ? "অনুমোদিত ব্যয়" : "Approved Expenses", value: expenses },
    { label: bn ? "প্রজেক্ট ব্যালেন্স" : "Project Balance", value: balance },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{bn ? "আর্থিক সারসংক্ষেপ" : "Financial Summary"}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {bn ? "শুধু অনুমোদিত তথ্য হিসাব করা হয়েছে।" : "Only approved financial records are included."}
        </p>
      </div>
      {message && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{message}</p>}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader><CardTitle className="text-sm font-medium text-slate-500">{card.label}</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-semibold">{formatCurrency(card.value, locale)}</p></CardContent>
          </Card>
        ))}
      </section>
      <Card>
        <CardHeader><CardTitle>{bn ? "সাম্প্রতিক অনুমোদিত লেনদেন" : "Recent Approved Transactions"}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{bn ? "তারিখ" : "Date"}</TableHead>
                <TableHead>{bn ? "প্রকার" : "Type"}</TableHead>
                <TableHead className="text-right">{bn ? "পরিমাণ" : "Amount"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {approvedTransactions.length === 0 ? (
                <TableRow><TableCell colSpan={3} className="py-8 text-center text-slate-500">{bn ? "কোনো অনুমোদিত লেনদেন নেই।" : "No approved transactions."}</TableCell></TableRow>
              ) : approvedTransactions.slice(0, 20).map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.transaction_date}</TableCell>
                  <TableCell className="capitalize">{item.transaction_type}</TableCell>
                  <TableCell className="text-right font-semibold">{formatCurrency(Number(item.amount), locale)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
