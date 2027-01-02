# Gym Tracker — Implementation Plan

> **Architecture Baseline**: [architecture.md](./architecture/architecture.md),
> [data-model.md](./architecture/data-model.md), [ADR 001](./decisions/001-technology-stack.md),
> [ADR 002](./decisions/002-locked-tdd-guard.md).

## 1. Product Vision & Delivery Strategy

**Gym Tracker** is built around **your own custom routines and freestyle workouts**—plus built-in
sample preset programs (**GZCLP** and **StrongLifts 5x5**)—with strict, rule-driven **native
progressive overload**, seamless **cardio logging** (incline treadmill walking, Stairmaster level,
distance, duration), fast one-handed mobile ergonomics, and clear week-to-week visibility of your
lifts.

- **Delivery Model**: End-to-end **vertical slices**. Each milestone owns its PostgreSQL 17 SQL
  migration(s), Row-Level Security (RLS) policies, generated types, Zod boundary schemas, pure
  domain logic, mobile-first UI, and Vitest + Playwright TDD coverage.
- **Core Gym Loop (MVP — Milestones 1–5)**: Everything needed to train with the app on a phone in
  the gym—single-user Google authentication, an unrestricted custom exercise & cardio catalogue
  (with pinned setup notes and inline mid-workout creation), custom routines plus **GZCLP** and
  **StrongLifts 5x5** sample presets with strict routine-level progressive overload, a crisp
  utilitarian active workout logger (ghost placeholders + Copy Last, supersets, today-only swaps,
  partial-workout handling, barbell plate calculator, warm-up generator, RPE/RIR toggle, wall-clock
  rest timer, cardio logging, and date-based sessions with **no elapsed duration stopwatch**),
  workout history, per-exercise timelines, and a weekly consistency calendar.
- **Strength & Bodyweight Analytics (Phase 2 — Milestone 6)**: Zero-dependency custom SVG charts for
  estimated 1RM trends, personal records (PRs), weighted weekly muscle-group volume, bodyweight
  tracking with a **7-day smoothed rolling average**, and **relative strength ratios** (e.g.
  `1.5× BW`).
- **Gym-Floor Resilience & Portability (Phase 3 — Milestone 7)**: Mobile PWA ergonomics, flaky gym
  reception retry queue, JSON/CSV data export, and security/RLS verification.

```mermaid
flowchart LR
    M1["M1: Backend, Auth & Shell"] --> M2["M2: Exercises & Cardio Catalogue"]
    M2 --> M3["M3: Routines, Presets & Progression"]
    M3 --> M4["M4: Active Workout, Cardio & Gym Tools"]
    M4 --> M5["M5: History, Calendar & Dashboard (MVP)"]
    M5 --> M6["M6: Analytics, Bodyweight & Ratios"]
    M6 --> M7["M7: Polish & Portability"]
```

## 2. Locked-In Product & Technical Decisions

| Topic                       | Decision                                                                                                                                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Visual Aesthetic**        | **Crisp & utilitarian**: high-contrast monochrome + subtle accent colour, compact scrollable cards (Strong/Hevy feel), dark-mode friendly.                                                                   |
| **Routines & Presets**      | Custom routines/splits & freestyle workouts first-class, plus built-in **GZCLP** and **StrongLifts 5x5** sample presets.                                                                                     |
| **Progression Scope**       | **Routine-level** (`program_progression`); freestyle lifts & cardio show last-session numbers without mutating rules.                                                                                        |
| **Progression Rules**       | Strict, rule-driven per routine exercise: **Double Progression** (rep range), **Linear**, **GZCLP (T1/T2/T3)**, **StrongLifts 5x5**, or **Manual**, with configurable increment and deload rules.            |
| **Progression Commit UX**   | Auto-calculate next targets at workout completion with a quick **Confirm / Override** summary; untouched exercises in partial workouts are skipped cleanly.                                                  |
| **Set Types & Effort**      | `warmup`, `working`, `amrap`, `drop`, `rest_pause`; **Supersets** (`A1`/`A2`); toggleable **RPE / RIR** scale.                                                                                               |
| **Active Set Inputs**       | Grey **ghost placeholders** from last session + one-tap **"Copy Last"** so every set is consciously confirmed.                                                                                               |
| **Session Timing**          | **Date-based only** (`performed_on DATE`) — no start/end clock, no live stopwatch, and no workout duration metrics.                                                                                          |
| **Mid-Workout Flexibility** | **Today-only exercise swap** (detaches progression so the saved routine is unaffected) + **inline custom exercise creation**.                                                                                |
| **Cardio Logging**          | First-class cardio exercises mixed into any workout or standalone: **duration**, **incline/angle (%)**, **level/resistance**, **distance (`km`/`mi`)**, optional **calories** & **average heart rate**.      |
| **Gym-Floor Utilities**     | **Pinned exercise setup notes**, **barbell plate calculator** (20 kg default), **warm-up set auto-generator**, and **wall-clock rest timer**.                                                                |
| **History & Analytics**     | Per-exercise week-by-week timeline, **workout consistency calendar**, **bodyweight log with 7-day rolling average**, and **relative strength ratios** (`× BW`), rendered with **zero-dependency SVGs**.      |
| **Migrations & Seeding**    | **Per-slice SQL migrations**; optional one-tap **"Add Starter Exercises"** button on an empty catalogue.                                                                                                     |
| **Local / CI Auth**         | Seed a **local-only test user** inside the local Better Auth dev container (strictly disabled in production) for fast, deterministic Playwright/CI runs, while production enforces Google OAuth + allowlist. |

