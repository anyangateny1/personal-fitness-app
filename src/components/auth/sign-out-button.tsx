"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuthConfig } from "@/components/auth/auth-config-provider";
import { Button } from "@/components/ui/button";
import { createBrowserAuthClient, signOutUser } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

interface SignOutButtonProps {
  variant?: "default" | "outline" | "ghost" | "secondary" | "destructive";
  className?: string;
  compactOnMobile?: boolean;
}

export function SignOutButton({
  variant = "outline",
  className,
  compactOnMobile = false,
}: SignOutButtonProps) {
  const router = useRouter();
  const authConfig = useAuthConfig();
  const [isPending, setIsPending] = React.useState(false);

  async function handleSignOut() {
    if (isPending) {
      return;
    }

    setIsPending(true);
    try {
      const client = createBrowserAuthClient(authConfig);
      await signOutUser(client);
    } catch {
      // Clear navigation state regardless so the user returns to sign-in.
    } finally {
      router.replace("/sign-in");
      router.refresh();
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      disabled={isPending}
      onClick={() => void handleSignOut()}
      className={cn("min-h-11 touch-manipulation gap-1.5 rounded-md px-3", className)}
    >
      <LogOut className="size-4" aria-hidden="true" />
      <span className={compactOnMobile ? "text-xs sm:text-sm" : undefined}>
        {isPending ? "Signing out..." : "Sign out"}
      </span>
    </Button>
  );
}
