"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  function switchLocale(nextLocale: "en" | "bn") {
    router.replace(pathname, { locale: nextLocale });
  }

  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
      <Button
        type="button"
        variant={locale === "en" ? "secondary" : "ghost"}
        size="sm"
        className="h-8 px-3"
        onClick={() => switchLocale("en")}
      >
        English
      </Button>
      <Button
        type="button"
        variant={locale === "bn" ? "secondary" : "ghost"}
        size="sm"
        className="h-8 px-3"
        onClick={() => switchLocale("bn")}
      >
        বাংলা
      </Button>
    </div>
  );
}
