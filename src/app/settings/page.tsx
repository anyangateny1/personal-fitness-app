import { getUserPreferences } from "@/features/settings/data";
import { SettingsForm } from "@/features/settings/settings-form";
import { requireOwnerSession } from "@/lib/auth/session";
import { createDataClient } from "@/lib/data-client";
import { getServerEnv } from "@/lib/env";

export default async function SettingsPage() {
  const session = await requireOwnerSession();
  const serverEnv = getServerEnv();
  const dataClient = createDataClient({
    backendUrl: serverEnv.AMPLIFY_BACKEND_URL,
    publishableKey: serverEnv.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
    accessToken: session.accessToken,
  });

  const preferences = await getUserPreferences(dataClient, session.user.id);

  return (
    <div className="w-full max-w-xl space-y-6">
      <div className="space-y-1 border-b border-border pb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Units, effort scale, and training defaults.</p>
      </div>

      <SettingsForm initialPreferences={preferences} />
    </div>
  );
}
