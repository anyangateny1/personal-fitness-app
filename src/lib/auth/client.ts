import type { BackendClient } from "@aws-amplifygen3/backend-client-js";
import type { BrowserAuthClientConfig, LocalCredentials } from "@/lib/auth/types";
import { NotImplementedError } from "@/lib/errors";
import type { Database } from "@/types/db.types";

export type BrowserAuthClient = Pick<BackendClient<Database>, "auth">;

/**
 * Creates a browser-safe Amplify Gen 3 client configured to persist sessions in cookies for SSR.
 */
export function createBrowserAuthClient(config: BrowserAuthClientConfig): BrowserAuthClient {
  void config;
  throw new NotImplementedError("createBrowserAuthClient");
}

/**
 * Starts the Google OAuth sign-in flow and returns the authorisation redirect URL.
 */
export async function signInWithGoogle(
  client: BrowserAuthClient,
  callbackUrl?: string,
): Promise<string> {
  void client;
  void callbackUrl;
  throw new NotImplementedError("signInWithGoogle");
}

/**
 * Signs in using the local-only test user credentials against the local Better Auth stack.
 */
export async function signInWithLocalCredentials(
  client: BrowserAuthClient,
  credentials: LocalCredentials,
): Promise<void> {
  void client;
  void credentials;
  throw new NotImplementedError("signInWithLocalCredentials");
}

/**
 * Signs out the active user and clears the session cookie.
 */
export async function signOutUser(client: BrowserAuthClient): Promise<void> {
  void client;
  throw new NotImplementedError("signOutUser");
}
