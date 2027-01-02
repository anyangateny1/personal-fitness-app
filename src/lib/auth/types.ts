export interface AuthUser {
  id: string;
  email: string;
  name?: string | null | undefined;
}

export interface AuthSession {
  accessToken: string;
  user: AuthUser;
}

export type AuthGuardResult =
  | { status: "authenticated"; session: AuthSession }
  | { status: "unauthenticated" }
  | { status: "forbidden"; user: AuthUser };

export interface BrowserAuthClientConfig {
  backendUrl: string;
  publishableKey: string;
}

export interface LocalCredentials {
  email: string;
  password: string;
}
