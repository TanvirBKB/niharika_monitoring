import { AppShell } from "@/components/app-shell";
import { ModulePlaceholder } from "@/components/module-placeholder";

const titles: Record<string, [string, string]> = {
  purposes: ["Contribution Purposes", "চাঁদার উদ্দেশ্য"],
  transactions: ["Financial Transactions", "আর্থিক লেনদেন"],
  approvals: ["Pending Approvals", "অপেক্ষমাণ অনুমোদন"],
  milestones: ["Milestone Management", "মাইলফলক ব্যবস্থাপনা"],
  reports: ["Financial Reports", "আর্থিক প্রতিবেদন"],
  announcements: ["Announcements", "ঘোষণা"],
};

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ locale: string; section: string }>;
}) {
  const { locale, section } = await params;
  const title = titles[section]?.[locale === "bn" ? 1 : 0] ?? (locale === "bn" ? "অ্যাডমিন বিভাগ" : "Administrator Section");

  return (
    <AppShell role="admin">
      <ModulePlaceholder title={title} />
    </AppShell>
  );
}