## 3. Milestone Overview

| ID  | Milestone                                 | Branch                      | Schema Tables Added                                                        | Phase   |
| --- | ----------------------------------------- | --------------------------- | -------------------------------------------------------------------------- | ------- |
| M1  | Backend, Auth & App Shell                 | `feat/backend-auth-shell`   | `user_preference`                                                          | MVP     |
| M2  | Exercise & Cardio Library + Setup Notes   | `feat/exercise-library`     | `muscle_group`, `exercise`, `exercise_muscle_group`                        | MVP     |
| M3  | Routines, Presets & Progressive Overload  | `feat/routines-progression` | `program`, `program_day`, `program_progression`, `program_day_exercise`    | MVP     |
| M4  | Active Workout, Cardio & Gym Tools        | `feat/workout-logging`      | `workout_session`, `workout_exercise`, `workout_set`, `workout_cardio_log` | MVP     |
| M5  | History, Consistency Calendar & Dashboard | `feat/workout-history-home` | _(Read indexes only)_                                                      | **MVP** |
| M6  | Analytics, Bodyweight & Relative Strength | `feat/strength-analytics`   | `bodyweight_log`                                                           | Phase 2 |
| M7  | Gym-Floor Resilience & Data Portability   | `feat/polish-portability`   | _(None)_                                                                   | Phase 3 |

## 4. Standard Vertical-Slice Execution Cadence

Every milestone follows the repository's locked Red/Green TDD workflow defined in
[tests/AGENTS.md](../tests/AGENTS.md) and [ADR 002](./decisions/002-locked-tdd-guard.md):

1. **Branch & Spec (`main` → `feat/<milestone>`)**:
   - Create a short-lived feature branch off `main`.
   - Write a focused milestone specification in `docs/specs/<milestone>.md` detailing user flows,
     routes, accessible labels/roles, validation rules, domain invariants, and edge cases.
   - Add the SQL migration under `migrations/`, regenerate `src/types/db.types.ts` via
     `aws amplifygen3 local gen-types`, and declare public TypeScript/Zod stubs in `src/` (with
     unimplemented functions throwing `NotImplementedError`).
2. **Test-Author Session (`tdd-author` skill)**:
   - Write descriptive Australian-English unit/component tests in `tests/unit/` and Playwright E2E
     tests in `tests/e2e/` (Desktop Chrome + Mobile Safari) against `docs/specs/<milestone>.md` and
     `src/` stubs.
   - Verify `npm run typecheck` passes and tests fail for real behavioural reasons (**RED**).
3. **Implementer Session (Fresh Chat, `tdd-implement` skill)**:
   - Implement domain logic, thin data-access modules, and mobile-first UI exclusively inside
     `src/`.
   - Iterate using `npm run test:blind` and `npm run test:blind:e2e` until **GREEN**.
