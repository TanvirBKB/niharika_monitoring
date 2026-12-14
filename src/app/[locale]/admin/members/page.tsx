import { AppShell } from "@/components/app-shell";
import { MemberManagement } from "@/components/member-management";

export default function AdminMembersPage() {
  return (
    <AppShell role="admin">
      <MemberManagement />
    </AppShell>
  );
}
