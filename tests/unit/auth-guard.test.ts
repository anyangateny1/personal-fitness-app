import { describe, expect, it } from "vitest";
import { evaluateRouteAccess, isOwnerEmail, normaliseEmail, type AuthSession } from "@/lib/auth";

describe("normaliseEmail", () => {
  it("trims surrounding whitespace and converts characters to lowercase", () => {
    expect(normaliseEmail("  Owner.User@Example.COM \t\n")).toBe("owner.user@example.com");
  });
});

describe("isOwnerEmail", () => {
  it("returns true when candidate and allowlisted emails match case-insensitively with whitespace trimmed", () => {
    expect(isOwnerEmail("  Owner@Gym-Tracker.Local ", "owner@gym-tracker.local")).toBe(true);
    expect(isOwnerEmail("owner@gym-tracker.local", "  OWNER@GYM-TRACKER.LOCAL  ")).toBe(true);
  });

  it("returns false when candidate email does not match the allowlisted owner email", () => {
    expect(isOwnerEmail("intruder@gym-tracker.local", "owner@gym-tracker.local")).toBe(false);
  });

  it("fails closed and returns false when allowedEmail is undefined, null, empty, or whitespace-only", () => {
    expect(isOwnerEmail("owner@gym-tracker.local", undefined)).toBe(false);
    expect(isOwnerEmail("owner@gym-tracker.local", null)).toBe(false);
    expect(isOwnerEmail("owner@gym-tracker.local", "")).toBe(false);
    expect(isOwnerEmail("owner@gym-tracker.local", "   ")).toBe(false);
  });

  it("fails closed and returns false when candidate email is undefined, null, empty, or whitespace-only", () => {
    expect(isOwnerEmail(undefined, "owner@gym-tracker.local")).toBe(false);
    expect(isOwnerEmail(null, "owner@gym-tracker.local")).toBe(false);
    expect(isOwnerEmail("", "owner@gym-tracker.local")).toBe(false);
    expect(isOwnerEmail("   ", "owner@gym-tracker.local")).toBe(false);
  });
});

describe("evaluateRouteAccess", () => {
  const ownerSession: AuthSession = {
    accessToken: "jwt-owner-token",
    user: {
      id: "user-owner-1",
      email: "Owner@Gym-Tracker.Local",
      name: "Gym Owner",
    },
  };

  const intruderSession: AuthSession = {
    accessToken: "jwt-intruder-token",
    user: {
      id: "user-intruder-2",
      email: "intruder@gym-tracker.local",
      name: "Unauthorised Visitor",
    },
  };

  it("returns unauthenticated status when session is null", () => {
    expect(evaluateRouteAccess(null, "owner@gym-tracker.local")).toEqual({
      status: "unauthenticated",
    });
  });

  it("returns authenticated status with the active session when the user matches the owner allowlist", () => {
    expect(evaluateRouteAccess(ownerSession, "  owner@gym-tracker.local  ")).toEqual({
      status: "authenticated",
      session: ownerSession,
    });
  });

  it("returns forbidden status with the user when an authenticated user is not the allowlisted owner", () => {
    expect(evaluateRouteAccess(intruderSession, "owner@gym-tracker.local")).toEqual({
      status: "forbidden",
      user: intruderSession.user,
    });
  });

  it("returns forbidden status when the owner allowlist is missing or blank", () => {
    expect(evaluateRouteAccess(ownerSession, undefined)).toEqual({
      status: "forbidden",
      user: ownerSession.user,
    });
    expect(evaluateRouteAccess(ownerSession, "   ")).toEqual({
      status: "forbidden",
      user: ownerSession.user,
    });
  });
});