4. **Verification & Merge**:
   - Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test:blind`, and
     `npm run test:blind:e2e`.
   - Open a PR to trigger GitHub Actions CI and an isolated AWS Amplify Gen 3 preview environment,
     smoke-test on mobile and desktop, then squash-and-merge to `main`.

> **One-time prerequisite** before Milestone 1's TDD cycle: install the Antigravity Test Guard hook
> with `node tools/tdd/guard-hook.mjs --install` if not already installed.

## 5. Detailed Milestone Breakdown

### Milestone 1: Backend, Authentication & App Shell (`feat/backend-auth-shell`)

**Goal**: Stand up local and cloud AWS Amplify Gen 3 infrastructure (`ap-southeast-2`), enforce
single-user Google OAuth sign-in (with a local-only test user for deterministic Playwright/CI runs),
build the thin typed Data Client, and ship the crisp utilitarian mobile-first navigation shell and
`/settings`.

#### Prerequisites & Tooling Setup Checklist

- [ ] **Docker**: Install and start a local container runtime on macOS (OrbStack, Colima, or Docker
      Desktop) for local PostgreSQL 17 and Managed Better Auth containers.
- [ ] **AWS CLI v2 (`amplifygen3`)**: Install/update AWS CLI v2 and verify `aws amplifygen3 help`.
- [ ] **AWS Account & IAM SSO**: Configure an AWS IAM Identity Center (SSO) profile targeting
      **`ap-southeast-2`** (Sydney) with least-privilege permissions—never commit credentials.
- [ ] **Google OAuth 2.0 Credentials**: Create an OAuth Web Client in Google Cloud Console scoped
      strictly to `openid`, `email`, and `profile`, with authorised redirect URIs for local dev and
      Amplify Hosting domains.
- [ ] **Secrets & Owner Allowlist**: Configure Google OAuth client ID/secret and the owner's
      verified email / subject ID in `.env.local` (local) and AWS Amplify Environment Secrets
      (cloud). Document safe placeholders only in `.env.example`.

#### Vertical-Slice Deliverables

- **Amplify Gen 3 Bootstrap & Local CI Auth**:
  - Run `aws amplifygen3 local init --type fullstack` and verify `aws amplifygen3 local run`.
  - Configure a local-only seeded test user inside the local Better Auth dev container (strictly
    disabled in production builds/environments) so Playwright E2E tests and GitHub Actions CI run
    deterministically against real session cookies and PostgreSQL RLS.
  - Connect the GitHub repository to AWS Amplify Gen 3 Hosting (`ap-southeast-2`) with `main` as
    Production and PR branches as isolated Preview environments.
- **Database Migration (`migrations/0001_user_preference.sql`)**:
  - Create `user_preference`:
    - `user_id TEXT PRIMARY KEY REFERENCES auth."user"(id) ON DELETE CASCADE`
    - `weight_unit TEXT NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg', 'lb'))`
    - `distance_unit TEXT NOT NULL DEFAULT 'km' CHECK (distance_unit IN ('km', 'mi'))`
    - `effort_scale TEXT NOT NULL DEFAULT 'rpe' CHECK (effort_scale IN ('rpe', 'rir'))`
    - `default_rest_seconds INT NOT NULL DEFAULT 120 CHECK (default_rest_seconds >= 0)`
    - `barbell_weight_kg NUMERIC NOT NULL DEFAULT 20 CHECK (barbell_weight_kg > 0)`
  - Enable PostgreSQL RLS enforcing `user_id = auth.uid()` on `SELECT`, `INSERT`, `UPDATE`,
    `DELETE`.
  - Generate `src/types/db.types.ts` via `aws amplifygen3 local gen-types`.
- **Auth Module (`src/lib/auth/`) & Data Client (`src/lib/data-client.ts`)**:
  - Implement Google sign-in and single-user owner allowlist per
    [sign-in.puml](./architecture/sequences/sign-in.puml).
  - Protect application routes via Next.js route guards: redirect unauthenticated requests to
    `/sign-in` and render `/access-denied` (HTTP 403) for non-owner Google accounts.
  - Build a thin PostgREST Data Client wrapper attaching the active session and validating payloads
    at the boundary with Zod.
- **Navigation Shell & Settings (`/settings`)**:
  - Upgrade [app-shell.tsx](../src/components/layout/app-shell.tsx) to a crisp utilitarian chrome
    with a thumb-friendly mobile bottom navigation bar (`Today`, `Routines`, `Exercises`,
    `Analytics`) and responsive desktop header navigation, plus theme toggle and sign-out.
  - Add `/settings` to configure display weight unit (`kg` / `lb`), distance unit (`km` / `mi`),
    effort scale (`RPE` / `RIR`), default rest timer, and default barbell weight (`20 kg` / `15 kg`
    / `45 lb`).
- **Testing & Definition of Done**:
  - Unit tests for environment parsing, preference Zod schemas, and data-client error handling.
  - Playwright E2E tests (authenticating via the local-only test user) covering unauthenticated
    redirect, authenticated navigation across all tabs, preference persistence, and zero horizontal
    overflow on Mobile Safari (iPhone 15) and Desktop Chrome.

### Milestone 2: Custom Exercise & Cardio Library + Setup Notes (`feat/exercise-library`)

**Goal**: Allow adding literally any **strength** or **cardio** exercise—including **pinned setup
notes** (e.g. seat pin, cable notch, favourite treadmill settings), equipment tags, and
primary/secondary muscle-group mappings—with soft archiving so historical logs stay intact forever.

#### Vertical-Slice Deliverables

