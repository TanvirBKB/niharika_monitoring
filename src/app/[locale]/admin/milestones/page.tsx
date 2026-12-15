import { AppShell } from "@/components/app-shell";
import { MilestoneManagement } from "@/components/milestone-management";

export default function AdminMilestonesPage() {
  return (
    <AppShell role="admin">
      <MilestoneManagement />
    </AppShell>
  );
}
