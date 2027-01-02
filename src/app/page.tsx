import { BarChart3, CalendarRange, Dumbbell, ListChecks } from "lucide-react";
import { requireOwnerSession } from "@/lib/auth/session";
import { env } from "@/lib/env";

const plannedModules = [
  {
    name: "Workouts",
    description: "Fast, mobile-friendly session and set logging.",
    icon: Dumbbell,
  },
  {
    name: "Exercises",
    description: "Custom exercise library with muscle-group mapping.",
    icon: ListChecks,
  },
  {
    name: "Programs",
    description: "Structured templates such as GZCLP and StrongLifts 5x5.",
    icon: CalendarRange,
  },
  {
    name: "Analytics",
    description: "Personal records, estimated 1RM, and training volume.",
    icon: BarChart3,
  },
] as const;

export default async function HomePage() {
  await requireOwnerSession();

  return (
    <div className="space-y-8">
      <section className="space-y-1 border-b border-border pb-4">
        <h1 className="text-2xl font-semibold tracking-tight">{env.NEXT_PUBLIC_APP_NAME}</h1>
        <p className="text-sm text-muted-foreground">Private personal strength log.</p>
      </section>

      <section
        aria-label="Planned feature modules"
        className="divide-y divide-border border-y border-border"
      >
        {plannedModules.map((module) => {
          const Icon = module.icon;
          return (
            <div
              key={module.name}
              className="flex items-start justify-between gap-4 py-3.5 sm:items-center"
            >
              <div className="flex min-w-0 items-start gap-3 sm:items-center">
                <Icon
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground sm:mt-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{module.name}</p>
                  <p className="text-sm text-muted-foreground">{module.description}</p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-xs text-muted-foreground">Planned</span>
            </div>
          );
        })}
      </section>
    </div>
  );
}