- **Database Migration (`migrations/0002_exercises.sql`)**:
  - Create `muscle_group` (`id`, unique `slug`, `name`) and seed canonical anatomical muscle groups
    (Quads, Hamstrings, Glutes, Calves, Chest, Upper Back, Lats, Front Delts, Side Delts, Rear
    Delts, Biceps, Triceps, Forearms, Core). RLS: `SELECT` for authenticated users, writes denied.
  - Create `exercise`:
    - `id`, `user_id`, `name`,
      `exercise_type TEXT NOT NULL DEFAULT 'strength' CHECK (exercise_type IN ('strength', 'cardio'))`
    - `equipment TEXT`,
      `load_type TEXT CHECK ((exercise_type = 'strength' AND load_type IN ('weighted', 'bodyweight', 'assisted')) OR (exercise_type = 'cardio' AND load_type IS NULL))`
    - `setup_notes TEXT` (pinned setup notes shown every session)
    - `is_archived BOOLEAN NOT NULL DEFAULT false`
    - Unique `(user_id, lower(name))`, RLS on `user_id = auth.uid()`.
  - Create `exercise_muscle_group` (`exercise_id`, `muscle_group_id`, `user_id`,
    `role IN ('primary', 'secondary')`,
    `volume_weight NUMERIC CHECK (volume_weight > 0 AND volume_weight <= 1.0)`), `ON DELETE CASCADE`
    from `exercise`, `ON DELETE RESTRICT` from `muscle_group`, RLS on `user_id = auth.uid()`.
- **Domain & Data Layer (`src/features/exercises/`)**:
  - Zod schemas for custom strength and cardio exercises (trimmed name, flexible equipment tag,
    optional `setup_notes`, muscle mappings required for strength exercises with `1.0` / `0.5`
    defaults and optional/omitted for cardio).
  - Pure search and filter helpers (by name, strength vs. cardio type, muscle group, equipment,
    active vs. archived).
  - Optional idempotent **"Add Starter Exercises"** action on an empty catalogue (seeding common
    barbell/dumbbell lifts plus core cardio options such as _Incline Treadmill Walk_ and
    _Stairmaster_).
  - Thin `data.ts` repository encapsulating PostgREST queries.
- **Mobile-First UI (`/exercises`) & Reusable Quick-Add**:
  - Compact utilitarian search bar + horizontal filter chips (All / Strength / Cardio, muscle group,
    equipment, archived toggle).
  - Exercise cards showing type/equipment badge, muscle tags, and pinned setup note preview.
  - Responsive drawer/dialog to create or edit any strength or cardio exercise (including pinned
    setup notes), exported via `src/features/exercises/index.ts` as `QuickCreateExercise` so
    Milestone 4 can launch it inline mid-workout.
  - Soft-archive and restore actions (`ON DELETE RESTRICT` protects past workout logs).
- **Testing & Definition of Done**:
  - Unit tests for strength vs. cardio Zod validation, duplicate-name handling, muscle-weight
    invariants, search/filter logic, and starter-seed idempotency.
  - E2E tests for creating custom strength and cardio exercises with pinned setup notes, filtering,
    editing, archiving, and restoring on mobile and desktop.

### Milestone 3: Custom Routines, Sample Presets & Progressive Overload (`feat/routines-progression`)

**Goal**: Build a custom routine/split builder alongside one-click **GZCLP** and **StrongLifts 5x5**
sample preset programs, powered by a unified, strict **native progressive overload engine** and
**superset grouping**.

#### Vertical-Slice Deliverables

- **Database Migration (`migrations/0003_routines.sql`)**:
  - Create `program` (`id`, `user_id`, `name`, `is_active`), unique `(user_id, lower(name))`,
    partial unique index `WHERE is_active = true` enforcing at most one active routine per user.
  - Create `program_day` (`id`, `program_id`, `user_id`, `name`, `sort_order`), unique
    `(program_id, sort_order)`.
  - Create `program_progression` (`id`, `program_id`, `exercise_id`, `user_id`, `tier`,
    `rule_type IN ('double_progression', 'linear', 'linear_5x5', 'gzclp_t1', 'gzclp_t2', 'gzclp_t3', 'manual')`,
    `current_stage INT DEFAULT 1 CHECK (current_stage > 0)`,
    `current_load_kg NUMERIC CHECK (current_load_kg >= 0)`,
    `increment_kg NUMERIC CHECK (increment_kg >= 0)`,
    `consecutive_failures INT NOT NULL DEFAULT 0 CHECK (consecutive_failures >= 0)`,
    `deload_after_failures INT CHECK (deload_after_failures IS NULL OR deload_after_failures > 0)`,
    `deload_percent NUMERIC CHECK (deload_percent IS NULL OR (deload_percent > 0 AND deload_percent <= 50))`),
    unique `(program_id, exercise_id, coalesce(tier, ''))`.
  - Create `program_day_exercise` (`id`, `program_day_id`, `exercise_id`, `progression_id` nullable,
    `user_id`, `sort_order`, `superset_group INT` nullable,
    `target_sets INT CHECK (target_sets IS NULL OR target_sets > 0)`,
    `target_reps INT CHECK (target_reps IS NULL OR target_reps > 0)`,
    `target_reps_max INT CHECK (target_reps_max IS NULL OR (target_reps IS NOT NULL AND target_reps_max >= target_reps))`,
    `is_amrap BOOLEAN NOT NULL DEFAULT false`,
    `rest_seconds INT NOT NULL DEFAULT 120 CHECK (rest_seconds >= 0)`), unique
    `(program_day_id, sort_order)`. _(Nullable `target_sets`/`target_reps` cleanly allows scheduling
    a cardio finisher onto a routine day without fake rep targets.)_
  - Enforce RLS (`user_id = auth.uid()`) on all four tables and cascade deletes per
    [data-model.md](./architecture/data-model.md).
