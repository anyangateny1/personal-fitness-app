"use server";

import { revalidatePath } from "next/cache";
import { saveUserPreferences } from "@/features/settings/data";
import {
  updateUserPreferencesInputSchema,
  type UpdateUserPreferencesInput,
  type UserPreferences,
} from "@/features/settings/schemas";
import { requireOwnerSession } from "@/lib/auth/session";
import { createDataClient } from "@/lib/data-client";
import { getServerEnv } from "@/lib/env";
import { DataClientError } from "@/lib/errors";

export type SaveSettingsActionResult =
  { ok: true; preferences: UserPreferences } | { ok: false; error: string };

/**
 * Validates and persists the authenticated owner's training preferences via a server action.
 */
export async function saveSettingsAction(
  input: UpdateUserPreferencesInput,
): Promise<SaveSettingsActionResult> {
  const session = await requireOwnerSession();
  const parsed = updateUserPreferencesInputSchema.safeParse(input);

  if (!parsed.success) {
    const issueMessage = parsed.error.issues[0]?.message ?? "Please check the entered settings.";
    return { ok: false, error: issueMessage };
  }

  try {
    const serverEnv = getServerEnv();
    const client = createDataClient({
      backendUrl: serverEnv.AMPLIFY_BACKEND_URL,
      publishableKey: serverEnv.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
      accessToken: session.accessToken,
    });

    const savedPreferences = await saveUserPreferences(client, session.user.id, parsed.data);
    revalidatePath("/settings");
    return { ok: true, preferences: savedPreferences };
  } catch (caught) {
    if (caught instanceof DataClientError) {
      return { ok: false, error: caught.message };
    }

    return { ok: false, error: "Unable to save settings right now. Please try again." };
  }
}
