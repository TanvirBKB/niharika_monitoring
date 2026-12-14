import { AppShell } from "@/components/app-shell";
import { ModulePlaceholder } from "@/components/module-placeholder";

export default function AdminExpensesPage() {
  return (
    <AppShell role="admin">
      <ModulePlaceholder title="Expense Entry" />
    </AppShell>
  );
}
