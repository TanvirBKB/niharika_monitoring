import { AppShell } from "@/components/app-shell";
import { AccountingManagement } from "@/components/accounting-management";

export default function AdminExpensesPage() {
  return (
    <AppShell role="admin">
      <AccountingManagement />
    </AppShell>
  );
}
