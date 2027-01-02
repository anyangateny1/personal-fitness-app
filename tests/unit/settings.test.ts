import { describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import {
  BARBELL_PRESETS,
  DEFAULT_USER_PREFERENCES,
  DISTANCE_UNITS,
  EFFORT_SCALES,
  WEIGHT_UNITS,
  getUserPreferences,
  mapPreferencesToInsertRow,
  mapRowToUserPreferences,
  saveUserPreferences,
  updateUserPreferencesInputSchema,
  userPreferenceRowSchema,
  userPreferencesSchema,
  type UpdateUserPreferencesInput,
  type UserPreferences,
} from "@/features/settings";
import type { PostgrestResponseLike, TypedBackendClient } from "@/lib/data-client";
import { DataClientError } from "@/lib/errors";

function expectValidationError(error: unknown) {
  const isZodError = error instanceof ZodError;
  const isValidationDataError =
    error instanceof DataClientError && error.code === "VALIDATION_ERROR";
  expect(isZodError || isValidationDataError).toBe(true);
}

interface MockSettingsClientSpies {
  client: TypedBackendClient;
  from: ReturnType<typeof vi.fn>;
  select: ReturnType<typeof vi.fn>;
  eq: ReturnType<typeof vi.fn>;
  upsert: ReturnType<typeof vi.fn>;
  maybeSingle: ReturnType<typeof vi.fn>;
  single: ReturnType<typeof vi.fn>;
}

function createMockSettingsClient(
  response: PostgrestResponseLike<unknown>,
): MockSettingsClientSpies {
  const maybeSingle = vi.fn().mockResolvedValue(response);
  const single = vi.fn().mockResolvedValue(response);
  const eq = vi.fn(() => ({ maybeSingle, single }));
  const select = vi.fn(() => ({ eq, maybeSingle, single }));
  const upsert = vi.fn(() => ({ select, single, maybeSingle }));
  const from = vi.fn(() => ({ select, upsert }));

  return {
    client: { from } as unknown as TypedBackendClient,
    from,
    select,
    eq,
    upsert,
    maybeSingle,
    single,
  };
}

describe("settings constants, defaults, and barbell presets", () => {
  it("exports supported units, effort scales, and sensible metric defaults", () => {
    expect(WEIGHT_UNITS).toEqual(["kg", "lb"]);
    expect(DISTANCE_UNITS).toEqual(["km", "mi"]);
    expect(EFFORT_SCALES).toEqual(["rpe", "rir"]);
    expect(DEFAULT_USER_PREFERENCES).toEqual({
      weightUnit: "kg",
      distanceUnit: "km",
      effortScale: "rpe",
      defaultRestSeconds: 120,
      barbellWeightKg: 20,
    });
  });

  it("defines canonical barbell presets for 20 kg, 15 kg, and 45 lb (20.41 kg)", () => {
    expect(BARBELL_PRESETS).toEqual([
      { label: "20 kg", weightKg: 20 },
      { label: "15 kg", weightKg: 15 },
      { label: "45 lb", weightKg: 20.41 },
    ]);
  });
});

describe("settings Zod schemas and boundary validation", () => {
  it("accepts valid minimum, maximum, and decimal boundary values", () => {
    const minValid: UpdateUserPreferencesInput = {
      weightUnit: "kg",
      distanceUnit: "km",
      effortScale: "rpe",
      defaultRestSeconds: 0,
      barbellWeightKg: 0.5,
    };
    const maxValid: UpdateUserPreferencesInput = {
      weightUnit: "lb",
      distanceUnit: "mi",
      effortScale: "rir",
      defaultRestSeconds: 3600,
      barbellWeightKg: 100,
    };
    const presetValid: UpdateUserPreferencesInput = {
      weightUnit: "lb",
      distanceUnit: "mi",
      effortScale: "rir",
      defaultRestSeconds: 90,
      barbellWeightKg: 20.41,
    };

    expect(userPreferencesSchema.parse(minValid)).toEqual(minValid);
    expect(updateUserPreferencesInputSchema.parse(maxValid)).toEqual(maxValid);
    expect(updateUserPreferencesInputSchema.parse(presetValid)).toEqual(presetValid);
  });

  it("rejects invalid weight units, distance units, and effort scales", () => {
    expect(
      userPreferencesSchema.safeParse({
        ...DEFAULT_USER_PREFERENCES,
        weightUnit: "stone",
      }).success,
    ).toBe(false);

    expect(
      userPreferencesSchema.safeParse({
        ...DEFAULT_USER_PREFERENCES,
        distanceUnit: "m",
      }).success,
    ).toBe(false);

    expect(
      userPreferencesSchema.safeParse({
        ...DEFAULT_USER_PREFERENCES,
        effortScale: "borg",
      }).success,
    ).toBe(false);
  });

  it("rejects negative, fractional, or greater-than-3600 defaultRestSeconds values", () => {
    expect(
      updateUserPreferencesInputSchema.safeParse({
        ...DEFAULT_USER_PREFERENCES,
        defaultRestSeconds: -1,
      }).success,
    ).toBe(false);

    expect(
      updateUserPreferencesInputSchema.safeParse({
        ...DEFAULT_USER_PREFERENCES,
        defaultRestSeconds: 90.5,
      }).success,
    ).toBe(false);

    expect(
      updateUserPreferencesInputSchema.safeParse({
        ...DEFAULT_USER_PREFERENCES,
        defaultRestSeconds: 3601,
      }).success,
    ).toBe(false);
  });

  it("rejects zero, negative, non-finite, or greater-than-100 barbellWeightKg values", () => {
    for (const invalidWeight of [0, -20, Number.NaN, Number.POSITIVE_INFINITY, 100.01]) {
      expect(
        updateUserPreferencesInputSchema.safeParse({
          ...DEFAULT_USER_PREFERENCES,
          barbellWeightKg: invalidWeight,
        }).success,
      ).toBe(false);
    }
  });

  it("coerces numeric string barbell_weight_kg values returned by PostgREST in userPreferenceRowSchema", () => {
    const parsed = userPreferenceRowSchema.parse({
      user_id: "user-123",
      weight_unit: "lb",
      distance_unit: "mi",
      effort_scale: "rir",
      default_rest_seconds: 90,
      barbell_weight_kg: "20.41",
    });

    expect(parsed.barbell_weight_kg).toBe(20.41);
  });
});

describe("settings row mappers", () => {
  it("maps a snake_case user_preference row into camelCase UserPreferences", () => {
    const preferences = mapRowToUserPreferences({
      user_id: "user-123",
      weight_unit: "lb",
      distance_unit: "mi",
      effort_scale: "rir",
      default_rest_seconds: 150,
      barbell_weight_kg: 20.41,
      created_at: "2027-01-02T00:00:00Z",
      updated_at: "2027-01-02T01:00:00Z",
    });

    expect(preferences).toEqual<UserPreferences>({
      weightUnit: "lb",
      distanceUnit: "mi",
      effortScale: "rir",
      defaultRestSeconds: 150,
      barbellWeightKg: 20.41,
    });
  });

  it("validates preference input and builds a snake_case upsert row in mapPreferencesToInsertRow", () => {
    const row = mapPreferencesToInsertRow("user-123", {
      weightUnit: "lb",
      distanceUnit: "mi",
      effortScale: "rir",
      defaultRestSeconds: 90,
      barbellWeightKg: 15,
    });

    expect(row).toEqual({
      user_id: "user-123",
      weight_unit: "lb",
      distance_unit: "mi",
      effort_scale: "rir",
      default_rest_seconds: 90,
      barbell_weight_kg: 15,
    });
  });

  it("throws a validation error when mapPreferencesToInsertRow receives invalid preference values", () => {
    let caught: unknown;
    try {
      mapPreferencesToInsertRow("user-123", {
        ...DEFAULT_USER_PREFERENCES,
        barbellWeightKg: 0,
      });
    } catch (error) {
      caught = error;
    }

    expectValidationError(caught);
  });
});

describe("getUserPreferences", () => {
  it("queries user_preference for the user and returns mapped preferences when a row exists", async () => {
    const mock = createMockSettingsClient({
      data: {
        user_id: "user-owner",
        weight_unit: "lb",
        distance_unit: "mi",
        effort_scale: "rir",
        default_rest_seconds: 90,
        barbell_weight_kg: "20.41",
      },
      error: null,
    });

    const result = await getUserPreferences(mock.client, "user-owner");

    expect(mock.from).toHaveBeenCalledWith("user_preference");
    expect(mock.eq).toHaveBeenCalledWith("user_id", "user-owner");
    expect(result).toEqual<UserPreferences>({
      weightUnit: "lb",
      distanceUnit: "mi",
      effortScale: "rir",
      defaultRestSeconds: 90,
      barbellWeightKg: 20.41,
    });
  });

  it("returns DEFAULT_USER_PREFERENCES when no preference row exists for the user", async () => {
    const mock = createMockSettingsClient({
      data: null,
      error: null,
    });

    const result = await getUserPreferences(mock.client, "user-new");

    expect(mock.from).toHaveBeenCalledWith("user_preference");
    expect(result).toEqual(DEFAULT_USER_PREFERENCES);
  });

  it("throws a DataClientError when querying user_preference fails with a backend error", async () => {
    const mock = createMockSettingsClient({
      data: null,
      error: { message: "RLS denied", code: "42501", status: 403, requestId: "req-pref-403" },
    });

    await expect(getUserPreferences(mock.client, "user-other")).rejects.toMatchObject({
      name: "DataClientError",
      code: "FORBIDDEN",
      status: 403,
      requestId: "req-pref-403",
    });
  });
});

describe("saveUserPreferences", () => {
  it("upserts validated preferences with onConflict user_id and returns the persisted UserPreferences", async () => {
    const input: UpdateUserPreferencesInput = {
      weightUnit: "lb",
      distanceUnit: "mi",
      effortScale: "rir",
      defaultRestSeconds: 90,
      barbellWeightKg: 20.41,
    };

    const mock = createMockSettingsClient({
      data: {
        user_id: "user-owner",
        weight_unit: "lb",
        distance_unit: "mi",
        effort_scale: "rir",
        default_rest_seconds: 90,
        barbell_weight_kg: "20.41",
      },
      error: null,
    });

    const saved = await saveUserPreferences(mock.client, "user-owner", input);

    expect(mock.from).toHaveBeenCalledWith("user_preference");
    expect(mock.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: "user-owner",
        weight_unit: "lb",
        distance_unit: "mi",
        effort_scale: "rir",
        default_rest_seconds: 90,
        barbell_weight_kg: 20.41,
      }),
      expect.objectContaining({ onConflict: "user_id" }),
    );
    expect(saved).toEqual<UserPreferences>(input);
  });

  it("rejects invalid preference input with a validation error without sending a request to the backend client", async () => {
    const mock = createMockSettingsClient({
      data: null,
      error: null,
    });

    let caught: unknown;
    try {
      await saveUserPreferences(mock.client, "user-owner", {
        ...DEFAULT_USER_PREFERENCES,
        defaultRestSeconds: -10,
      });
    } catch (error) {
      caught = error;
    }

    expectValidationError(caught);
    expect(mock.from).not.toHaveBeenCalled();
  });

  it("throws a mapped DataClientError when the upsert fails on the backend", async () => {
    const mock = createMockSettingsClient({
      data: null,
      error: { message: "JWT expired", status: 401, requestId: "req-save-401" },
    });

    await expect(
      saveUserPreferences(mock.client, "user-owner", DEFAULT_USER_PREFERENCES),
    ).rejects.toBeInstanceOf(DataClientError);

    await expect(
      saveUserPreferences(mock.client, "user-owner", DEFAULT_USER_PREFERENCES),
    ).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      status: 401,
      requestId: "req-save-401",
    });
  });
});
