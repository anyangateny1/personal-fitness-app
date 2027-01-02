import { requireOwnerSession } from "@/lib/auth/session";

export default async function ExercisesPage() {
  await requireOwnerSession();

  return (
    <div className="space-y-6">
      <div className="space-y-1 border-b border-border pb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Exercises</h1>
        <p className="text-sm text-muted-foreground">No exercises added yet.</p>
      </div>
    </div>
  );
}
