import { describe, expect, it } from "vitest";
import {
  isLocalTestAuthEnabled,
  isLoopbackUrl,
  parsePublicEnv,
  parseServerEnv,
  type ServerEnv,
} from "@/lib/env";

describe("parsePublicEnv", () => {
  it("applies safe defaults when optional variables are omitted", () => {
    const parsed = parsePublicEnv({});

    expect(parsed).toEqual({
      NEXT_PUBLIC_APP_NAME: "Gym Tracker",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      NEXT_PUBLIC_AWS_REGION: "ap-southeast-2",
    });
  });

  it("accepts valid overrides", () => {
    const parsed = parsePublicEnv({
      NEXT_PUBLIC_APP_NAME: "Gym Tracker Staging",
      NEXT_PUBLIC_APP_URL: "https://preview.gymtracker.example.com",
      NEXT_PUBLIC_AWS_REGION: "ap-southeast-2",
    });

    expect(parsed.NEXT_PUBLIC_APP_NAME).toBe("Gym Tracker Staging");
    expect(parsed.NEXT_PUBLIC_APP_URL).toBe("https://preview.gymtracker.example.com");
    expect(parsed.NEXT_PUBLIC_AWS_REGION).toBe("ap-southeast-2");
  });

  it("throws a descriptive error for an invalid URL", () => {
    expect(() =>
      parsePublicEnv({
        NEXT_PUBLIC_APP_URL: "not-a-url",
      }),
    ).toThrow(/Invalid environment variables.*NEXT_PUBLIC_APP_URL/);
  });

  it("throws a descriptive error when app name is blank", () => {
    expect(() =>
      parsePublicEnv({
        NEXT_PUBLIC_APP_NAME: "   ",
      }),
    ).toThrow(/Invalid environment variables.*NEXT_PUBLIC_APP_NAME/);
  });
});

describe("parseServerEnv", () => {
  it("applies safe local defaults when server variables are omitted", () => {
    const parsed = parseServerEnv({});

    expect(parsed).toEqual({
      AMPLIFY_BACKEND_URL: "http://localhost:3001",
      AMPLIFY_BACKEND_PUBLISHABLE_KEY: "hpk_v1.local",
      AUTH_ALLOWED_EMAIL: undefined,
      ENABLE_LOCAL_TEST_AUTH: false,
    });
  });

  it("accepts valid server overrides and normalises AUTH_ALLOWED_EMAIL to trimmed lowercase", () => {
    const parsed = parseServerEnv({
      AMPLIFY_BACKEND_URL: "https://backend.gymtracker.example.com",
      AMPLIFY_BACKEND_PUBLISHABLE_KEY: "hpk_v1.live_key",
      AUTH_ALLOWED_EMAIL: "  Owner@GymTracker.Example.COM  ",
      ENABLE_LOCAL_TEST_AUTH: "true",
    });

    expect(parsed).toEqual({
      AMPLIFY_BACKEND_URL: "https://backend.gymtracker.example.com",
      AMPLIFY_BACKEND_PUBLISHABLE_KEY: "hpk_v1.live_key",
      AUTH_ALLOWED_EMAIL: "owner@gymtracker.example.com",
      ENABLE_LOCAL_TEST_AUTH: true,
    });
  });

  it("treats blank or whitespace-only AUTH_ALLOWED_EMAIL values as undefined", () => {
    expect(parseServerEnv({ AUTH_ALLOWED_EMAIL: "" }).AUTH_ALLOWED_EMAIL).toBeUndefined();
    expect(parseServerEnv({ AUTH_ALLOWED_EMAIL: "   " }).AUTH_ALLOWED_EMAIL).toBeUndefined();
  });

  it("enables ENABLE_LOCAL_TEST_AUTH strictly for the exact lowercase string 'true'", () => {
    expect(parseServerEnv({ ENABLE_LOCAL_TEST_AUTH: "true" }).ENABLE_LOCAL_TEST_AUTH).toBe(true);
    expect(parseServerEnv({ ENABLE_LOCAL_TEST_AUTH: "false" }).ENABLE_LOCAL_TEST_AUTH).toBe(false);
    expect(parseServerEnv({ ENABLE_LOCAL_TEST_AUTH: "TRUE" }).ENABLE_LOCAL_TEST_AUTH).toBe(false);
    expect(parseServerEnv({ ENABLE_LOCAL_TEST_AUTH: "1" }).ENABLE_LOCAL_TEST_AUTH).toBe(false);
    expect(parseServerEnv({ ENABLE_LOCAL_TEST_AUTH: "yes" }).ENABLE_LOCAL_TEST_AUTH).toBe(false);
    expect(parseServerEnv({ ENABLE_LOCAL_TEST_AUTH: "" }).ENABLE_LOCAL_TEST_AUTH).toBe(false);
  });

  it("throws an error prefixed with 'Invalid server environment variables:' when AMPLIFY_BACKEND_URL is not a valid URL", () => {
    expect(() =>
      parseServerEnv({
        AMPLIFY_BACKEND_URL: "not-a-valid-url",
      }),
    ).toThrow(/^Invalid server environment variables:.*AMPLIFY_BACKEND_URL/);
  });

  it("throws an error prefixed with 'Invalid server environment variables:' when AMPLIFY_BACKEND_PUBLISHABLE_KEY is blank", () => {
    expect(() =>
      parseServerEnv({
        AMPLIFY_BACKEND_PUBLISHABLE_KEY: "   ",
      }),
    ).toThrow(/^Invalid server environment variables:.*AMPLIFY_BACKEND_PUBLISHABLE_KEY/);
  });

  it("throws an error prefixed with 'Invalid server environment variables:' when AUTH_ALLOWED_EMAIL is malformed", () => {
    expect(() =>
      parseServerEnv({
        AUTH_ALLOWED_EMAIL: "not-an-email-address",
      }),
    ).toThrow(/^Invalid server environment variables:.*AUTH_ALLOWED_EMAIL/);
  });
});

