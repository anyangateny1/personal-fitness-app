import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/layout/app-shell";
import { PRIMARY_NAV_ITEMS } from "@/components/layout/nav-items";

let mockPathname = "/";
const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    refresh: mockRefresh,
  }),
}));

describe("PRIMARY_NAV_ITEMS", () => {
  it("defines Today, Routines, Exercises, and Analytics navigation routes in order", () => {
    expect(PRIMARY_NAV_ITEMS).toEqual([
      { label: "Today", href: "/" },
      { label: "Routines", href: "/routines" },
      { label: "Exercises", href: "/exercises" },
      { label: "Analytics", href: "/analytics" },
    ]);
  });
});

describe("AppShell navigation contract", () => {
  beforeEach(() => {
    mockPathname = "/";
    mockPush.mockReset();
    mockReplace.mockReset();
    mockRefresh.mockReset();
  });

  it("renders Today, Routines, Exercises, Analytics, Settings link, ThemeToggle, and Sign out button on protected routes", () => {
    mockPathname = "/";
    render(
      <AppShell>
        <h1>Today Dashboard</h1>
      </AppShell>,
    );

    expect(screen.getByRole("heading", { name: "Today Dashboard", level: 1 })).toBeInTheDocument();

    const primaryNavs = screen.getAllByRole("navigation", { name: "Primary navigation" });
    expect(primaryNavs.length).toBeGreaterThanOrEqual(1);

    for (const nav of primaryNavs) {
      for (const item of PRIMARY_NAV_ITEMS) {
        const link = within(nav).getByRole("link", { name: item.label });
        expect(link).toHaveAttribute("href", item.href);
      }
    }

    const settingsLinks = screen.getAllByRole("link", { name: /settings/i });
    expect(settingsLinks.length).toBeGreaterThanOrEqual(1);
    for (const settingsLink of settingsLinks) {
      expect(settingsLink).toHaveAttribute("href", "/settings");
    }

    expect(
      screen.getByRole("button", { name: /switch to (dark|light) theme/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign out/i })).toBeInTheDocument();
  });

  it("marks only the active primary navigation link with aria-current='page' for Today, Routines, Exercises, and Analytics", () => {
    for (const activeItem of PRIMARY_NAV_ITEMS) {
      mockPathname = activeItem.href;
      const { unmount } = render(
        <AppShell>
          <h1>{activeItem.label}</h1>
        </AppShell>,
      );

      const primaryNavs = screen.getAllByRole("navigation", { name: "Primary navigation" });
      expect(primaryNavs.length).toBeGreaterThanOrEqual(1);

      for (const nav of primaryNavs) {
        for (const item of PRIMARY_NAV_ITEMS) {
          const link = within(nav).getByRole("link", { name: item.label });
          if (item.href === activeItem.href) {
            expect(link).toHaveAttribute("aria-current", "page");
          } else {
            expect(link).not.toHaveAttribute("aria-current", "page");
          }
        }
      }

      unmount();
    }
  });

  it("marks the Settings link with aria-current='page' and leaves primary tabs unmarked when on /settings", () => {
    mockPathname = "/settings";
    render(
      <AppShell>
        <h1>Settings</h1>
      </AppShell>,
    );

    const primaryNavs = screen.getAllByRole("navigation", { name: "Primary navigation" });
    expect(primaryNavs.length).toBeGreaterThanOrEqual(1);

    for (const nav of primaryNavs) {
      for (const item of PRIMARY_NAV_ITEMS) {
        const link = within(nav).getByRole("link", { name: item.label });
        expect(link).not.toHaveAttribute("aria-current", "page");
      }
    }

    const settingsLinks = screen.getAllByRole("link", { name: /settings/i });
    expect(settingsLinks.length).toBeGreaterThanOrEqual(1);
    for (const settingsLink of settingsLinks) {
      expect(settingsLink).toHaveAttribute("href", "/settings");
      expect(settingsLink).toHaveAttribute("aria-current", "page");
    }
  });

  it("hides primary navigation and Sign out button on /sign-in while retaining ThemeToggle and page content", () => {
    mockPathname = "/sign-in";
    render(
      <AppShell>
        <h1>Sign in to Gym Tracker</h1>
      </AppShell>,
    );

    expect(
      screen.getByRole("heading", { name: "Sign in to Gym Tracker", level: 1 }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Primary navigation" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /sign out/i })).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /switch to (dark|light) theme/i }),
    ).toBeInTheDocument();
  });

  it("hides primary navigation and Sign out button on /access-denied while retaining ThemeToggle and page content", () => {
    mockPathname = "/access-denied";
    render(
      <AppShell>
        <h1>Access denied</h1>
      </AppShell>,
    );

    expect(screen.getByRole("heading", { name: "Access denied", level: 1 })).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Primary navigation" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /sign out/i })).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /switch to (dark|light) theme/i }),
    ).toBeInTheDocument();
  });
});