- **Shared Unit & Rounding Utilities (`src/lib/units.ts`)**:
  - Pure `kg` ↔ `lb` and `km` ↔ `mi` conversion plus configurable plate-increment rounding (e.g.
    `1.25 kg`, `2.5 kg`, `5 lb`).
- **Pure Native Progressive Overload Engine (`src/features/programs/progression.ts`)**:
  - **Double Progression (`double_progression`)**:
    - Configure target sets + rep range (e.g. `3 × 8–12`), `increment_kg`, and optional deload
      threshold (e.g. 3 misses → `-10%`).
    - All completed working sets reach `>= target_reps_max` → increase `current_load_kg` by
      `increment_kg` (rounded cleanly), reset `consecutive_failures = 0`, target `target_reps` next
      session.
    - Working sets fall within `[target_reps, target_reps_max)` → hold `current_load_kg`, reset
      `consecutive_failures = 0`.
    - Any working set misses `< target_reps` → increment `consecutive_failures`; when
      `deload_after_failures` is reached, reduce by `deload_percent` (rounded to increment) and
      reset `consecutive_failures = 0`.
  - **Linear Progression (`linear`)**:
    - Fixed `target_sets × target_reps` (optional `is_amrap` on final set); hit target → add
      `increment_kg`; miss → track `consecutive_failures` and deload at threshold.
  - **StrongLifts 5x5 (`linear_5x5`)**:
    - Shared progression track across Day A & Day B (e.g. Squat shares one `program_progression` row
      with `tier = null`).
    - Hit `5×5` (or `1×5` Deadlift) → advance by `increment_kg` (`+2.5 kg` Squat/Bench/Row/OHP,
      `+5.0 kg` Deadlift); 3 consecutive failures → `10%` deload rounded to plate increment.
  - **GZCLP (`gzclp_t1`, `gzclp_t2`, `gzclp_t3`)**:
    - **T1 (`tier = 'T1'`)**: Stage 1 (`5×3+`) → miss → Stage 2 (`6×2+`) → miss → Stage 3 (`10×1+`)
      → miss → reset to Stage 1 at `85%` of last successful `10×1+` load (rounded).
    - **T2 (`tier = 'T2'`)**: Stage 1 (`3×10`) → miss → Stage 2 (`3×8`) → miss → Stage 3 (`3×6`) →
      miss → reset to Stage 1 with configurable base load increment.
    - **T3 (`tier = 'T3'`)**: `3×15+` → add `increment_kg` when AMRAP set reaches `>= 25` reps;
      otherwise hold load.
  - **Manual (`manual` or nullable `progression_id`)**: Track targets without automated load
    mutation (also used for cardio finishers placed on routine days).
  - Expose clean public boundary at `src/features/programs/index.ts` so `workouts` invokes
    progression without deep imports (per
    [component-web-app.puml](./architecture/c4/component-web-app.puml)).
- **Mobile-First Routine Builder & Sample Presets UI (`/programs`, `/programs/[id]`)**:
  - **Custom Routine Builder**: Create any split (Push / Pull / Legs, Upper / Lower, Full Body),
    add/rename/reorder days, add strength or cardio exercises, pair exercises into **Supersets**
    (`A1`/`A2`, `B1`/`B2`), and configure sets, rep targets/ranges, AMRAP toggle, rest timer, and
    explicit progression rules.
  - **Built-In Sample Preset Setup**: One-click wizards to create **GZCLP** (A1/B1/A2/B2) or
    **StrongLifts 5x5** (Day A/Day B), automatically linking (or creating) the required exercises
    and letting you enter starting weights and increments—fully editable afterwards like any custom
    routine.
  - Activate/switch the active routine.
- **Testing & Definition of Done**:
  - Exhaustive table-driven Vitest suites covering Double Progression, Linear, GZCLP T1/T2/T3 stage
    transitions & resets, StrongLifts 5x5 shared-Squat progression & 3-strike deload,
    plate-increment rounding, and superset grouping.
  - Playwright E2E tests creating a custom routine with supersets & a cardio finisher, installing a
    GZCLP or StrongLifts 5x5 sample preset, editing a day, and activating the routine.

### Milestone 4: Active Workout Logging, Cardio & Gym Tools (`feat/workout-logging`)

**Goal**: Deliver a crisp, utilitarian one-handed mobile workout logger supporting both strength
sets and cardio entries—with **ghost placeholders + one-tap Copy Last**, **pinned setup notes**,
**supersets**, **today-only exercise swaps**, **partial-workout progression safety**, **barbell
plate calculator**, **warm-up auto-generator**, **RPE/RIR**, **wall-clock rest timer**, and a
**Confirm / Override progression summary**—with **date-based sessions and no duration stopwatch**.

