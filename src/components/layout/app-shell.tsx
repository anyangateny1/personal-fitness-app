import * as React from "react";
import { Dumbbell } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { env } from "@/lib/env";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Dumbbell className="size-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight">{env.NEXT_PUBLIC_APP_NAME}</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
        {children}
      </main>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-4 text-xs text-muted-foreground sm:px-6">
          <span>{env.NEXT_PUBLIC_APP_NAME}</span>
          <span>Foundation Ready</span>
        </div>
      </footer>
    </div>
  );
}
