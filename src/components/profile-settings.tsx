"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Camera, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function ProfileSettings() {
  const locale = useLocale();
  const bn = locale === "bn";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    preferred_language: "en" as "en" | "bn",
  });
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [initials, setInitials] = useState("U");

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      const response = await fetch("/api/profile");
      const payload = await response.json();
      if (!active) return;
      if (response.ok && payload.profile) {
        const profile = payload.profile;
        setForm({
          full_name: profile.full_name ?? "",
          phone: profile.phone ?? "",
          preferred_language: profile.preferred_language === "bn" ? "bn" : "en",
        });
        setAvatarUrl(profile.avatar_url ?? null);
        setInitials(
          (profile.full_name ?? "User")
            .split(" ")
            .map((part: string) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase(),
        );
      }
      setLoading(false);
    }
    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  async function submitProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const payload = await response.json();
    setSaving(false);
    if (!response.ok) {
      setMessage(payload.error ?? "Could not save profile.");
      return;
    }
    setMessage(bn ? "প্রোফাইল সংরক্ষিত হয়েছে।" : "Profile saved.");
  }

  async function uploadAvatar(file: File) {
    setUploading(true);
    setMessage("");
    const supabase = createSupabaseBrowserClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      setMessage("Could not verify the signed-in account.");
      setUploading(false);
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${userData.user.id}/avatar.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("member_avatars")
      .upload(path, file, { upsert: true, contentType: file.type });

    if (uploadError) {
      setMessage(uploadError.message);
      setUploading(false);
      return;
    }

    const { data: publicUrl } = supabase.storage
      .from("member_avatars")
      .getPublicUrl(path);

    const { error: profileError } = await supabase
      .from("profiles")
      .update({ avatar_url: publicUrl.publicUrl })
      .eq("id", userData.user.id);

    setUploading(false);
    if (profileError) {
      setMessage(profileError.message);
      return;
    }
    setAvatarUrl(`${publicUrl.publicUrl}?t=${Date.now()}`);
    setMessage(bn ? "প্রোফাইল ছবি আপলোড হয়েছে।" : "Profile photo uploaded.");
  }

  if (loading) {
    return <p className="text-sm text-slate-500">Loading...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {bn ? "আমার প্রোফাইল" : "My Profile"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {bn ? "নিজের নাম, যোগাযোগ ও পছন্দের ভাষা পরিবর্তন করুন।" : "Update your name, contact details, and language."}
        </p>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader><CardTitle>{bn ? "ব্যক্তিগত তথ্য" : "Personal information"}</CardTitle></CardHeader>
        <CardContent>
          <div className="mb-6 flex items-center gap-4">
            <Avatar size="lg" className="h-20 w-20">
              {avatarUrl && <AvatarImage src={avatarUrl} alt="Profile photo" />}
              <AvatarFallback className="bg-slate-900 text-lg text-white">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadAvatar(file);
                }}
              />
              <Button
                type="button"
                variant="outline"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="h-4 w-4" />
                {uploading ? "Uploading..." : bn ? "ছবি পরিবর্তন" : "Change Photo"}
              </Button>
              <p className="mt-2 text-xs text-slate-500">PNG, JPG or WebP</p>
            </div>
          </div>

          <form onSubmit={submitProfile} className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "পূর্ণ নাম" : "Full Name"}</label>
              <Input
                required
                value={form.full_name}
                onChange={(event) => {
                  setForm({ ...form, full_name: event.target.value });
                  setInitials(
                    event.target.value
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase(),
                  );
                }}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "ফোন" : "Phone"}</label>
              <Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{bn ? "ভাষা" : "Language"}</label>
              <select
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm"
                value={form.preferred_language}
                onChange={(event) => setForm({ ...form, preferred_language: event.target.value as "en" | "bn" })}
              >
                <option value="en">English</option>
                <option value="bn">বাংলা</option>
              </select>
            </div>
            {message && <p className="text-sm text-slate-700 md:col-span-2">{message}</p>}
            <div className="md:col-span-2">
              <Button type="submit" disabled={saving} className="bg-slate-900">
                <Save className="h-4 w-4" />
                {saving ? "..." : bn ? "সংরক্ষণ" : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
