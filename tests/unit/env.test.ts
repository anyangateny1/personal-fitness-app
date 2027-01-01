import { describe, expect, it } from "vitest";
import { parsePublicEnv } from "@/lib/env";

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
