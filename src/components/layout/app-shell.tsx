"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarRange,
  Dumbbell,
  ListChecks,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { AuthConfigProvider } from "@/components/auth/auth-config-provider";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { PRIMARY_NAV_ITEMS, type PrimaryNavItem } from "@/components/layout/nav-items";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { BrowserAuthClientConfig } from "@/lib/auth/types";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";

const AUTH_ROUTES = ["/sign-in", "/access-denied"] as const;

const NAV_ICONS: Record<PrimaryNavItem["href"], LucideIcon> = {
  "/": Dumbbell,
  "/routines": CalendarRange,
  "/exercises": ListChecks,
  "/analytics": BarChart3,
};

function isNavItemActive(pathname: string, href: PrimaryNavItem["href"]): boolean {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

function isRouteMatch(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}

interface AppShellProps {
  children: React.ReactNode;
  authConfig?: BrowserAuthClientConfig;
}

export function AppShell({ children, authConfig }: AppShellProps) {
  const pathname = usePathname() ?? "/";
  const isAuthRoute = AUTH_ROUTES.some((route) => isRouteMatch(pathname, route));
  const isSettingsActive = isRouteMatch(pathname, "/settings");

  const resolvedAuthConfig: BrowserAuthClientConfig = authConfig ?? {
    backendUrl: "http://localhost:3001",
    publishableKey: "hpk_v1.local",
  };

  return (
    <AuthConfigProvider config={resolvedAuthConfig}>
      <div className="flex min-h-dvh flex-col bg-background text-foreground">
        <header className="sticky top-0 z-20 border-b border-border bg-background">
          <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-2 px-4 sm:px-6">
            <Link
              href="/"
              prefetch={false}
              className="flex min-h-11 shrink-0 items-center gap-2 rounded-md pr-1 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Dumbbell className="size-4 shrink-0" aria-hidden="true" />
              <span className="text-sm font-semibold tracking-tight">
                {env.NEXT_PUBLIC_APP_NAME}
              </span>
            </Link>

            {!isAuthRoute && (
              <nav
                aria-label="Primary navigation"
                className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:static md:inset-auto md:z-auto md:h-full md:border-t-0 md:bg-transparent md:pb-0"
              >
                <ul className="mx-auto grid max-w-4xl grid-cols-4 md:flex md:h-full md:items-stretch md:gap-1">
                  {PRIMARY_NAV_ITEMS.map((item) => {
                    const Icon = NAV_ICONS[item.href];
                    const isActive = isNavItemActive(pathname, item.href);

                    return (
                      <li key={item.href} className="min-w-0 md:flex">
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex min-h-14 flex-col items-center justify-center gap-1 border-t-2 px-2 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0 md:flex-row md:gap-1.5 md:border-t-0 md:border-b-2 md:px-3 md:py-0 md:text-sm",
                            isActive
                              ? "border-foreground text-foreground"
                              : "border-transparent text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <Icon className="size-4 shrink-0 md:size-3.5" aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            )}

            <div className="flex shrink-0 items-center gap-1.5">
              {!isAuthRoute && (
                <Link
                  href="/settings"
                  aria-current={isSettingsActive ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 min-w-11 touch-manipulation items-center justify-center gap-1.5 rounded-md border px-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSettingsActive
                      ? "border-foreground/30 bg-muted text-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <Settings className="size-4 shrink-0" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Settings</span>
                </Link>
              )}

              <ThemeToggle />

              {!isAuthRoute && <SignOutButton compactOnMobile />}
            </div>
          </div>
        </header>

        <main
          className={cn(
            "mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pt-6 sm:px-6 sm:pt-8",
            isAuthRoute ? "pb-12" : "pb-24 md:pb-12",
          )}
        >
          {children}
        </main>
      </div>
    </AuthConfigProvider>
  );
}
