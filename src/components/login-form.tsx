"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function LoginForm() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [authError, setAuthError] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const schema = z.object({
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
  });
  type LoginValues = z.infer<typeof schema>;
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedEmail = localStorage.getItem("housing-login-email");
      if (savedEmail) {
        form.setValue("email", savedEmail);
        setRememberMe(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [form]);

  async function onSubmit(values: LoginValues) {
    setAuthError("");
    setResetMessage("");
    const supabase = createSupabaseBrowserClient();
    if (rememberMe) {
      localStorage.setItem("housing-login-email", values.email);
    } else {
      localStorage.removeItem("housing-login-email");
    }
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
      .eq("user_id", data.user.id);

    const roles = memberships?.map((membership) => membership.role) ?? [];
    let role =
      (roles.includes("manager") && "manager") ||
      (roles.includes("treasurer") && "treasurer") ||
      (roles.includes("project_administrator") && "project_administrator") ||
      (roles.includes("member") && "member") ||
      null;

    const { data: projectMembership } = await supabase
      .from("project_members")
      .select("project_id")
      .eq("user_id", data.user.id)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();

    if (projectMembership?.project_id) {
      const [{ data: managerCheck }, { data: treasurerCheck }, { data: administratorCheck }] =
        await Promise.all([
          supabase.rpc("is_manager", { p_project_id: projectMembership.project_id }),
          supabase.rpc("is_treasurer", { p_project_id: projectMembership.project_id }),
          supabase.rpc("is_project_administrator", { p_project_id: projectMembership.project_id }),
        ]);

      if (managerCheck === true) role = "manager";
      else if (treasurerCheck === true) role = "treasurer";
      else if (administratorCheck === true) role = "project_administrator";
    }
    const isAdministrator = ["manager", "treasurer", "project_administrator"].includes(role ?? "");
    if (data.user.user_metadata?.must_change_password) {
      router.replace("/reset-password", { locale });
      return;
    }
    router.replace(isAdministrator ? "/admin" : "/member", { locale });
  }

  async function resetPassword() {
    setAuthError("");
    setResetMessage("");
    const email = form.getValues("email");
    if (!email) {
      setAuthError(locale === "bn" ? "পাসওয়ার্ড রিসেট করতে ইমেইল লিখুন।" : "Enter your email to reset your password.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/${locale}/auth/callback`,
    });

    if (error) {
      setAuthError(error.message);
      return;
    }

    setResetMessage(locale === "bn" ? "পাসওয়ার্ড রিসেট ইমেইল পাঠানো হয়েছে।" : "Password reset email sent.");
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
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className="h-11 pr-11"
            {...form.register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-950"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {form.formState.errors.password && (
          <p className="text-xs text-red-600">{form.formState.errors.password.message}</p>
        )}
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={rememberMe}
          onChange={(event) => setRememberMe(event.target.checked)}
        />
        {locale === "bn" ? "ইমেইল মনে রাখুন" : "Remember Me"}
      </label>
        {authError && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {authError}
          </p>
        )}
      {resetMessage && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {resetMessage}
        </p>
      )}
      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={resetPassword} className="text-slate-600 hover:text-slate-950">
          {t("common.forgotPassword")}
        </button>
      </div>
      <Button className="h-11 w-full bg-slate-900 hover:bg-slate-800" type="submit">
        {t("common.login")}
      </Button>
      <div className="text-center">
        <a href={`/${locale}/request-access`} className="text-sm font-medium text-blue-700 hover:text-blue-900">
          {locale === "bn" ? "অ্যাকাউন্টের অনুরোধ করুন" : "Request an account"}
        </a>
      </div>
    </form>
  );
}
