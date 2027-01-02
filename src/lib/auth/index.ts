export { isOwnerEmail, normaliseEmail } from "@/lib/auth/allowlist";
export {
  createBrowserAuthClient,
  signInWithGoogle,
  signInWithLocalCredentials,
  signOutUser,
  type BrowserAuthClient,
} from "@/lib/auth/client";
export { evaluateRouteAccess, getServerSession, requireOwnerSession } from "@/lib/auth/session";
export type {
  AuthGuardResult,
  AuthSession,
  AuthUser,
  BrowserAuthClientConfig,
  LocalCredentials,
} from "@/lib/auth/types";
