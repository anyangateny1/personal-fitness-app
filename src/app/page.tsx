import { BarChart3, CalendarRange, Dumbbell, ListChecks } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col justify-center gap-8 sm:gap-10">
      <section className="space-y-4">
        <Badge variant="secondary">Repository Initialised</Badge>
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {env.NEXT_PUBLIC_APP_NAME}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Your private, personal strength training companion. The application foundation is ready
            for upcoming feature milestones.
          </p>
        </div>
      </section>

      <section aria-label="Planned feature modules" className="grid gap-4 sm:grid-cols-2">
        {plannedModules.map((module) => {
          const Icon = module.icon;
          return (
            <Card key={module.name} className="transition-colors hover:border-foreground/20">
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <Badge variant="outline">Planned</Badge>
                </div>
                <CardTitle className="text-base">{module.name}</CardTitle>
                <CardDescription>{module.description}</CardDescription>
              </CardHeader>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
