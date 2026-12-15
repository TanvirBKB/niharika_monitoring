import { AppShell } from "@/components/app-shell";
import { ModulePlaceholder } from "@/components/module-placeholder";
import { MemberMilestones } from "@/components/member-milestones";

const titles: Record<string, [string, string]> = {
  contributions: ["My Contributions", "আমার চাঁদা"],
  "deposit-history": ["Deposit History", "জমার ইতিহাস"],
  financials: ["Financial Summary", "আর্থিক সারসংক্ষেপ"],
  milestones: ["Project Milestones", "প্রকল্প মাইলফলক"],
  announcements: ["Announcements", "ঘোষণা"],
};

export default async function MemberSectionPage({
  params,
}: {
  params: Promise<{ locale: string; section: string }>;
}) {
  const { locale, section } = await params;
  const title = titles[section]?.[locale === "bn" ? 1 : 0] ?? (locale === "bn" ? "সদস্য বিভাগ" : "Member Section");

  if (section === "milestones") {
    return (
      <AppShell role="member">
        <MemberMilestones />
      </AppShell>
    );
  }

  return (
    <AppShell role="member">
      <ModulePlaceholder title={title} />
    </AppShell>
  );
}