#### Vertical-Slice Deliverables

- **Database Migration (`migrations/0004_workouts.sql`)**:
  - Create `workout_session`:
    - `id`, `user_id`, `program_day_id` nullable (`ON DELETE SET NULL`), `title TEXT NOT NULL`
    - `performed_on DATE NOT NULL DEFAULT CURRENT_DATE` (editable session date; no start/end timer)
    - `is_completed BOOLEAN NOT NULL DEFAULT false`, `completed_at TIMESTAMPTZ` nullable,
      `notes TEXT`
  - Create `workout_exercise` (`id`, `workout_session_id ON DELETE CASCADE`,
    `exercise_id ON DELETE RESTRICT`, `progression_id` nullable `ON DELETE SET NULL`, `user_id`,
    `sort_order`, `superset_group INT` nullable, `notes`), unique
    `(workout_session_id, sort_order)`.
  - Create `workout_set` (`id`, `workout_exercise_id ON DELETE CASCADE`, `user_id`, `set_number`,
    `set_type IN ('warmup', 'working', 'amrap', 'drop', 'rest_pause')`, `reps >= 0`, `load_kg >= 0`,
    `rpe NUMERIC CHECK (rpe IS NULL OR (rpe >= 1.0 AND rpe <= 10.0))`, `is_completed`,
    `completed_at`), unique `(workout_exercise_id, set_number)`.
  - Create `workout_cardio_log`:
    - `workout_exercise_id UUID PRIMARY KEY REFERENCES workout_exercise(id) ON DELETE CASCADE`
    - `user_id TEXT NOT NULL`
    - `duration_seconds INT NOT NULL CHECK (duration_seconds > 0)`
    - `incline_percent NUMERIC CHECK (incline_percent IS NULL OR (incline_percent >= 0 AND incline_percent <= 100))`
    - `resistance_level NUMERIC CHECK (resistance_level IS NULL OR resistance_level >= 0)`
    - `distance_km NUMERIC CHECK (distance_km IS NULL OR distance_km >= 0)`
    - `calories INT CHECK (calories IS NULL OR calories >= 0)`
    - `avg_heart_rate INT CHECK (avg_heart_rate IS NULL OR (avg_heart_rate >= 30 AND avg_heart_rate <= 250))`
    - `is_completed BOOLEAN NOT NULL DEFAULT false`
  - Add read index `workout_exercise(user_id, exercise_id)` for instant last-session lookups.
  - Enforce RLS (`user_id = auth.uid()`) across all four tables.
- **Pure Gym Utilities (`src/lib/plates.ts`, `src/lib/warmups.ts`, `src/lib/effort.ts`)**:
  - **Barbell Plate Calculator (`plates.ts`)**: Exact plates per side for a target load and barbell
    weight (default `20 kg`), supporting `kg` and `lb` plate sets and remainder reporting.
  - **Warm-Up Set Auto-Generator (`warmups.ts`)**: Progressive warm-up ramp (e.g. bar × 10, 50% × 5,
    70% × 3, 85% × 1–2, rounded to plate increments and deduplicated for lighter weights), tagged
    `set_type = 'warmup'`.
  - **Effort Scale Helper (`effort.ts`)**: Cleanly converts between canonical stored `rpe`
    (1.0–10.0) and `rir` (0–5, `RIR = 10 - RPE`) per `user_preference.effort_scale`.
- **Domain & Data Layer (`src/features/workouts/`)**:
  - Session launcher: start from a `program_day` (snapshot title, pre-populate strength & cardio
    exercises, supersets, target sets/reps, and progression target load) **or** start a blank
    freestyle strength/cardio session.
  - **Last-Time Lookup**: For every exercise in the active workout (routine, freestyle, or cardio),
    fetch the most recent completed session's sets or cardio metrics (relative days ago + exact
    values) plus pinned `exercise.setup_notes`.
  - **Today-Only Exercise Swap**: Replace `exercise_id` on an active `workout_exercise`, detach
    `progression_id = null` so the saved routine and original lift's progression stay untouched, and
    immediately load the replacement exercise's last-time history and setup notes.
  - **Partial Workout Safety**: When completing a session early, progression only evaluates routine
    exercises that have at least one completed working/AMRAP set; untouched exercises are skipped
    without recording a failure.
  - Per-set and cardio persistence per
    [log-workout.puml](./architecture/sequences/log-workout.puml): Zod validation, immediate save,
    and seamless resume after reload or phone screen lock.
  - Wall-clock rest timer (`endTime - Date.now()`) immune to mobile Safari background timer
    throttling.
  - Session completion coordinator: runs `programs` progression rules for completed linked lifts and
    returns proposed next-session updates (advance / hold / deload) for **Confirm / Override**
    before setting `is_completed = true` and committing `program_progression` changes.
