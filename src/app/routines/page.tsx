import { requireOwnerSession } from "@/lib/auth/session";

export default async function RoutinesPage() {
  await requireOwnerSession();

  return (
    <div className="space-y-6">
      <div className="space-y-1 border-b border-border pb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Routines</h1>
        <p className="text-sm text-muted-foreground">No routines configured yet.</p>
      </div>
    </div>
  );
}
