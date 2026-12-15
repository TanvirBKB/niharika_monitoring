import { AppShell } from "@/components/app-shell";
import { AccountingManagement } from "@/components/accounting-management";

export default function AccountingPage() {
  return (
    <AppShell role="admin">
      <AccountingManagement />
    </AppShell>
  );
}
