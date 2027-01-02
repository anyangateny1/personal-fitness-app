# Logical Data Model

This document defines the logical Entity-Relationship Diagram (ERD), core domain invariants, and
relational trade-offs for **Gym Tracker** prior to writing physical PostgreSQL 17 migrations
(`migrations/*.sql`).

## 1. Entity-Relationship Diagram

Every user-owned entity carries a `user_id` foreign key referencing Amplify Gen 3's managed
`auth."user"(id)` table (omitted as a separate node below to avoid radial clutter). Only
`muscle_group` is a shared, migration-seeded reference table.

```mermaid
erDiagram
    user_preference {
        text user_id PK
        text weight_unit
        text distance_unit
        text effort_scale
        int default_rest_seconds
        numeric barbell_weight_kg
    }

    bodyweight_log {
        uuid id PK
        text user_id FK
        date logged_date
        numeric weight_kg
        text notes
    }

    muscle_group {
        uuid id PK
        text slug UK
        text name
    }

    exercise {
        uuid id PK
        text user_id FK
        text name
        text exercise_type
        text equipment
        text load_type
        text setup_notes
        bool is_archived
    }

    exercise_muscle_group {
        uuid exercise_id PK,FK
        uuid muscle_group_id PK,FK
        text role
        numeric volume_weight
    }

    program {
        uuid id PK
        text user_id FK
        text name
        bool is_active
    }

    program_day {
        uuid id PK
        uuid program_id FK
        text name
        int sort_order
    }

    program_progression {
        uuid id PK
        uuid program_id FK
        uuid exercise_id FK
        text tier
        text rule_type
        int current_stage
        numeric current_load_kg
        numeric increment_kg
        int consecutive_failures
        int deload_after_failures
        numeric deload_percent
    }

    program_day_exercise {
        uuid id PK
        uuid program_day_id FK
        uuid exercise_id FK
        uuid progression_id FK
        int sort_order
        int superset_group
        int target_sets
        int target_reps
        int target_reps_max
        bool is_amrap
        int rest_seconds
    }

    workout_session {
        uuid id PK
        text user_id FK
        uuid program_day_id FK
        text title
        date performed_on
        bool is_completed
        timestamptz completed_at
        text notes
    }

    workout_exercise {
        uuid id PK
        uuid workout_session_id FK
        uuid exercise_id FK
        uuid progression_id FK
        int sort_order
        int superset_group
        text notes
    }

    workout_set {
        uuid id PK
        uuid workout_exercise_id FK
        int set_number
        text set_type
        int reps
        numeric load_kg
        numeric rpe
        bool is_completed
        timestamptz completed_at
    }

    workout_cardio_log {
        uuid workout_exercise_id PK,FK
        int duration_seconds
        numeric incline_percent
        numeric resistance_level
        numeric distance_km
        int calories
        int avg_heart_rate
        bool is_completed
    }

    exercise ||--o{ exercise_muscle_group : "targets"
    muscle_group ||--o{ exercise_muscle_group : "targeted by"

    program ||--o{ program_day : "contains"
    program ||--o{ program_progression : "tracks"
    program_day ||--o{ program_day_exercise : "prescribes"
    exercise ||--o{ program_day_exercise : "scheduled in"
    exercise ||--o{ program_progression : "progressed by"
    program_progression |o--o{ program_day_exercise : "guides"

    program_day |o--o{ workout_session : "instantiates"
    workout_session ||--o{ workout_exercise : "includes"
    exercise ||--o{ workout_exercise : "performed as"
    program_progression |o--o{ workout_exercise : "advances"
    workout_exercise ||--o{ workout_set : "records strength"
    workout_exercise ||--o| workout_cardio_log : "records cardio"
```

## 2. Key Design Decisions & Trade-Offs

### Separate `program_progression` Track

Progression state (`current_load_kg`, `current_stage`, `increment_kg`, `consecutive_failures`,
`deload_after_failures`, `deload_percent`) lives in `program_progression` rather than directly on
`program_day_exercise` or `(program, exercise)`:

- **Custom routines (Double Progression & Linear)**: Supports rep-range Double Progression
  (`target_reps` to `target_reps_max`) and fixed-rep Linear progression with configurable increments
  and deloads per routine exercise.
- **StrongLifts 5x5**: Squat appears on both Day A and Day B and shares **one** progression row
  (`(program_id, exercise_id, tier = null)`), so advancing Squat on Day A immediately updates Day
  B's target load.
- **GZCLP**: Bench Press appears as T1 on Day B1 (heavy 5×3+) and T2 on Day A2 (volume 3×10), using
  **two separate** progression rows (`tier = 'T1'` vs. `tier = 'T2'`) that progress independently.
- **Freestyle, cardio, & today-only swapped slots**: Leave `progression_id` nullable so freestyle
  lifts, cardio entries, and today-only exercise swaps never mutate saved routine progression.

### Templates Decoupled from Historical Logs

- `workout_session.title` stores a snapshot of the session name, `performed_on` records the workout
  date (without session stopwatch or duration tracking), and `workout_session.program_day_id` uses
  `ON DELETE SET NULL`. Editing or deleting a routine never mutates historical workouts.
- `exercise` uses soft archiving (`is_archived = true`) with `ON DELETE RESTRICT` from
  `workout_exercise` so past logs always preserve their exercise identity, setup notes, and
  muscle-group mappings.

### Strength Sets vs. Cardio Entries

- `exercise.exercise_type` distinguishes `'strength'` from `'cardio'` so cardio modalities (e.g.
  incline treadmill walking, Stairmaster) live in the same catalogue, can be mixed into any strength
  workout or logged standalone, and surface "Last Time" history inline.
