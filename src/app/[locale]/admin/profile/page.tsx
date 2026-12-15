import { AppShell } from "@/components/app-shell";
import { ProfileSettings } from "@/components/profile-settings";

export default function AdminProfilePage() {
  return (
    <AppShell role="admin">
      <ProfileSettings />
    </AppShell>
  );
}
