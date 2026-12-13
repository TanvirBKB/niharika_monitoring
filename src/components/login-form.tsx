"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const t = useTranslations();
  const schema = z.object({
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
  });
  type LoginValues = z.infer<typeof schema>;
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  function onSubmit(values: LoginValues) {
    void values;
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
