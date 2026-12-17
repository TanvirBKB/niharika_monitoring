"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Copy, Plus, UserCheck, UserX } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";

type Member = {
  id: string;
  user_id: string;
  member_number: string;
  is_active: boolean;
  role: "manager" | "treasurer" | "project_administrator" | "member";
  profile: { full_name: string | null; phone: string | null } | null;
};

export function MemberManagement() {
  const locale = useLocale();
  const bn = locale === "bn";
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{ email: string; password: string } | null>(null);
  const [form, setForm] = useState({
    email: "",
    full_name: "",
    member_number: "",
    phone: "",
    role: "member" as Member["role"],
    password: "12345678",
  });

  async function load() {
    setLoading(true);
    const response = await fetch("/api/admin/members");
    const payload = await response.json();
    if (response.ok) setMembers(payload.members ?? []);
    else setMessage(payload.error ?? "Could not load members.");
    setLoading(false);
  }

  useEffect(() => {
    let active = true;

    async function loadInitialMembers() {
      const response = await fetch("/api/admin/members");
      const payload = await response.json();
      if (!active) return;
      if (response.ok) setMembers(payload.members ?? []);
      else setMessage(payload.error ?? "Could not load members.");
      setLoading(false);
    }

    void loadInitialMembers();
    return () => {
      active = false;
    };
  }, []);

  async function submitMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const response = await fetch("/api/admin/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const payload = await response.json();
    setSaving(false);
    if (!response.ok) {
      setMessage(payload.error ?? "Account creation failed.");
      return;
    }
    setCreatedCredentials({
      email: form.email,
      password: payload.default_password ?? form.password,
    });
    setMessage(bn ? "সদস্য অ্যাকাউন্ট তৈরি হয়েছে।" : "Member account created.");
    setForm({ email: "", full_name: "", member_number: "", phone: "", role: "member", password: "12345678" });
    await load();
  }

  async function updateMember(userId: string, update: { role?: Member["role"]; is_active?: boolean }) {
    setMessage("");
    const response = await fetch("/api/admin/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, ...update }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error ?? "Update failed.");
      return;
    }
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{bn ? "সদস্য ব্যবস্থাপনা" : "Member Management"}</h1>
          <p className="mt-1 text-sm text-slate-500">{bn ? "সদস্য অ্যাকাউন্ট ও ভূমিকা পরিচালনা করুন।" : "Create accounts and manage member roles."}</p>
        </div>
        <Button onClick={() => setShowForm((visible) => !visible)} className="bg-slate-900">
          <Plus className="h-4 w-4" />
          {bn ? "সদস্য যোগ করুন" : "Add Member"}
        </Button>
        <Link
          href="/admin/access-requests"
          className="flex h-8 items-center rounded-lg border border-slate-200 px-3 text-sm font-medium hover:bg-slate-50"
        >
          {bn ? "অ্যাকাউন্ট অনুরোধ" : "Access Requests"}
        </Link>
        <Link
          href="/admin/deposits"
          className="flex h-8 items-center rounded-lg border border-slate-200 px-3 text-sm font-medium hover:bg-slate-50"
        >
          {bn ? "সদস্য জমা যোগ করুন" : "Add Member Deposit"}
        </Link>
      </div>

      {message && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">{message}</div>
      )}

      {createdCredentials && (
        <Card className="border-emerald-200 bg-emerald-50 shadow-sm">
          <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold">{bn ? "WhatsApp-এ পাঠানোর তথ্য" : "Account details to send by WhatsApp"}</p>
              <p className="mt-1 text-sm text-slate-700">
                {createdCredentials.email} — {createdCredentials.password}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => void navigator.clipboard.writeText(`Email: ${createdCredentials.email}\nPassword: ${createdCredentials.password}`)}
            >
              <Copy className="h-4 w-4" />
              {bn ? "কপি করুন" : "Copy"}
            </Button>
          </CardContent>
        </Card>
      )}

      {showForm && (
        <Card className="border-slate-200 shadow-sm">
          <CardHeader><CardTitle>{bn ? "নতুন সদস্য অ্যাকাউন্ট" : "Create a new member account"}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submitMember} className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">{bn ? "পূর্ণ নাম" : "Full name"}</label>
                <Input required value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{bn ? "ইমেইল" : "Email"}</label>
                <Input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{bn ? "সদস্য নম্বর" : "Member number"}</label>
                <Input required value={form.member_number} onChange={(event) => setForm({ ...form, member_number: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{bn ? "ফোন" : "Phone"}</label>
                <Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{bn ? "ডিফল্ট পাসওয়ার্ড" : "Default password"}</label>
                <Input
                  required
                  type="text"
                  minLength={8}
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{bn ? "ভূমিকা" : "Role"}</label>
                <select
                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm"
                  value={form.role}
                  onChange={(event) => setForm({ ...form, role: event.target.value as Member["role"] })}
                >
                  <option value="member">Member</option>
                  <option value="treasurer">Treasurer</option>
                  <option value="project_administrator">Project Administrator</option>
                  <option value="manager">Manager</option>
                </select>
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={saving} className="w-full bg-slate-900">
                  <UserCheck className="h-4 w-4" />
                  {saving ? "..." : bn ? "অ্যাকাউন্ট তৈরি করুন" : "Create Account"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-200 shadow-sm">
        <CardHeader><CardTitle>{bn ? "সদস্য তালিকা" : "Members"}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{bn ? "সদস্য" : "Member"}</TableHead>
                <TableHead>{bn ? "নম্বর" : "Number"}</TableHead>
                <TableHead>{bn ? "ভূমিকা" : "Role"}</TableHead>
                <TableHead>{bn ? "অবস্থা" : "Status"}</TableHead>
                <TableHead className="text-right">{bn ? "কর্ম" : "Actions"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="py-8 text-center text-slate-500">Loading...</TableCell></TableRow>
              ) : members.map((member) => (
                <TableRow key={member.user_id}>
                  <TableCell>
                    <p className="font-medium">{member.profile?.full_name ?? "Unnamed member"}</p>
                    <p className="text-xs text-slate-500">{member.profile?.phone ?? ""}</p>
                  </TableCell>
                  <TableCell>{member.member_number}</TableCell>
                  <TableCell>
                    <select
                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                      value={member.role}
                      onChange={(event) => updateMember(member.user_id, { role: event.target.value as Member["role"] })}
                    >
                      <option value="member">Member</option>
                      <option value="treasurer">Treasurer</option>
                      <option value="project_administrator">Project Administrator</option>
                      <option value="manager">Manager</option>
                    </select>
                  </TableCell>
                  <TableCell>
                    <Badge className={member.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}>
                      {member.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateMember(member.user_id, { is_active: !member.is_active })}
                    >
                      {member.is_active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                      {member.is_active ? "Deactivate" : "Activate"}
                    </Button>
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
