# Architecture

This document describes the application architecture, frontend structure, modeling conventions, and
planned AWS Amplify Gen 3 backend and hosting strategy for **Gym Tracker**.

> **Status**: Repository foundation only. No AWS infrastructure has been provisioned, no deployments
> are configured, and no workout features have been implemented yet.

## 1. Architecture & Data Modeling Conventions

During design phases and feature milestones, architecture and schema decisions are documented using
a consistent, version-controlled set of diagrams and source files:

| Layer                        | Notation / Format                                                                                   | Location                                                                  | Purpose                                                                                                          |
| ---------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **System Architecture (C4)** | **C4 Model** (Context, Container, Component, and Sequence diagrams) in **PlantUML** (`C4-PlantUML`) | `docs/architecture/diagrams/*.puml`                                       | Captures system boundaries, AWS containers, frontend modules, and key runtime interaction flows.                 |
| **Logical Data Model**       | **Entity-Relationship Diagram** (Crow's Foot notation) in **Mermaid `erDiagram`**                   | `docs/architecture/data-model.md` _(planned for schema design milestone)_ | Captures entities, relationships, cardinalities, primary/foreign keys, and domain invariants.                    |
| **Physical Database Schema** | **PostgreSQL 17 SQL migrations** (source of truth)                                                  | `migrations/*.sql` _(planned for backend milestone)_                      | Defines exact Postgres types, `CHECK` constraints, indexes, foreign keys, and Row-Level Security (RLS) policies. |
| **Major Decisions**          | **Architecture Decision Records (ADRs)**                                                            | `docs/decisions/*.md`                                                     | Records technology choices, trade-offs, and alternatives considered.                                             |

## 2. C4 Architecture Diagrams

The current foundation and planned AWS Amplify Gen 3 target architecture are modeled in PlantUML C4
diagrams under `docs/architecture/diagrams/`:

- **Level 1 — System Context**: [c4-context.puml](./diagrams/c4-context.puml) — Owner interacting
  with Gym Tracker and Google Identity.
- **Level 2 — Containers**: [c4-container.puml](./diagrams/c4-container.puml) — Web Application
  (Next.js), Auth Service (Managed Better Auth), Data API (PostgREST), and Database (PostgreSQL 17)
  inside the Gym Tracker boundary.
- **Level 3 — Web Application Components**:
  [c4-component-web-app.puml](./diagrams/c4-component-web-app.puml) — App Shell & Routes, Auth
  Module, vertical domain features (`Workouts`, `Programs`, `Exercises`, `Analytics`), and thin
  `Data Client` inside the Web Application container.
- **Dynamic / Sequence Flows (Container Level)**:
  - [seq-sign-in.puml](./diagrams/seq-sign-in.puml) — Single-user Google OAuth sign-in, allowlist
    check, and session persistence.
  - [seq-log-workout.puml](./diagrams/seq-log-workout.puml) — Active workout logging, per-set
    persistence, and session completion with progression targets.
  - [seq-manage-programs.puml](./diagrams/seq-manage-programs.puml) — Authoring exercises and
    program templates without altering historical workout logs.
  - [seq-view-analytics.puml](./diagrams/seq-view-analytics.puml) — RLS-scoped workout history read
    and pure domain calculations (1RM, PRs, muscle-group volume).

## 3. Frontend Architecture

The frontend uses a **feature-based structure** inside `src/` so domain code stays modular and easy
to navigate:

- `src/app/` — Next.js App Router routes, root layout, viewport metadata, theme provider, and global
  Tailwind v4 stylesheet.
- `src/components/ui/` — Reusable, accessible UI primitives generated via shadcn/ui (backed by Radix
  UI).
- `src/components/layout/` — Shared responsive application chrome (`AppShell`, `ThemeProvider`,
  `ThemeToggle`, and future mobile/desktop navigation).
- `src/features/` — Isolated domain modules (no cross-feature deep imports):
  - `workouts/` — Workout sessions, logged sets, rest timing.
  - `exercises/` — Exercise definitions, equipment, muscle-group mappings.
  - `programs/` — Structured programs (GZCLP, StrongLifts 5x5) and progressive overload rules.
  - `analytics/` — Strength trends, personal records, estimated 1RM, muscle-group volume.
- `src/lib/` — Shared utilities such as `cn` class merging and Zod-validated runtime environment
  config (`src/lib/env.ts`).
- `src/types/` — Shared cross-feature TypeScript types.

### Frontend Design Principles

1. **Mobile-first ergonomics**: Layouts, touch targets, and typography are designed for one-handed
   phone use in the gym and scale cleanly to tablet/desktop widths.
2. **System-aware theming**: Light and dark mode follow system preference by default using CSS
   variables and `next-themes`, with an explicit theme switcher.
3. **Pure domain modules**: Calculations (1RM, progression, volume) and Zod schemas live in pure
   TypeScript modules independent of React and AWS SDKs so they are straightforward to unit test
   with Vitest.

## 4. Planned AWS Amplify Gen 3 Architecture

Reference documentation:
[AWS Amplify User Guide](https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html)

### Why Amplify Gen 3 (and Not Gen 2)

Amplify Gen 3 (launched at AWS re:Invent 2026) replaces the older Gen 2
AppSync/DynamoDB/Cognito-first backend with a native relational full-stack platform:

- **Managed Serverless PostgreSQL 17** with standard SQL migrations (`migrations/`).
- **Managed Better Auth** natively wired to database authorisation.
- **PostgREST-compatible Data API** with generated TypeScript types.
- **Branch-isolated environments** that automatically provision isolated databases and auth pools
  per Git branch.

Workout tracking data—exercises, muscle groups, programs, sessions, sets, and historical
analytics—is naturally relational and benefits strongly from SQL aggregations, foreign keys, and
standard Postgres tooling.

### Target Region

- **Primary Region**: Asia Pacific (Sydney) — **`ap-southeast-2`**.
- **Availability**: Verified in AWS documentation as a supported region for AWS Amplify Gen 3
  (`amplifygen3`).

### Environments & Branching Strategy

| Git Branch                                   | Amplify Environment | Purpose                                                                                                 |
| -------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------- |
| `main`                                       | **Production**      | Live personal application, persistent production PostgreSQL 17 database and auth pool.                  |
| `feat/*`, `fix/*`, `chore/*`, `docs/*` (PRs) | **Preview**         | Ephemeral isolated preview deployment with an isolated PostgreSQL database branch and auth pool per PR. |

- Pull requests merge into `main` via **squash-and-merge** only after GitHub Actions CI passes.
- Amplify Gen 3 builds and executes Next.js SSR routes on **Node.js 24** (matching `.nvmrc` and CI).

### Required AWS & Local Tooling (Future Provisioning Milestone)

- **AWS CLI v2** with the `aws amplifygen3` command namespace:
  - Local backend lifecycle: `aws amplifygen3 local init --type fullstack`,
    `aws amplifygen3 local run`
  - Migrations & types: `aws amplifygen3 local migration create`,
    `aws amplifygen3 local migration apply`, `aws amplifygen3 local gen-types`
  - Database operations: `aws amplifygen3 db connect`, `aws amplifygen3 db query`,
    `aws amplifygen3 db dump`, `aws amplifygen3 db lint`
- **Docker**: Required locally to run the Amplify Gen 3 PostgreSQL 17 + auth stack on macOS.
- **AWS Account & IAM**: Dedicated least-privilege IAM role/profile (using AWS IAM Identity Center /
  SSO locally; never long-lived keys in the repository).

## 5. Authentication & Authorisation Strategy

### Managed Better Auth + Google OAuth

- **Provider**: Sign in with Google via Amplify Gen 3 Managed Better Auth.
- **Why Google OAuth**: Inherits Google's phishing-resistant MFA / Passkeys without requiring custom
  password storage, password resets, or custom MFA flows.
- **Minimal OAuth Scopes**: Request only `openid`, `email`, and `profile`. The application never
  requests access to Gmail, Drive, Calendar, or Google account controls.
- **Single-User Hardening**:
  1. Disable open public sign-up and restrict authentication to the single owner account (verified
     email / subject ID configured via AWS Amplify environment secrets).
  2. Store Google OAuth client secrets exclusively in AWS Amplify environment secrets—never in Git.
  3. Enforce authorisation at the database layer via PostgreSQL Row-Level Security (RLS) on every
     user-owned table using `auth.uid()`.

## 6. Data Strategy & Database Portability

Preserving **database portability** is an explicit architectural requirement:

1. **Logical ERD + Plain PostgreSQL 17 SQL Migrations**: Domain entities and relationships are
   modeled first in `docs/architecture/data-model.md` (`erDiagram`), then implemented as plain SQL
   migrations under `migrations/` with explicit types, constraints, indexes, and RLS policies.
2. **Domain Modeling Guidelines (Upcoming Schema Design)**:
   - Keep **program templates** separate from **performed workout logs** so template edits never
     alter training history.
   - Model **exercise-to-muscle-group** relationships as many-to-many with involvement weights
     (primary vs. secondary) to support volume analytics.
   - Store loads in a **single canonical unit** (e.g., kilograms) and handle unit conversion in the
     UI.
   - Derive single-user analytics (estimated 1RM, PRs, weekly volume) via SQL queries / pure
     TypeScript functions rather than premature denormalised tables.
3. **Thin Feature Data Layer**: Amplify Gen 3's PostgREST Data API client and generated types are
   encapsulated inside small data-access modules per feature (e.g.,
   `src/features/workouts/data.ts`), never scattered across React components or business logic.
4. **Pure Business Logic**: Progression algorithms, estimated 1RM formulas, and volume aggregations
   accept and return plain TypeScript domain objects validated by Zod—never raw database or SDK
   types.
5. **Clean Exit Path**: Because the schema is standard PostgreSQL 17 SQL and backups can be exported
   via `aws amplifygen3 db dump` (`pg_dump`), moving to any other managed PostgreSQL provider
   requires only swapping the thin data-access layer.
