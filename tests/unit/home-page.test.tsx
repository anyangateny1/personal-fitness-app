import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";

describe("HomePage", () => {
  it("renders the Gym Tracker heading and planned feature cards", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { name: "Gym Tracker", level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/personal strength training companion/i)).toBeInTheDocument();

    for (const featureName of ["Workouts", "Exercises", "Programs", "Analytics"]) {
      expect(screen.getByText(featureName)).toBeInTheDocument();
    }
  });
});
