import { AppShell } from "@/components/app-shell";
import { MemberDashboard } from "@/components/member-dashboard";

export default function MemberPage() {
  return (
    <AppShell role="member">
      <MemberDashboard />
    </AppShell>
  );
}
