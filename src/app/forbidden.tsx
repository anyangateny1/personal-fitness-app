import { SignOutButton } from "@/components/auth/sign-out-button";

export default function ForbiddenPage() {
  return (
    <div className="mx-auto w-full max-w-sm pt-6 sm:pt-14">
      <div className="space-y-5">
        <div className="space-y-1.5">
          <p className="font-mono text-xs text-muted-foreground">403</p>
          <h1 className="text-xl font-semibold tracking-tight">Access denied</h1>
          <p className="text-sm text-muted-foreground">
            This application is restricted to the authorised owner account.
          </p>
        </div>

        <SignOutButton variant="default" className="w-full" />
      </div>
    </div>
  );
}