describe("isLoopbackUrl", () => {
  it("returns true for http and https localhost, 127.0.0.1, IPv6 ::1, and *.localhost subdomains", () => {
    expect(isLoopbackUrl("http://localhost:3000")).toBe(true);
    expect(isLoopbackUrl("https://localhost:3001")).toBe(true);
    expect(isLoopbackUrl("http://127.0.0.1:3001")).toBe(true);
    expect(isLoopbackUrl("http://[::1]:3000")).toBe(true);
    expect(isLoopbackUrl("http://api.localhost:3001")).toBe(true);
  });

  it("returns false for remote hosts, spoofed localhost domains, non-HTTP schemes, and malformed URLs", () => {
    expect(isLoopbackUrl("https://gymtracker.amplifyapp.com")).toBe(false);
    expect(isLoopbackUrl("https://api.gymtracker.example.com")).toBe(false);
    expect(isLoopbackUrl("http://192.168.1.25:3000")).toBe(false);
    expect(isLoopbackUrl("http://localhost.evil.com")).toBe(false);
    expect(isLoopbackUrl("http://127.0.0.1.nip.io:3000")).toBe(false);
    expect(isLoopbackUrl("ftp://localhost:21")).toBe(false);
    expect(isLoopbackUrl("not-a-url")).toBe(false);
    expect(isLoopbackUrl("")).toBe(false);
  });
});

describe("isLocalTestAuthEnabled", () => {
  const baseLocalEnv: ServerEnv = {
    AMPLIFY_BACKEND_URL: "http://localhost:3001",
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: "hpk_v1.local",
    AUTH_ALLOWED_EMAIL: "e2e-owner@gym-tracker.local",
    ENABLE_LOCAL_TEST_AUTH: true,
  };

  it("returns true only when ENABLE_LOCAL_TEST_AUTH is true and backend and optional app URLs are loopback", () => {
    expect(isLocalTestAuthEnabled(baseLocalEnv)).toBe(true);
    expect(isLocalTestAuthEnabled(baseLocalEnv, "http://localhost:3000")).toBe(true);
    expect(isLocalTestAuthEnabled(baseLocalEnv, "http://127.0.0.1:3000")).toBe(true);
  });

  it("returns false when ENABLE_LOCAL_TEST_AUTH is false even on loopback URLs", () => {
    expect(
      isLocalTestAuthEnabled(
        { ...baseLocalEnv, ENABLE_LOCAL_TEST_AUTH: false },
        "http://localhost:3000",
      ),
    ).toBe(false);
  });

  it("returns false when AMPLIFY_BACKEND_URL is non-loopback even if ENABLE_LOCAL_TEST_AUTH is true", () => {
    expect(
      isLocalTestAuthEnabled(
        { ...baseLocalEnv, AMPLIFY_BACKEND_URL: "https://backend.ap-southeast-2.amplifyapp.com" },
        "http://localhost:3000",
      ),
    ).toBe(false);
  });

  it("returns false when appUrl is non-loopback even if ENABLE_LOCAL_TEST_AUTH is true and backend is loopback", () => {
    expect(isLocalTestAuthEnabled(baseLocalEnv, "https://gym-tracker.example.com")).toBe(false);
  });
});
