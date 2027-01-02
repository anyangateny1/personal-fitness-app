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
        int default_rest_seconds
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
        text equipment
        text load_type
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
    }

    program_day_exercise {
        uuid id PK
        uuid program_day_id FK
        uuid exercise_id FK
        uuid progression_id FK
        int sort_order
        int target_sets
        int target_reps
        bool is_amrap
        int rest_seconds
    }

    workout_session {
        uuid id PK
        text user_id FK
        uuid program_day_id FK
        text title
        timestamptz started_at
        timestamptz completed_at
        text notes
    }

    workout_exercise {
        uuid id PK
        uuid workout_session_id FK
        uuid exercise_id FK
        uuid progression_id FK
        int sort_order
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
    workout_exercise ||--o{ workout_set : "records"
```

## 2. Key Design Decisions & Trade-Offs

### Separate `program_progression` Track

Progression state (`current_load_kg`, `current_stage`, `increment_kg`) lives in
`program_progression` rather than directly on `program_day_exercise` or `(program, exercise)`:

- **StrongLifts 5x5**: Squat appears on both Day A and Day B and shares **one** progression row
  (`(program_id, exercise_id, tier = null)`), so advancing Squat on Day A immediately updates Day
  B's target load.
- **GZCLP**: Bench Press appears as T1 on Day B1 (heavy 5×3+) and T2 on Day A2 (volume 3×10), using
  **two separate** progression rows (`tier = 'T1'` vs. `tier = 'T2'`) that progress independently.
- **Accessory / freestyle slots**: Leave `progression_id` nullable when a slot does not follow
  automated progression.

### Templates Decoupled from Historical Logs

- `workout_session.title` stores a snapshot of the session name at start time, and
  `workout_session.program_day_id` uses `ON DELETE SET NULL`. Editing or deleting a program template
  never mutates historical workouts.
- `exercise` uses soft archiving (`is_archived = true`) with `ON DELETE RESTRICT` from
  `workout_exercise` so past sets always preserve their exercise identity and muscle-group mappings.

### Canonical Units & Set Classification

- All stored weights (`load_kg`, `current_load_kg`, `increment_kg`) use **kilograms** (`numeric`).
  Display unit conversion (`kg` ↔ `lb`) happens purely in the UI based on
  `user_preference.weight_unit`.
- `workout_set.set_type` distinguishes `warmup`, `working`, `amrap`, and `drop` sets so volume
  analytics and estimated 1RM ignore warm-ups while GZCLP rules can inspect the AMRAP set.

### No Premature Analytics Tables

- Estimated 1RM, personal records (PRs), and weekly muscle-group training volume are derived on read
  from `workout_set` + `exercise_muscle_group` (using `volume_weight`, e.g. `1.0` primary / `0.5`
  secondary) via PostgreSQL queries and pure TypeScript domain functions.

## 3. Domain Invariants & Deletion Rules

| Entity                  | Key Constraints & Invariants                                                                                             | Deletion Behaviour                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `user_preference`       | `weight_unit IN ('kg', 'lb')`, `default_rest_seconds >= 0`                                                               | `CASCADE` from `auth."user"`                                         |
| `muscle_group`          | Unique `slug`; seeded via SQL migrations                                                                                 | Protected reference rows (`RESTRICT`)                                |
| `exercise`              | Unique `(user_id, lower(name))`; `load_type IN ('weighted', 'bodyweight', 'assisted')`                                   | Soft-archive via `is_archived`; `RESTRICT` if referenced by workouts |
| `exercise_muscle_group` | `role IN ('primary', 'secondary')`; `volume_weight > 0 AND volume_weight <= 1.0`                                         | `CASCADE` from `exercise`                                            |
| `program`               | Unique `(user_id, lower(name))`; at most one `is_active = true` per user (partial unique index)                          | `CASCADE` to `program_day`, `program_day_exercise`, progressions     |
| `program_day`           | Unique `(program_id, sort_order)`                                                                                        | `CASCADE` from `program`; `SET NULL` on `workout_session`            |
| `program_progression`   | Unique `(program_id, exercise_id, coalesce(tier, ''))`; `current_load_kg >= 0`, `increment_kg >= 0`, `current_stage > 0` | `CASCADE` from `program`; `SET NULL` on `workout_exercise`           |
| `program_day_exercise`  | Unique `(program_day_id, sort_order)`; `target_sets > 0`, `target_reps > 0`, `rest_seconds >= 0`                         | `CASCADE` from `program_day`                                         |
| `workout_session`       | `completed_at IS NULL OR completed_at >= started_at`                                                                     | `CASCADE` to `workout_exercise` and `workout_set`                    |
| `workout_exercise`      | Unique `(workout_session_id, sort_order)`                                                                                | `CASCADE` from `workout_session`                                     |
| `workout_set`           | Unique `(workout_exercise_id, set_number)`; `reps >= 0`, `load_kg >= 0`, `rpe BETWEEN 1.0 AND 10.0`                      | `CASCADE` from `workout_exercise`                                    |

## 4. Row-Level Security (RLS) Strategy

- Enable `ROW LEVEL SECURITY` on **every** table in `public`.
- `muscle_group`: `SELECT` allowed for authenticated users; writes blocked for application roles.
- Root user-owned tables (`user_preference`, `exercise`, `program`, `workout_session`): enforce
  `user_id = auth.uid()` on `SELECT`, `INSERT`, `UPDATE`, and `DELETE`.
- Child tables (`exercise_muscle_group`, `program_day`, `program_progression`,
  `program_day_exercise`, `workout_exercise`, `workout_set`): either carry a denormalised `user_id`
  defaulting to `auth.uid()` (fastest, index-friendly RLS without subqueries) or check parent
  ownership via `EXISTS`. Carrying `user_id` on child tables as well is recommended in physical
  migrations for simple, uniform RLS policies and fast query plans.
