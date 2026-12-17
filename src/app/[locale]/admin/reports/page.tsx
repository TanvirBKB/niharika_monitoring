import { AppShell } from "@/components/app-shell";
import { FinancialSummary } from "@/components/financial-summary";

export default function AdminReportsPage() {
  return (
    <AppShell role="admin">
      <FinancialSummary />
    </AppShell>
  );
}
