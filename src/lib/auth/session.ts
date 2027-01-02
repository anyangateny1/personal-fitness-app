import { createServerAuth, type CookieSource } from "@aws-amplifygen3/auth-js/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isOwnerEmail } from "@/lib/auth/allowlist";
import type { AuthGuardResult, AuthSession } from "@/lib/auth/types";
import { env, getServerEnv } from "@/lib/env";

/**
 * Evaluates route access for an optional session against the single-user owner email allowlist.
 */
export function evaluateRouteAccess(
  session: AuthSession | null,
  allowedEmail: string | null | undefined,
): AuthGuardResult {
  if (session === null) {
    return { status: "unauthenticated" };
  }

  if (isOwnerEmail(session.user.email, allowedEmail)) {
    return { status: "authenticated", session };
  }

  return { status: "forbidden", user: session.user };
}

/**
 * Reads and verifies the current authenticated session on the server from incoming request cookies.
 */
export async function getServerSession(cookieSource?: CookieSource): Promise<AuthSession | null> {
  const serverEnv = getServerEnv();
  const resolvedCookies = cookieSource ?? (await cookies());
  const appUrl = process.env["NEXT_PUBLIC_APP_URL"] ?? env.NEXT_PUBLIC_APP_URL;
  const backendBaseUrl = serverEnv.AMPLIFY_BACKEND_URL.replace(/\/+$/, "");

  const serverAuth = createServerAuth({
    baseUrl: `${backendBaseUrl}/auth`,
    publishableKey: serverEnv.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
    cookies: resolvedCookies,
    secureCookies: appUrl.startsWith("https://"),
  });

  const { data, error } = await serverAuth.getSession();

  if (error || !data.session) {
    return null;
  }

  const { access_token: accessToken, user } = data.session;

  if (!accessToken || !user.id || typeof user.email !== "string" || user.email.trim() === "") {
    return null;
  }

  return {
    accessToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name ?? null,
    },
  };
}

/**
 * Enforces single-user owner authorisation on a protected server route.
 * Redirects unauthenticated visitors to `/sign-in` and non-owner users to `/access-denied`.
 */
export async function requireOwnerSession(cookieSource?: CookieSource): Promise<AuthSession> {
  const serverEnv = getServerEnv();
  const session = await getServerSession(cookieSource);
  const decision = evaluateRouteAccess(session, serverEnv.AUTH_ALLOWED_EMAIL);

  if (decision.status === "unauthenticated") {
    redirect("/sign-in");
  }

  if (decision.status === "forbidden") {
    redirect("/access-denied");
  }

  return decision.session;
}
