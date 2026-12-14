import { AppShell } from "@/components/app-shell";
import { DepositManagement } from "@/components/deposit-management";

export default function AdminDepositsPage() {
  return (
    <AppShell role="admin">
      <DepositManagement />
    </AppShell>
  );
}
