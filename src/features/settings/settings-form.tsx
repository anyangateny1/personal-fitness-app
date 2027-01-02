"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { saveSettingsAction } from "@/features/settings/actions";
import {
  BARBELL_PRESETS,
  updateUserPreferencesInputSchema,
  type DistanceUnit,
  type EffortScale,
  type UserPreferences,
  type WeightUnit,
} from "@/features/settings/schemas";
import { cn } from "@/lib/utils";

interface SettingsFormProps {
  initialPreferences: UserPreferences;
}

const WEIGHT_UNIT_OPTIONS: readonly { value: WeightUnit; label: string }[] = [
  { value: "kg", label: "Kilograms (kg)" },
  { value: "lb", label: "Pounds (lb)" },
] as const;

const DISTANCE_UNIT_OPTIONS: readonly { value: DistanceUnit; label: string }[] = [
  { value: "km", label: "Kilometres (km)" },
  { value: "mi", label: "Miles (mi)" },
] as const;

const EFFORT_SCALE_OPTIONS: readonly { value: EffortScale; label: string }[] = [
  { value: "rpe", label: "RPE" },
  { value: "rir", label: "RIR" },
] as const;

export function SettingsForm({ initialPreferences }: SettingsFormProps) {
  const [weightUnit, setWeightUnit] = React.useState<WeightUnit>(initialPreferences.weightUnit);
  const [distanceUnit, setDistanceUnit] = React.useState<DistanceUnit>(
    initialPreferences.distanceUnit,
  );
  const [effortScale, setEffortScale] = React.useState<EffortScale>(initialPreferences.effortScale);
  const [defaultRestSeconds, setDefaultRestSeconds] = React.useState<string>(
    String(initialPreferences.defaultRestSeconds),
  );
  const [barbellWeightKg, setBarbellWeightKg] = React.useState<string>(
    String(initialPreferences.barbellWeightKg),
  );
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    const parsedRestSeconds = Number(defaultRestSeconds.trim());
    const parsedBarbellWeight = Number(barbellWeightKg.trim());

    if (defaultRestSeconds.trim() === "" || !Number.isFinite(parsedRestSeconds)) {
      setErrorMessage("Default rest timer must be a whole number between 0 and 3600 seconds.");
      return;
    }

    if (barbellWeightKg.trim() === "" || !Number.isFinite(parsedBarbellWeight)) {
      setErrorMessage("Default barbell weight must be a number greater than 0 and up to 100 kg.");
      return;
    }

    const validation = updateUserPreferencesInputSchema.safeParse({
      weightUnit,
      distanceUnit,
      effortScale,
      defaultRestSeconds: parsedRestSeconds,
      barbellWeightKg: parsedBarbellWeight,
    });

    if (!validation.success) {
      setErrorMessage(
        validation.error.issues[0]?.message ?? "Please review the entered settings values.",
      );
      return;
    }

    startTransition(() => {
      void (async () => {
        try {
          const result = await saveSettingsAction(validation.data);

          if (!result.ok) {
            setErrorMessage(result.error);
            return;
          }

          setWeightUnit(result.preferences.weightUnit);
          setDistanceUnit(result.preferences.distanceUnit);
          setEffortScale(result.preferences.effortScale);
          setDefaultRestSeconds(String(result.preferences.defaultRestSeconds));
          setBarbellWeightKg(String(result.preferences.barbellWeightKg));
          setStatusMessage("Settings saved.");
        } catch {
          setErrorMessage("Unable to save settings right now. Please try again.");
        }
      })();
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {statusMessage !== null && (
        <div
          role="status"
          className="border-l-2 border-foreground bg-muted/60 px-3 py-2 text-sm font-medium text-foreground"
        >
          {statusMessage}
        </div>
      )}

      {errorMessage !== null && (
        <div
          role="alert"
          className="border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {errorMessage}
        </div>
      )}

      <div className="divide-y divide-border">
        <fieldset className="space-y-2 pb-5">
          <legend className="text-sm font-medium text-foreground">Weight unit</legend>
          <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
            {WEIGHT_UNIT_OPTIONS.map((option) => {
              const isSelected = weightUnit === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "flex min-h-11 cursor-pointer touch-manipulation items-center justify-center rounded-sm px-3 text-center text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ring",
                    isSelected
                      ? "bg-background text-foreground ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <input
                    type="radio"
                    name="weightUnit"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => setWeightUnit(option.value)}
                    disabled={isPending}
                    className="sr-only"
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2 py-5">
          <legend className="text-sm font-medium text-foreground">Distance unit</legend>
          <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
            {DISTANCE_UNIT_OPTIONS.map((option) => {
              const isSelected = distanceUnit === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "flex min-h-11 cursor-pointer touch-manipulation items-center justify-center rounded-sm px-3 text-center text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ring",
                    isSelected
                      ? "bg-background text-foreground ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <input
                    type="radio"
                    name="distanceUnit"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => setDistanceUnit(option.value)}
                    disabled={isPending}
                    className="sr-only"
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2 py-5">
          <legend className="text-sm font-medium text-foreground">Effort scale</legend>
          <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
            {EFFORT_SCALE_OPTIONS.map((option) => {
              const isSelected = effortScale === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "flex min-h-11 cursor-pointer touch-manipulation items-center justify-center rounded-sm px-3 text-center text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ring",
                    isSelected
                      ? "bg-background text-foreground ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <input
                    type="radio"
                    name="effortScale"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => setEffortScale(option.value)}
                    disabled={isPending}
                    className="sr-only"
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="space-y-2 py-5">
          <label htmlFor="default-rest-seconds" className="block text-sm font-medium">
            Default rest timer (seconds)
          </label>
          <input
            id="default-rest-seconds"
            name="defaultRestSeconds"
            type="number"
            inputMode="numeric"
            min={0}
            max={3600}
            step={1}
            value={defaultRestSeconds}
            onChange={(event) => setDefaultRestSeconds(event.target.value)}
            disabled={isPending}
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground tabular-nums transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50"
          />
        </div>

        <div className="space-y-2.5 py-5">
          <label htmlFor="barbell-weight-kg" className="block text-sm font-medium">
            Default barbell weight (kg)
          </label>
          <input
            id="barbell-weight-kg"
            name="barbellWeightKg"
            type="number"
            inputMode="decimal"
            min={0.5}
            max={100}
            step="any"
            value={barbellWeightKg}
            onChange={(event) => setBarbellWeightKg(event.target.value)}
            disabled={isPending}
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground tabular-nums transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50"
          />

          <div className="flex flex-wrap gap-2">
            {BARBELL_PRESETS.map((preset) => {
              const isSelected = Number(barbellWeightKg) === preset.weightKg;
              return (
                <Button
                  key={preset.label}
                  type="button"
                  variant={isSelected ? "secondary" : "outline"}
                  disabled={isPending}
                  onClick={() => setBarbellWeightKg(String(preset.weightKg))}
                  className={cn(
                    "min-h-11 touch-manipulation rounded-md px-3.5 tabular-nums",
                    isSelected && "border-foreground/30",
                  )}
                >
                  {preset.label}
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pt-1">
        <Button
          type="submit"
          disabled={isPending}
          className="min-h-11 w-full touch-manipulation rounded-md sm:w-auto sm:px-6"
        >
          {isPending ? "Saving..." : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
