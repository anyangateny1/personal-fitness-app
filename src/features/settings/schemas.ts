import { z } from "zod";
import type { Tables, TablesInsert } from "@/types/db.types";

export const WEIGHT_UNITS = ["kg", "lb"] as const;
export const DISTANCE_UNITS = ["km", "mi"] as const;
export const EFFORT_SCALES = ["rpe", "rir"] as const;

export type WeightUnit = (typeof WEIGHT_UNITS)[number];
export type DistanceUnit = (typeof DISTANCE_UNITS)[number];
export type EffortScale = (typeof EFFORT_SCALES)[number];

export interface BarbellPreset {
  readonly label: string;
  readonly weightKg: number;
}

export const BARBELL_PRESETS: readonly BarbellPreset[] = [
  { label: "20 kg", weightKg: 20 },
  { label: "15 kg", weightKg: 15 },
  { label: "45 lb", weightKg: 20.41 },
] as const;

export const userPreferencesSchema = z.object({
  weightUnit: z.enum(WEIGHT_UNITS),
  distanceUnit: z.enum(DISTANCE_UNITS),
  effortScale: z.enum(EFFORT_SCALES),
  defaultRestSeconds: z.number().int().min(0).max(3600),
  barbellWeightKg: z.number().finite().gt(0).max(100),
});

export type UserPreferences = z.infer<typeof userPreferencesSchema>;

export const updateUserPreferencesInputSchema = userPreferencesSchema;

export type UpdateUserPreferencesInput = z.infer<typeof updateUserPreferencesInputSchema>;

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  weightUnit: "kg",
  distanceUnit: "km",
  effortScale: "rpe",
  defaultRestSeconds: 120,
  barbellWeightKg: 20,
};

export const userPreferenceRowSchema = z.object({
  user_id: z.string().min(1),
  weight_unit: z.enum(WEIGHT_UNITS),
  distance_unit: z.enum(DISTANCE_UNITS),
  effort_scale: z.enum(EFFORT_SCALES),
  default_rest_seconds: z.number().int().min(0).max(3600),
  barbell_weight_kg: z.coerce.number().finite().gt(0).max(100),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});

export type UserPreferenceRow = Tables<"user_preference">;
export type UserPreferenceInsertRow = TablesInsert<"user_preference">;

/**
 * Converts a validated `user_preference` database row into the camelCase domain shape.
 */
export function mapRowToUserPreferences(
  row: z.infer<typeof userPreferenceRowSchema>,
): UserPreferences {
  return {
    weightUnit: row.weight_unit,
    distanceUnit: row.distance_unit,
    effortScale: row.effort_scale,
    defaultRestSeconds: row.default_rest_seconds,
    barbellWeightKg: Number(row.barbell_weight_kg),
  };
}

/**
 * Validates preference input and builds the snake_case upsert row for `public.user_preference`.
 */
export function mapPreferencesToInsertRow(
  userId: string,
  input: UpdateUserPreferencesInput,
): UserPreferenceInsertRow {
  const validatedUserId = z.string().trim().min(1).parse(userId);
  const validatedInput = updateUserPreferencesInputSchema.parse(input);

  return {
    user_id: validatedUserId,
    weight_unit: validatedInput.weightUnit,
    distance_unit: validatedInput.distanceUnit,
    effort_scale: validatedInput.effortScale,
    default_rest_seconds: validatedInput.defaultRestSeconds,
    barbell_weight_kg: validatedInput.barbellWeightKg,
  };
}
