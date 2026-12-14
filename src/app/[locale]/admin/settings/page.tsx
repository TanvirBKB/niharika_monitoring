import { AppShell } from "@/components/app-shell";
import { ProjectSettings } from "@/components/project-settings";

export default function AdminSettingsPage() {
  return (
    <AppShell role="admin">
      <ProjectSettings />
    </AppShell>
  );
}
