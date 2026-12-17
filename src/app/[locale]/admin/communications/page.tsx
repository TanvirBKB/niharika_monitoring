import { AppShell } from "@/components/app-shell";
import { CommunicationsManagement } from "@/components/communications-management";

export default function CommunicationsPage() {
  return (
    <AppShell role="admin">
      <CommunicationsManagement />
    </AppShell>
  );
}
