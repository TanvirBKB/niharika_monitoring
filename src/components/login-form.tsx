"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function LoginForm() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [authError, setAuthError] = useState("");
  const schema = z.object({
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
  });
  type LoginValues = z.infer<typeof schema>;
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    setAuthError("");
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setAuthError(error.message);
      return;
    }

    if (!data.user) {
      setAuthError("Login could not be completed.");
      return;
    }

    const { data: memberships } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id)
      .limit(1);

    const role = memberships?.[0]?.role;
    const isAdministrator = ["manager", "treasurer", "project_administrator"].includes(role ?? "");
    router.replace(isAdministrator ? "/admin" : "/member", { locale });
    // Authentication is intentionally not connected in Phase 1.
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="email">{t("common.email")}</label>
        <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
        {form.formState.errors.email && (
          <p className="text-xs text-red-600">{form.formState.errors.email.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="password">{t("common.password")}</label>
        <Input id="password" type="password" autoComplete="current-password" {...form.register("password")} />
        {form.formState.errors.password && (
          <p className="text-xs text-red-600">{form.formState.errors.password.message}</p>
        )}
      </div>
        {authError && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {authError}
          </p>
        )}
      <div className="flex items-center justify-between text-sm">
        <button type="button" className="text-slate-600 hover:text-slate-950">
          {t("common.forgotPassword")}
        </button>
      </div>
      <Button className="h-11 w-full bg-slate-900 hover:bg-slate-800" type="submit">
        {t("common.login")}
      </Button>
      <div className="grid grid-cols-2 gap-3 pt-2">
        <Link
          href="/member"
          className="flex h-10 items-center justify-center rounded-lg border border-slate-200 text-sm font-medium hover:bg-slate-50"
        >
          {t("common.memberView")}
        </Link>
        <Link
          href="/admin"
          className="flex h-10 items-center justify-center rounded-lg border border-slate-200 text-sm font-medium hover:bg-slate-50"
        >
          {t("common.adminView")}
        </Link>
      </div>
    </form>
  );
}
