import {
  DEFAULT_USER_PREFERENCES,
  mapPreferencesToInsertRow,
  mapRowToUserPreferences,
  userPreferenceRowSchema,
  type UpdateUserPreferencesInput,
  type UserPreferences,
} from "@/features/settings/schemas";
import {
  executeValidatedNullableQuery,
  executeValidatedQuery,
  type TypedBackendClient,
} from "@/lib/data-client";

/**
 * Fetches the authenticated user's preferences from `public.user_preference`, falling back to
 * `DEFAULT_USER_PREFERENCES` when no row has been saved yet.
 */
export async function getUserPreferences(
  client: TypedBackendClient,
  userId: string,
): Promise<UserPreferences> {
  const row = await executeValidatedNullableQuery(
    client.from("user_preference").select("*").eq("user_id", userId).maybeSingle(),
    userPreferenceRowSchema,
    "getUserPreferences",
  );

  if (row === null) {
    return { ...DEFAULT_USER_PREFERENCES };
  }

  return mapRowToUserPreferences(row);
}

/**
 * Validates and persists the authenticated user's preferences via an RLS-scoped upsert.
 */
export async function saveUserPreferences(
  client: TypedBackendClient,
  userId: string,
  input: UpdateUserPreferencesInput,
): Promise<UserPreferences> {
  const upsertRow = mapPreferencesToInsertRow(userId, input);

  const persistedRow = await executeValidatedQuery(
    client
      .from("user_preference")
      .upsert(upsertRow, { onConflict: "user_id" })
      .select("*")
      .single(),
    userPreferenceRowSchema,
    "saveUserPreferences",
  );

  return mapRowToUserPreferences(persistedRow);
}
