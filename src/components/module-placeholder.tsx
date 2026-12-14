"use client";

import { useLocale } from "next-intl";
import { Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function ModulePlaceholder({ title }: { title: string }) {
  const locale = useLocale();
  const bn = locale === "bn";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">{title}</h1>
      </div>
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="flex min-h-64 flex-col items-center justify-center text-center">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-slate-100 text-slate-700">
            <Construction className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-semibold text-slate-950">
            {bn ? "এই বিভাগটি তৈরি হচ্ছে" : "This section is in development"}
          </h2>
          <p className="mt-2 max-w-md text-sm text-slate-500">
            {bn
              ? "আপনার ডেটা সুরক্ষার জন্য এই কার্যকারিতা ধাপে ধাপে যোগ করা হবে।"
              : "This feature is being implemented securely and will be available in a later phase."}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
