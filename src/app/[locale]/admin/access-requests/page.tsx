import { AppShell } from "@/components/app-shell";
import { AccessRequestManagement } from "@/components/access-request-management";

export default function AccessRequestsPage() {
  return (
    <AppShell role="admin">
      <AccessRequestManagement />
    </AppShell>
  );
}
