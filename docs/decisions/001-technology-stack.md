# ADR 001: Technology Stack Selection

- **Status**: Accepted
- **Date**: 2027-01-02

## Context

Gym Tracker is a private, single-user personal gym tracking web application designed primarily for
mobile use in the gym, with full desktop support. It will evolve to support workout logging,
exercise libraries, structured programs (GZCLP, StrongLifts 5x5), progressive overload logic,
strength analytics, personal records, estimated 1RM, and muscle-group training volume.

We need a modern, well-documented, strongly typed, and maintainable technology foundation that works
smoothly for agentic development, preserves database portability, and aligns cleanly with AWS
hosting in Sydney (`ap-southeast-2`).

## Decisions

### 1. Frontend: Next.js (App Router) + React + TypeScript (Strict)

- **Choice**: Next.js 16 (App Router), React 19, TypeScript 6.0 with `"strict": true` plus
  additional compiler safety flags (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `noImplicitOverride`, `noFallthroughCasesInSwitch`, `noPropertyAccessFromIndexSignature`,
  `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`).
- **Rationale**:
  - Next.js App Router is a first-class target for AWS Amplify Gen 3 hosting and gives clean layout
    composition for mobile + desktop shells.
  - Extra strict TypeScript flags catch subtle `undefined` and index-access bugs early—especially
    valuable for workout set arrays, optional PR metrics, and progression calculations.
  - TypeScript 6.0 was selected over TypeScript 7.x to maintain clean peer dependency compatibility
    with `eslint-config-next` (`>=4.8.4 <6.1.0`) and `typescript-eslint`.
- **Alternatives Considered**:
  - _Vite + React Router SPA_: Simpler static hosting, but gives up built-in server rendering,
    server-side secret handling, and tight Next.js integration with Amplify Gen 3.
  - _Remix / React Router v7 framework mode_: Strong alternative, but smaller ecosystem alignment
    with shadcn/ui examples and Amplify Gen 3 documentation.

### 2. UI & Styling: Tailwind CSS v4 + shadcn/ui (Radix UI) + Lucide Icons

- **Choice**: Tailwind CSS v4, shadcn/ui configured with Radix UI primitives, Lucide icons, and
  `next-themes` for system-aware light + dark mode.
- **Rationale**:
  - Tailwind v4 offers CSS-first theming and fast builds with minimal config overhead.
  - shadcn/ui copies component code directly into `src/components/ui`, giving full ownership and
    zero black-box styling lock-in.
  - Radix UI primitives offer mature accessibility guarantees and extensive documentation.
  - Lucide provides consistent, lightweight SVG icons suited to fitness UI.
- **Alternatives Considered**:
  - _Material UI / Chakra UI_: Heavier runtime/styling layers and harder to customise cleanly with
    Tailwind v4.
  - _shadcn/ui with Base UI_: Promising newer alternative, but Radix UI currently has broader
    documentation and familiarity.

### 3. Cloud & Backend: AWS Amplify Gen 3 (`ap-southeast-2` Sydney)

- **Choice**: AWS Amplify Gen 3 with Managed Serverless PostgreSQL 17, Managed Better Auth (Google
  OAuth restricted to a single user), PostgREST-compatible Data API, and Amplify Hosting (Node.js 24
  runtime).
- **Rationale**:
  - Relational gym data (exercises, programs, workouts, sets, analytics) fits PostgreSQL natively.
  - Amplify Gen 3 manages PostgreSQL 17 via plain SQL migrations and PostgreSQL Row-Level Security
    (RLS), preserving full database portability.
  - Branch-based preview environments automatically provision isolated databases and auth pools per
    PR.
  - Managed Better Auth with minimal-scope Google OAuth (`openid`, `email`, `profile`) avoids
    building custom password/MFA flows while exposing zero Google account data to the app.
  - `ap-southeast-2` (Sydney) is officially supported by Amplify Gen 3, minimising latency in
    Australia.
- **Alternatives Considered**:
  - _AWS Amplify Gen 2 (AppSync + DynamoDB + Cognito)_: Older architecture; DynamoDB is awkward for
    ad-hoc relational analytics (volume by muscle group, exercise history aggregations), and
    Cognito + GraphQL transformers add unnecessary complexity compared to Gen 3's Postgres + Better
    Auth stack.
  - _Self-managed AWS ECS + RDS + Cognito_: Full control, but significantly higher operational
    overhead and baseline cost for a single-user personal app.
  - _Vercel + Supabase_: Comparable developer experience, but the project specifically targets AWS
    hosting in a single AWS account.

### 4. Validation, Linting, Formatting & Git Hooks

- **Choice**: Zod v4, ESLint 9 (`eslint-config-next` + `eslint-config-prettier`), Prettier v3
  (`prettier-plugin-tailwindcss`), Husky, `lint-staged`, and `commitlint`
  (`@commitlint/config-conventional` with 50/72 enforcement).
- **Rationale**:
  - Zod provides runtime safety at environment, form, and API boundaries with full TypeScript
    inference.
  - ESLint 9 satisfies all peer dependencies of `eslint-config-next` and `eslint-plugin-react`
    cleanly without overrides.
  - Local Git hooks (`pre-commit` + `commit-msg`) guarantee consistent formatting, linting, and
    Conventional Commits + 50/72 commit history across human and agentic workflows.
- **Alternatives Considered**:
  - _Biome_: Very fast all-in-one tool, but Next.js and Tailwind plugin ecosystems currently have
    broader first-class support with ESLint + Prettier.
  - _CI-only checks without local hooks_: Simpler, but catches formatting and commit-message
    mistakes later in the feedback loop.

### 5. Testing: Vitest + Testing Library & Playwright (Chromium + WebKit)

- **Choice**: Vitest v5 + Testing Library (`tests/unit/`) for unit/component testing; Playwright
  (`tests/e2e/`) targeting Desktop Chrome (Chromium) and Mobile Safari (WebKit / iPhone 15
  viewport), run locally and in GitHub Actions.
- **Rationale**:
  - Vitest is fast, ESM/TypeScript-native, and well-suited for pure domain logic tests (1RM
    formulas, progression rules, validation).
  - Playwright provides free WebKit emulation alongside Chromium, catching mobile Safari viewport
    and rendering issues before hitting a real phone.
- **Alternatives Considered**:
  - _Jest_: Slower TypeScript/ESM setup compared to Vitest.
  - _Cypress_: Heavier runner and no free built-in WebKit engine parity with Playwright.

### 6. Runtime Alignment: Node.js 24 (`.nvmrc`) & Docker for Local Backend

- **Choice**: Pin Node 24 in `.nvmrc` and GitHub Actions (with `engines.node: ">=24.0.0"`), run
  Next.js natively on macOS during local development, and use Docker for future
  `aws amplifygen3 local run`.
- **Rationale**:
  - Matches AWS Amplify Gen 3's Node.js 24 SSR runtime in CI while allowing local development on
    Node 24 or Node 26 Active LTS without friction.
  - Native `npm run dev` avoids macOS Docker filesystem overhead while Docker cleanly isolates local
    PostgreSQL and auth containers.

## Consequences

- Every dependency is verified against current peer requirements with zero `--legacy-peer-deps`
  workarounds.
- The codebase stays portable: standard PostgreSQL SQL migrations + thin feature data wrappers
  ensure AWS lock-in remains low.
- Contributors and AI agents follow clear, automated guardrails from commit one.
