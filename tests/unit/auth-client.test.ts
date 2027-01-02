import { AuthError as SdkAuthError } from "@aws-amplifygen3/auth-js";
import { describe, expect, it, vi } from "vitest";
import {
  signInWithGoogle,
  signInWithLocalCredentials,
  signOutUser,
  type BrowserAuthClient,
} from "@/lib/auth";
import { AuthError } from "@/lib/errors";

interface MockBrowserAuthClient {
  client: BrowserAuthClient;
  signInSocial: ReturnType<typeof vi.fn<BrowserAuthClient["auth"]["signIn"]["social"]>>;
  signInEmail: ReturnType<typeof vi.fn<BrowserAuthClient["auth"]["signIn"]["email"]>>;
  signOut: ReturnType<typeof vi.fn<BrowserAuthClient["auth"]["signOut"]>>;
}

function createMockBrowserAuthClient(): MockBrowserAuthClient {
  const signInSocial = vi.fn<BrowserAuthClient["auth"]["signIn"]["social"]>();
  const signInEmail = vi.fn<BrowserAuthClient["auth"]["signIn"]["email"]>();
  const signOut = vi.fn<BrowserAuthClient["auth"]["signOut"]>();

  const client = {
    auth: {
      signIn: {
        social: signInSocial,
        email: signInEmail,
      },
      signOut,
    },
  } as unknown as BrowserAuthClient;

  return { client, signInSocial, signInEmail, signOut };
}

describe("signInWithGoogle", () => {
  it("calls auth.signIn.social with provider google and callbackURL and returns the authorisation URL", async () => {
    const { client, signInSocial } = createMockBrowserAuthClient();
    const googleUrl = "https://accounts.google.com/o/oauth2/v2/auth?client_id=test";

    signInSocial.mockResolvedValue({
      data: { provider: "google", url: googleUrl },
      error: null,
    });

    const redirectUrl = await signInWithGoogle(client, "http://localhost:3000/");

    expect(signInSocial).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "http://localhost:3000/",
    });
    expect(redirectUrl).toBe(googleUrl);
  });

  it("throws AuthError with code OAUTH_FAILED when auth.signIn.social returns an error", async () => {
    const { client, signInSocial } = createMockBrowserAuthClient();

    signInSocial.mockResolvedValue({
      data: { provider: "google", url: null },
      error: new SdkAuthError("Google OAuth provider unavailable", 502),
    });

    await expect(signInWithGoogle(client)).rejects.toBeInstanceOf(AuthError);
    await expect(signInWithGoogle(client)).rejects.toMatchObject({
      code: "OAUTH_FAILED",
    });
  });

  it("throws AuthError with code OAUTH_FAILED when auth.signIn.social returns a missing authorisation URL", async () => {
    const { client, signInSocial } = createMockBrowserAuthClient();

    signInSocial.mockResolvedValue({
      data: { provider: "google", url: null },
      error: null,
    });

    await expect(signInWithGoogle(client)).rejects.toMatchObject({
      name: "AuthError",
      code: "OAUTH_FAILED",
    });
  });

  it("throws AuthError with code OAUTH_FAILED when auth.signIn.social rejects unexpectedly", async () => {
    const { client, signInSocial } = createMockBrowserAuthClient();
    signInSocial.mockRejectedValue(new Error("Network error"));

    await expect(signInWithGoogle(client)).rejects.toMatchObject({
      name: "AuthError",
      code: "OAUTH_FAILED",
    });
  });
});

describe("signInWithLocalCredentials", () => {
  it("calls auth.signIn.email with the supplied credentials and resolves on success", async () => {
    const { client, signInEmail } = createMockBrowserAuthClient();

    signInEmail.mockResolvedValue({
      data: { session: null, user: null },
      error: null,
    });

    await expect(
      signInWithLocalCredentials(client, {
        email: "e2e-owner@gym-tracker.local",
        password: "GymTrackerTest!123",
      }),
    ).resolves.toBeUndefined();

    expect(signInEmail).toHaveBeenCalledWith({
      email: "e2e-owner@gym-tracker.local",
      password: "GymTrackerTest!123",
    });
  });

  it("throws AuthError with code INVALID_CREDENTIALS when auth.signIn.email returns an error", async () => {
    const { client, signInEmail } = createMockBrowserAuthClient();

    signInEmail.mockResolvedValue({
      data: { session: null, user: null },
      error: new SdkAuthError("Invalid email or password", 401),
    });

    await expect(
      signInWithLocalCredentials(client, {
        email: "e2e-owner@gym-tracker.local",
        password: "wrong-password",
      }),
    ).rejects.toMatchObject({
      name: "AuthError",
      code: "INVALID_CREDENTIALS",
    });
  });

  it("throws AuthError with code INVALID_CREDENTIALS when auth.signIn.email rejects unexpectedly", async () => {
    const { client, signInEmail } = createMockBrowserAuthClient();
    signInEmail.mockRejectedValue(new Error("Connection refused"));

    await expect(
      signInWithLocalCredentials(client, {
        email: "e2e-owner@gym-tracker.local",
        password: "GymTrackerTest!123",
      }),
    ).rejects.toMatchObject({
      name: "AuthError",
      code: "INVALID_CREDENTIALS",
    });
  });
});

describe("signOutUser", () => {
  it("calls auth.signOut and resolves when sign-out succeeds", async () => {
    const { client, signOut } = createMockBrowserAuthClient();
    signOut.mockResolvedValue({ error: null });

    await expect(signOutUser(client)).resolves.toBeUndefined();
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it("throws AuthError when auth.signOut returns an error", async () => {
    const { client, signOut } = createMockBrowserAuthClient();
    signOut.mockResolvedValue({
      error: new SdkAuthError("Failed to revoke session", 500),
    });

    await expect(signOutUser(client)).rejects.toBeInstanceOf(AuthError);
  });

  it("throws AuthError when auth.signOut rejects unexpectedly", async () => {
    const { client, signOut } = createMockBrowserAuthClient();
    signOut.mockRejectedValue(new Error("Offline"));

    await expect(signOutUser(client)).rejects.toBeInstanceOf(AuthError);
  });
});