- Keeping cardio fields (`duration_seconds`, `incline_percent`, `resistance_level`, `distance_km`,
  `calories`, `avg_heart_rate`) in a dedicated `workout_cardio_log` child table keeps `workout_set`
  strictly typed for strength sets without nullable cardio columns.

### Canonical Units, Effort Scale & Set Classification

- All stored weights (`load_kg`, `current_load_kg`, `increment_kg`, `barbell_weight_kg`,
  `bodyweight_log.weight_kg`) use **kilograms** (`numeric`), and stored cardio distances
  (`distance_km`) use **kilometres** (`numeric`). Display unit conversion (`kg` ↔ `lb`, `km` ↔ `mi`)
  happens purely in the UI based on `user_preference`.
- Perceived effort is stored canonically in `workout_set.rpe` (`1.0`–`10.0`) and displayed/entered
  as either **RPE** or **RIR** (`RIR = 10 - RPE`) according to `user_preference.effort_scale`.
- `workout_set.set_type` distinguishes `warmup`, `working`, `amrap`, `drop`, and `rest_pause` sets
  so volume analytics and estimated 1RM ignore warm-ups while progression rules inspect working and
  AMRAP sets.
- `superset_group` on `program_day_exercise` and `workout_exercise` pairs alternating exercises
  (e.g. `A1`/`A2`) cleanly in both templates and active sessions.

### No Premature Analytics Tables

- Estimated 1RM, personal records (PRs), weekly muscle-group training volume, 7-day smoothed
  bodyweight trends, and relative strength ratios (`× BW`) are derived on read from `workout_set`,
  `exercise_muscle_group` (using `volume_weight`, e.g. `1.0` primary / `0.5` secondary), and
  `bodyweight_log` via PostgreSQL queries and pure TypeScript domain functions.

## 3. Domain Invariants & Deletion Rules

| Entity                  | Key Constraints & Invariants                                                                                                                                                             | Deletion Behaviour                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `user_preference`       | `weight_unit IN ('kg', 'lb')`, `distance_unit IN ('km', 'mi')`, `effort_scale IN ('rpe', 'rir')`, `default_rest_seconds >= 0`, `barbell_weight_kg > 0`                                   | `CASCADE` from `auth."user"`                                         |
| `bodyweight_log`        | Unique `(user_id, logged_date)`; `weight_kg > 0`                                                                                                                                         | `CASCADE` from `auth."user"`                                         |
| `muscle_group`          | Unique `slug`; seeded via SQL migrations                                                                                                                                                 | Protected reference rows (`RESTRICT`)                                |
| `exercise`              | Unique `(user_id, lower(name))`; `exercise_type IN ('strength', 'cardio')`; `load_type IN ('weighted', 'bodyweight', 'assisted')` when strength, `NULL` when cardio                      | Soft-archive via `is_archived`; `RESTRICT` if referenced by workouts |
| `exercise_muscle_group` | `role IN ('primary', 'secondary')`; `volume_weight > 0 AND volume_weight <= 1.0`                                                                                                         | `CASCADE` from `exercise`                                            |
| `program`               | Unique `(user_id, lower(name))`; at most one `is_active = true` per user (partial unique index)                                                                                          | `CASCADE` to `program_day`, `program_day_exercise`, progressions     |
| `program_day`           | Unique `(program_id, sort_order)`                                                                                                                                                        | `CASCADE` from `program`; `SET NULL` on `workout_session`            |
| `program_progression`   | Unique `(program_id, exercise_id, coalesce(tier, ''))`; `current_load_kg >= 0`, `increment_kg >= 0`, `current_stage > 0`, `consecutive_failures >= 0`, `deload_percent BETWEEN 0 AND 50` | `CASCADE` from `program`; `SET NULL` on `workout_exercise`           |
| `program_day_exercise`  | Unique `(program_day_id, sort_order)`; nullable `target_sets > 0`, `target_reps > 0`, `target_reps_max >= target_reps`, `rest_seconds >= 0`                                              | `CASCADE` from `program_day`                                         |
| `workout_session`       | `performed_on` not null; `is_completed = false` implies `completed_at IS NULL`                                                                                                           | `CASCADE` to `workout_exercise`, `workout_set`, `workout_cardio_log` |
| `workout_exercise`      | Unique `(workout_session_id, sort_order)`                                                                                                                                                | `CASCADE` from `workout_session`                                     |
| `workout_set`           | Unique `(workout_exercise_id, set_number)`; `set_type IN ('warmup', 'working', 'amrap', 'drop', 'rest_pause')`; `reps >= 0`, `load_kg >= 0`, `rpe BETWEEN 1.0 AND 10.0`                  | `CASCADE` from `workout_exercise`                                    |
| `workout_cardio_log`    | `duration_seconds > 0`; `incline_percent BETWEEN 0 AND 100`; `resistance_level >= 0`; `distance_km >= 0`; `calories >= 0`; `avg_heart_rate BETWEEN 30 AND 250`                           | `CASCADE` from `workout_exercise`                                    |

## 4. Row-Level Security (RLS) Strategy

- Enable `ROW LEVEL SECURITY` on **every** table in `public`.
- `muscle_group`: `SELECT` allowed for authenticated users; writes blocked for application roles.
- Root user-owned tables (`user_preference`, `bodyweight_log`, `exercise`, `program`,
  `workout_session`): enforce `user_id = auth.uid()` on `SELECT`, `INSERT`, `UPDATE`, and `DELETE`.
- Child tables (`exercise_muscle_group`, `program_day`, `program_progression`,
  `program_day_exercise`, `workout_exercise`, `workout_set`, `workout_cardio_log`): carry a
  denormalised `user_id` defaulting to `auth.uid()` for simple, uniform, index-friendly RLS policies
  without parent-join subqueries.
