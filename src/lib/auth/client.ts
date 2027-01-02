import { createClient, type BackendClient } from "@aws-amplifygen3/backend-client-js";
import type { BrowserAuthClientConfig, LocalCredentials } from "@/lib/auth/types";
import { AuthError } from "@/lib/errors";
import type { Database } from "@/types/db.types";

export type BrowserAuthClient = Pick<BackendClient<Database>, "auth">;

/**
 * Creates a browser-safe Amplify Gen 3 client configured to persist sessions in cookies for SSR.
 */
export function createBrowserAuthClient(config: BrowserAuthClientConfig): BrowserAuthClient {
  return createClient<Database>(config.backendUrl, config.publishableKey, {
    auth: {
      sessionStore: "cookie",
    },
  });
}

/**
 * Starts the Google OAuth sign-in flow and returns the authorisation redirect URL.
 */
export async function signInWithGoogle(
  client: BrowserAuthClient,
  callbackUrl?: string,
): Promise<string> {
  try {
    const params =
      callbackUrl !== undefined
        ? { provider: "google", callbackURL: callbackUrl }
        : { provider: "google" };

    const { data, error } = await client.auth.signIn.social(params);

    if (error) {
      throw new AuthError(
        "OAUTH_FAILED",
        error.message || "Unable to start Google sign-in.",
        error.status ?? 502,
      );
    }

    const authorisationUrl = data?.url?.trim();
    if (!authorisationUrl) {
      throw new AuthError(
        "OAUTH_FAILED",
        "Google sign-in did not return an authorisation URL.",
        502,
      );
    }

    return authorisationUrl;
  } catch (caught) {
    if (caught instanceof AuthError) {
      throw caught;
    }

    const message =
      caught instanceof Error && caught.message.length > 0
        ? caught.message
        : "Unable to start Google sign-in.";
    throw new AuthError("OAUTH_FAILED", message, 502);
  }
}

/**
 * Signs in using the local-only test user credentials against the local Better Auth stack.
 */
export async function signInWithLocalCredentials(
  client: BrowserAuthClient,
  credentials: LocalCredentials,
): Promise<void> {
  try {
    const { error } = await client.auth.signIn.email({
      email: credentials.email,
      password: credentials.password,
    });

    if (error) {
      throw new AuthError(
        "INVALID_CREDENTIALS",
        error.message || "Invalid email or password.",
        error.status ?? 401,
      );
    }
  } catch (caught) {
    if (caught instanceof AuthError) {
      throw caught;
    }

    const message =
      caught instanceof Error && caught.message.length > 0
        ? caught.message
        : "Invalid email or password.";
    throw new AuthError("INVALID_CREDENTIALS", message, 401);
  }
}

/**
 * Signs out the active user and clears the session cookie.
 */
export async function signOutUser(client: BrowserAuthClient): Promise<void> {
  try {
    const { error } = await client.auth.signOut();

    if (error) {
      throw new AuthError("UNKNOWN", error.message || "Unable to sign out.", error.status ?? 500);
    }
  } catch (caught) {
    if (caught instanceof AuthError) {
      throw caught;
    }

    const message =
      caught instanceof Error && caught.message.length > 0 ? caught.message : "Unable to sign out.";
    throw new AuthError("UNKNOWN", message, 500);
  }
}
