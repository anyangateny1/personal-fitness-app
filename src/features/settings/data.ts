import type { UpdateUserPreferencesInput, UserPreferences } from "@/features/settings/schemas";
import type { TypedBackendClient } from "@/lib/data-client";
import { NotImplementedError } from "@/lib/errors";

/**
 * Fetches the authenticated user's preferences from `public.user_preference`, falling back to
 * `DEFAULT_USER_PREFERENCES` when no row has been saved yet.
 */
export async function getUserPreferences(
  client: TypedBackendClient,
  userId: string,
): Promise<UserPreferences> {
  void client;
  void userId;
  throw new NotImplementedError("getUserPreferences");
}

/**
 * Validates and persists the authenticated user's preferences via an RLS-scoped upsert.
 */
export async function saveUserPreferences(
  client: TypedBackendClient,
  userId: string,
  input: UpdateUserPreferencesInput,
): Promise<UserPreferences> {
  void client;
  void userId;
  void input;
  throw new NotImplementedError("saveUserPreferences");
}
