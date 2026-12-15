import { AppShell } from "@/components/app-shell";
import { ProfileSettings } from "@/components/profile-settings";

export default function MemberProfilePage() {
  return (
    <AppShell role="member">
      <ProfileSettings />
    </AppShell>
  );
}
