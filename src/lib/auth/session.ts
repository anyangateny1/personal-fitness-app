import type { CookieSource } from "@aws-amplifygen3/auth-js/server";
import type { AuthGuardResult, AuthSession } from "@/lib/auth/types";
import { NotImplementedError } from "@/lib/errors";

/**
 * Evaluates route access for an optional session against the single-user owner email allowlist.
 */
export function evaluateRouteAccess(
  session: AuthSession | null,
  allowedEmail: string | null | undefined,
): AuthGuardResult {
  void session;
  void allowedEmail;
  throw new NotImplementedError("evaluateRouteAccess");
}

/**
 * Reads and verifies the current authenticated session on the server from incoming request cookies.
 */
export async function getServerSession(cookieSource?: CookieSource): Promise<AuthSession | null> {
  void cookieSource;
  throw new NotImplementedError("getServerSession");
}

/**
 * Enforces single-user owner authorisation on a protected server route.
 * Redirects unauthenticated visitors to `/sign-in` and non-owner users to `/access-denied`.
 */
export async function requireOwnerSession(cookieSource?: CookieSource): Promise<AuthSession> {
  void cookieSource;
  throw new NotImplementedError("requireOwnerSession");
}
