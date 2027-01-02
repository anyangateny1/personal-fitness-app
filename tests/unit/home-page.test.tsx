import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";

vi.mock("@/lib/auth/session", () => ({
  requireOwnerSession: vi.fn().mockResolvedValue({
    accessToken: "test-access-token",
    user: {
      id: "owner-1",
      email: "e2e-owner@gym-tracker.local",
      name: "E2E Owner",
    },
  }),
}));

describe("HomePage", () => {
  it("renders the Gym Tracker heading and planned feature modules", async () => {
    render(await HomePage());

    expect(screen.getByRole("heading", { name: "Gym Tracker", level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/personal strength log/i)).toBeInTheDocument();

    for (const featureName of ["Workouts", "Exercises", "Programs", "Analytics"]) {
      expect(screen.getByText(featureName)).toBeInTheDocument();
    }
  });
});
