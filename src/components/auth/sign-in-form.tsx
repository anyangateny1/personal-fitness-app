"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  createBrowserAuthClient,
  signInWithGoogle,
  signInWithLocalCredentials,
} from "@/lib/auth/client";
import { AuthError } from "@/lib/errors";

interface SignInFormProps {
  backendUrl: string;
  publishableKey: string;
  defaultCallbackUrl: string;
  localAuthEnabled: boolean;
}

export function SignInForm({
  backendUrl,
  publishableKey,
  defaultCallbackUrl,
  localAuthEnabled,
}: SignInFormProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isGooglePending, setIsGooglePending] = React.useState(false);
  const [isLocalPending, setIsLocalPending] = React.useState(false);

  const isBusy = isGooglePending || isLocalPending;

  async function handleGoogleSignIn() {
    if (isBusy) {
      return;
    }

    setErrorMessage(null);
    setIsGooglePending(true);

    try {
      const client = createBrowserAuthClient({ backendUrl, publishableKey });
      const callbackUrl =
        typeof window !== "undefined" ? `${window.location.origin}/` : defaultCallbackUrl;
      const authorisationUrl = await signInWithGoogle(client, callbackUrl);
      window.location.assign(authorisationUrl);
    } catch (caught) {
      setIsGooglePending(false);
      setErrorMessage(
        caught instanceof AuthError
          ? caught.message
          : "Unable to start Google sign-in. Please try again.",
      );
    }
  }

  async function handleLocalSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isBusy) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const rawEmail = formData.get("email");
    const rawPassword = formData.get("password");
    const trimmedEmail = typeof rawEmail === "string" ? rawEmail.trim() : "";
    const password = typeof rawPassword === "string" ? rawPassword : "";

    if (!trimmedEmail || !password) {
      setErrorMessage("Enter both your email address and password.");
      return;
    }

    setErrorMessage(null);
    setIsLocalPending(true);

    try {
      const client = createBrowserAuthClient({ backendUrl, publishableKey });
      await signInWithLocalCredentials(client, {
        email: trimmedEmail,
        password,
      });
      router.replace("/");
      router.refresh();
    } catch (caught) {
      setIsLocalPending(false);
      setErrorMessage(
        caught instanceof AuthError
          ? caught.message
          : "Invalid email or password. Please try again.",
      );
    }
  }

  return (
    <div className="mx-auto w-full max-w-sm pt-6 sm:pt-14">
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight">Sign in to Gym Tracker</h1>
          <p className="text-sm text-muted-foreground">Authorised owner account required.</p>
        </div>

        {errorMessage !== null && (
          <div
            role="alert"
            className="border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-sm text-destructive"
          >
            {errorMessage}
          </div>
        )}

        <Button
          type="button"
          disabled={isBusy}
          onClick={() => void handleGoogleSignIn()}
          className="min-h-11 w-full touch-manipulation rounded-md text-sm font-medium"
        >
          {isGooglePending ? "Redirecting to Google..." : "Sign in with Google"}
        </Button>

        {localAuthEnabled && (
          <section
            aria-labelledby="local-test-sign-in-heading"
            className="space-y-4 border-t border-border pt-6"
          >
            <div className="space-y-1">
              <h2
                id="local-test-sign-in-heading"
                className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
              >
                Local Test Sign In
              </h2>
              <p className="text-xs text-muted-foreground">Loopback development only.</p>
            </div>

            <form
              onSubmit={(event) => void handleLocalSubmit(event)}
              noValidate
              className="space-y-3.5"
            >
              <div className="space-y-1.5">
                <label htmlFor="local-test-email" className="block text-sm font-medium">
                  Email
                </label>
                <input
                  id="local-test-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  defaultValue=""
                  disabled={isBusy}
                  className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="local-test-password" className="block text-sm font-medium">
                  Password
                </label>
                <input
                  id="local-test-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  defaultValue=""
                  disabled={isBusy}
                  className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50"
                />
              </div>

              <Button
                type="submit"
                variant="outline"
                disabled={isBusy}
                className="min-h-11 w-full touch-manipulation rounded-md text-sm font-medium"
              >
                {isLocalPending ? "Signing in..." : "Sign in with test account"}
              </Button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