- **Crisp Utilitarian Mobile UI (`/workouts/new`, `/workouts/active`)**:
  - Compact scrollable exercise cards (no elapsed session timer in the header; just workout title,
    editable date badge, and **Finish** CTA).
  - **Strength Exercise Card**: Name, **superset badge** (`A1`/`A2`), collapsible **pinned setup
    note** pill, target cue (`Target: 3 × 8–12 @ 60 kg`), and quick actions (**Warm-ups**, **Plate
    Calc**, **Copy Last**, **Swap Today**).
  - **Ghost Placeholders & Set Rows**: Grey ghost placeholders from last session (`60` / `10`) with
    one-tap **Copy Last** so every set is consciously confirmed; ≥ 44×44 px tap targets; numeric
    keypads; set-type badge (`W`, working, `AMRAP`, `D`, `RP`); toggleable `RPE` / `RIR` input;
    check-off button.
  - **Cardio Exercise Card**: Clean compact inputs for **Duration** (`mm:ss` / minutes), **Incline /
    Angle (%)**, **Level / Resistance**, **Distance (`km`/`mi`)**, and expandable optional
    **Calories** & **Avg HR**, with a `"Last time (5d ago): 20 min · 12% incline · 1.7 km"` strip
    and one-tap check-off.
  - **Add Any Exercise Mid-Workout**: Searchable picker (strength + cardio) with inline
    `+ Create "<name>"` reusing `QuickCreateExercise` from M2.
  - **Sticky Bottom Rest Timer**: Auto-starts on working-set check-off using prescribed
    `rest_seconds` (or `user_preference.default_rest_seconds`), with `-15s`, `+30s`, pause/resume,
    and skip.
  - **Completion Summary & Progression Review**: Completed working sets, total tonnage, cardio
    summary (no session duration), and proposed next-session progression updates with **Confirm** or
    inline **Override**.
- **Testing & Definition of Done**:
  - Unit tests for plate calculator, warm-up generator, RPE↔RIR conversion, cardio validation,
    today-only swap detachment, partial-workout progression skip logic, ghost placeholder hydration,
    and wall-clock rest timer.
  - Playwright E2E tests (Mobile Safari + Desktop Chrome) covering (a) a routine workout with
    supersets, warm-ups, a today-only swap, a cardio finisher, and confirmed progression, and (b) a
    freestyle workout adding a new strength + cardio exercise inline and verifying ghost
    placeholders appear next session.

### Milestone 5: History, Consistency Calendar & Today's Dashboard (`feat/workout-history-home`) — _MVP_

**Goal**: Tie together active routine rotation, freestyle/cardio launch, workout history,
per-exercise week-by-week logs, and a **workout consistency calendar** to complete the **MVP
("Usable in the Gym")** release.

#### Vertical-Slice Deliverables

- **Database Index Migration (`migrations/0005_workout_history_indexes.sql`)**:
  - Add composite index `workout_session(user_id, performed_on DESC, created_at DESC)` for fast
    history feed and monthly calendar queries.
- **Home / Today Dashboard (`/`)**:
  - Replace the starter placeholder cards in [page.tsx](../src/app/page.tsx) with a crisp
    utilitarian mobile dashboard:
    - **Active Workout Banner**: One-tap resume if an uncompleted session is in progress.
    - **Next Routine Day Card**: Determines the next `program_day` in rotation from your active
      routine's last completed session, previewing planned lifts and current target weights, with a
      prominent **Start Workout** CTA (plus quick switcher for any day or **Start Freestyle /
      Cardio**).
    - **Weekly Consistency Strip**: Current week's trained days and weekly streak.
    - **Recent Workouts**: Last 3 completed sessions showing date, title, completed sets, and cardio
      summary (no duration).
- **Workout History, Consistency Calendar & Exercise Timeline (`/workouts`, `/workouts/[id]`,
  `/exercises/[id]`)**:
  - **Consistency Calendar (`/workouts`)**: Interactive monthly calendar highlighting trained days
    and weekly session totals, paired with a searchable chronological workout feed.
  - **Workout Detail & Edit (`/workouts/[id]`)**: View or edit past session date, sets, weights,
    reps, RPE/RIR, cardio metrics, and notes (without mutating routines), or delete a session.
  - **Per-Exercise Week-by-Week History (`/exercises/[id]`)**: Chronological log of every past
    session for a single strength or cardio exercise (date, working sets × reps × weight + RPE/RIR,
    or cardio duration/incline/level/distance, plus pinned setup note editor).
- **MVP Acceptance Gate**:
  - End-to-end smoke test on a real mobile phone against AWS Amplify Gen 3 (`ap-southeast-2`): sign
    in with Google, try a GZCLP/StrongLifts preset and a custom routine with supersets, log strength
    sets + incline treadmill / Stairmaster cardio, test a today-only swap and partial completion,
    confirm next week's auto-updated targets, and inspect history & consistency calendar.

