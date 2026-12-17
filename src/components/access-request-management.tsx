"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Check, Copy, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type AccessRequest = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  status: "pending" | "approved" | "rejected";
  requested_at: string;
  rejection_reason: string | null;
};

export function AccessRequestManagement() {
  const locale = useLocale();
  const bn = locale === "bn";
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null);
  const [memberNumber, setMemberNumber] = useState<Record<string, string>>({});

  function suggestedMemberNumber(fullName: string) {
    const prefix = fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("")
      .replace(/[^A-Z]/g, "")
      .slice(0, 2)
      .padEnd(2, "M");
    return `${prefix}-auto`;
  }

  async function load() {
    setLoading(true);
    const response = await fetch("/api/admin/access-requests");
    const payload = await response.json();
    if (response.ok) setRequests(payload.requests ?? []);
    else setMessage(payload.error ?? "Could not load requests.");
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      const response = await fetch("/api/admin/access-requests");
      const payload = await response.json();
      if (!active) return;
      if (response.ok) setRequests(payload.requests ?? []);
      else setMessage(payload.error ?? "Could not load requests.");
      setLoading(false);
    }
    void initialLoad();
    return () => { active = false; };
  }, []);

  async function review(requestId: string, action: "approve" | "reject") {
    setMessage("");
    setCredentials(null);
    const response = await fetch("/api/admin/access-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        request_id: requestId,
        action,
        member_number: action === "approve" ? memberNumber[requestId] : undefined,
        role: "member",
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Could not review request.");
      return;
    }

    setRequests((current) => current.filter((item) => item.id !== requestId));
    if (action === "approve") {
      setCredentials({ email: payload.email, password: payload.default_password });
      setMessage(bn ? "অ্যাকাউন্ট তৈরি ও অনুমোদিত হয়েছে।" : "Account created and approved.");
    } else {
      setMessage(bn ? "অনুরোধ প্রত্যাখ্যান হয়েছে।" : "Request rejected.");
    }
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{bn ? "অ্যাকাউন্ট অনুরোধ" : "Access Requests"}</h1>
        <p className="mt-1 text-sm text-slate-500">{bn ? "সদস্যদের অ্যাকাউন্ট অনুরোধ অনুমোদন বা প্রত্যাখ্যান করুন।" : "Approve or reject member account requests."}</p>
      </div>

      {message && <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">{message}</div>}

      {credentials && (
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold">Email: {credentials.email}<br />Password: {credentials.password}</p>
            <Button
              variant="outline"
              onClick={() => void navigator.clipboard.writeText(`Email: ${credentials.email}\nPassword: ${credentials.password}`)}
            >
              <Copy className="h-4 w-4" />{bn ? "কপি করুন" : "Copy"}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>{bn ? "অনুরোধ তালিকা" : "Requests"}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{bn ? "সদস্য" : "Applicant"}</TableHead>
                <TableHead>{bn ? "যোগাযোগ" : "Contact"}</TableHead>
                <TableHead>{bn ? "সদস্য নম্বর" : "Member number"}</TableHead>
                <TableHead>{bn ? "অবস্থা" : "Status"}</TableHead>
                <TableHead className="text-right">{bn ? "কর্ম" : "Actions"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="py-8 text-center">Loading...</TableCell></TableRow>
              ) : requests.filter((item) => item.status === "pending").map((item) => (
                <TableRow key={item.id}>
                  <TableCell><p className="font-medium">{item.full_name}</p></TableCell>
                  <TableCell><p className="text-sm">{item.email}</p><p className="text-xs text-slate-500">{item.phone ?? ""}</p></TableCell>
                  <TableCell>
                    {item.status === "pending" ? (
                      <Input
                        className="h-8 max-w-32"
                        placeholder={suggestedMemberNumber(item.full_name)}
                        value={memberNumber[item.id] ?? ""}
                        onChange={(event) => setMemberNumber({ ...memberNumber, [item.id]: event.target.value })}
                      />
                    ) : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">Pending</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {item.status === "pending" && (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" onClick={() => void review(item.id, "approve")}>
                          <Check className="h-4 w-4" />{bn ? "অনুমোদন" : "Approve"}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void review(item.id, "reject")}>
                          <X className="h-4 w-4" />{bn ? "প্রত্যাখ্যান" : "Reject"}
                        </Button>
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
