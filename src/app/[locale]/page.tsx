import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  const t = useTranslations();

  return (
    <main className="min-h-screen bg-slate-950 lg:grid lg:grid-cols-[1.25fr_0.75fr]">
      <section className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.22),_transparent_38%),linear-gradient(145deg,_#0f172a,_#020617)]" />
        <div className="relative z-10 flex items-center gap-3 text-white">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-lg font-bold">JV</div>
          <div>
            <p className="font-semibold">{t("app.name")}</p>
            <p className="text-sm text-slate-300">{t("app.project")}</p>
          </div>
        </div>
        <div className="relative z-10 max-w-xl text-white">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-blue-300">{t("login.eyebrow")}</p>
          <h1 className="text-5xl font-semibold leading-tight">{t("login.title")}</h1>
          <p className="mt-5 max-w-md text-lg leading-8 text-slate-300">{t("login.subtitle")}</p>
        </div>
        <p className="relative z-10 text-sm text-slate-400">Joint Venture Housing Project</p>
      </section>

      <section className="flex min-h-screen items-center justify-center bg-white px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:justify-end">
            <div className="lg:hidden">
              <p className="font-semibold text-slate-950">{t("app.name")}</p>
              <p className="text-sm text-slate-500">{t("app.project")}</p>
            </div>
            <LanguageSwitcher />
          </div>
          <div className="mb-7">
            <p className="mb-2 text-sm font-medium text-blue-700 lg:hidden">{t("login.eyebrow")}</p>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-950">{t("login.title")}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{t("login.subtitle")}</p>
          </div>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