### Milestone 6: Strength Analytics, Bodyweight & Relative Strength (`feat/strength-analytics`) — _Phase 2_

**Goal**: Turn logged strength and bodyweight data into clear insights—estimated 1RM curves,
personal records, weighted weekly muscle-group volume, **7-day smoothed bodyweight trends**, and
**relative strength ratios (`× BW`)**—rendered with **zero-dependency custom SVG charts**.

#### Vertical-Slice Deliverables

- **Database Migration (`migrations/0006_bodyweight_log.sql`)**:
  - Create `bodyweight_log` (`id UUID PRIMARY KEY DEFAULT gen_random_uuid()`,
    `user_id TEXT NOT NULL`, `logged_date DATE NOT NULL`,
    `weight_kg NUMERIC NOT NULL CHECK (weight_kg > 0)`, `notes TEXT`), unique
    `(user_id, logged_date)`, RLS on `user_id = auth.uid()`.
- **Pure Analytics Domain (`src/features/analytics/`)**:
  - **Estimated 1RM (`one-rm.ts`)**: Epley formula (`load * (1 + reps / 30)` for `reps > 1`, exact
    `load` for `reps === 1`), strictly excluding `warmup` sets, incomplete sets, and cardio, with
    clear flagging for high-rep sets (`reps > 12`).
  - **Personal Records (`prs.ts`)**: All-time heaviest weight, best estimated 1RM, and best rep PRs
    per strength exercise with session links to `/workouts/[id]`.
  - **Weekly Muscle-Group Volume (`volume.ts`)**: Weighted effective sets per muscle group per ISO
    week using `exercise_muscle_group.volume_weight` (`1.0` primary / `0.5` secondary), strictly
    excluding `warmup` sets, incomplete sets, and cardio, with 4-week rolling averages.
  - **Bodyweight & Relative Strength (`bodyweight.ts`)**: Daily/weekly weigh-in series, **7-day
    smoothed rolling average**, and **relative strength ratio**
    (`estimated 1RM / smoothed bodyweight` on the nearest prior date, e.g. `1.52× BW`).
- **Data Access (`src/features/analytics/data.ts`)**:
  - Owner-scoped RLS queries per [view-analytics.puml](./architecture/sequences/view-analytics.puml)
    plus `bodyweight_log` CRUD.
- **Zero-Dependency Custom SVG Charts & Analytics UI (`/analytics`)**:
  - Reusable accessible SVG line and horizontal bar chart components
    (`src/features/analytics/components/`) using Tailwind/CSS theme tokens (crisp monochrome +
    subtle accent colour, light + dark mode, responsive viewBox, touch-friendly data tooltips).
  - **Strength Tab**: Exercise selector, estimated 1RM & top working set SVG trend chart, PR summary
    cards, and **Relative Strength (`× BW`)** readout & trend toggle.
  - **Muscle Volume Tab**: Weekly effective sets per muscle group bar chart, week selector, and
    4-week rolling average comparison.
  - **Bodyweight Tab**: Quick daily weigh-in input (also surfaced as a compact quick-log card on `/`
    Home), raw weigh-in dots + **7-day smoothed rolling average** SVG trend line.
- **Testing & Definition of Done**:
  - Exhaustive Vitest suites for Epley 1RM, warmup/cardio exclusion, PR tie-breaking, muscle-group
    volume weighting across week boundaries, 7-day rolling bodyweight average, and `× BW` relative
    strength ratio calculations.
  - Playwright E2E tests verifying empty, single-entry, and multi-week SVG charts on Desktop Chrome
    and Mobile Safari.

### Milestone 7: Gym-Floor Resilience, PWA & Data Portability (`feat/polish-portability`) — _Phase 3_

**Goal**: Harden Gym Tracker for real-world gym conditions and validate long-term database
portability and security.

#### Vertical-Slice Deliverables

- **Mobile PWA Ergonomics**:
  - Add `manifest.webmanifest` and app icons for iOS Safari / Android "Add to Home Screen" launch.
  - Optional Screen Wake Lock during active workouts (progressive enhancement) and subtle rest-timer
    audio/vibration cue toggle in `/settings`.
- **Flaky Gym Reception Resilience**:
  - Local draft buffer (`localStorage`) + automatic retry queue for set and cardio saves during poor
    gym signal drops, with a clear `"Saved"` / `"Syncing"` / `"Offline (queued)"` indicator.
- **Data Portability & Backup Drill**:
  - One-click **Export Workout, Cardio & Bodyweight Data (JSON & CSV)** inside `/settings`.
  - Document and verify a `aws amplifygen3 db dump` backup and local restore drill.
- **Security & Quality Audit**:
  - Run `aws amplifygen3 db lint` and verify RLS isolation on every table in `public`.
  - Audit CSP/security headers, OAuth minimal scopes, and Playwright accessibility checks across all
    routes.
