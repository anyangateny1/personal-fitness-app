# AGENTS.md

Guidance for AI coding agents and contributors working on **Gym Tracker**.

## 1. Project Overview

**Gym Tracker** is a private, single-user personal gym tracking web application designed
mobile-first (for use in the gym) with full desktop support.

Planned future capabilities (do **not** implement until explicitly scoped in a milestone):

- Workout logging (sessions, sets, reps, load, RPE/notes, rest timers)
- Exercise management (library, equipment, muscle groups)
- Structured training programs (e.g., GZCLP, StrongLifts 5x5)
- Progressive overload rules and recommendations
- Strength analytics, personal records (PRs), and estimated 1RM
- Muscle-group training volume tracking

## 2. Technology Stack

- **Framework**: Next.js (App Router) + React
- **Language**: TypeScript (strict mode + extra compiler safety flags)
- **Styling & UI**: Tailwind CSS v4, shadcn/ui (Radix UI primitives), Lucide icons, `next-themes`
- **Validation**: Zod
- **Quality & Formatting**: ESLint, Prettier (`prettier-plugin-tailwindcss`), Husky, `lint-staged`,
  `commitlint`
- **Testing**: Vitest + Testing Library (`tests/unit/`), Playwright (`tests/e2e/`, Desktop Chrome +
  Mobile Safari WebKit)
- **Package Manager**: npm (Node.js 24 pinned in `.nvmrc` to match AWS Amplify Gen 3 runtime;
  `>=24.0.0` supported locally)
- **Planned Cloud / Backend**: AWS Amplify Gen 3 (`ap-southeast-2` Sydney), Managed PostgreSQL 17,
  Managed Better Auth (Google OAuth, single-user restricted), Amplify Hosting

## 3. Git, Branching & Commit Rules

### Branching Strategy

- `main` is the **production** branch and must stay deployable at all times.
- **Create a short-lived branch off `main` for every piece of work** before making commits. If you
  are currently on `main` and asked to implement or commit work, switch to a new branch first:
  - `feat/<short-kebab-name>` — New feature or milestone work
  - `fix/<short-kebab-name>` — Bug fix
  - `chore/<short-kebab-name>` — Tooling, config, CI, or dependency maintenance
  - `docs/<short-kebab-name>` — Documentation, C4 diagrams, or ADRs
  - `refactor/<short-kebab-name>` — Refactoring without behaviour changes
  - `test/<short-kebab-name>` — Test additions or improvements
- Feature branches map to Pull Requests (and future Amplify Gen 3 preview environments) and merge
  into `main` via **squash-and-merge** once CI passes.

### Agent Git Guardrails

- **Always work on a dedicated branch**, never commit or push directly to `main`.
- **Never** commit `.env`, `.env.local`, AWS credentials, OAuth secrets, API keys, or tokens.
- **Only** push or create pull requests when explicitly requested by the user.
- Keep commits small, focused, and atomic.
- **Fold review fixes into original commits.** When responding to review comments on a feature
  branch, amend or fold changes back into the relevant original commit(s) (e.g., via
  `git commit --fixup` and autosquash rebase) rather than adding separate follow-up fixup commits.
- Always run `npm run lint`, `npm run format:check`, `npm run typecheck`, and `npm run test:blind`
  before committing.

### Commit Message Rules (Enforced by `commit-msg` Hook)

Every commit message MUST follow **Conventional Commits** combined with **Chris Beams' Seven Rules
of a Great Git Commit Message** (including the **50/72 rule**):

1. **Format**: `<type>(<optional-scope>): <imperative subject>`
   - Common types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `style`, `perf`, `ci`,
     `build`
2. **Limit the subject line (entire first line) to 50 characters** (`header-max-length: 50`).
3. **Separate subject from body with a blank line** (when a body is included).
4. **Do not end the subject line with a period.**
5. **Use the imperative mood** in the subject line (e.g., `feat(workouts): add set logger`, not
   `added set logger` or `adds set logger`).
6. **Default to subject-only commits** — most commits do not need a body. Omit the body unless
   non-obvious context or rationale cannot be inferred from the subject line and diff.
7. **When a body is genuinely needed**, keep it as brief as possible, wrap lines at **72
   characters** (`body-max-line-length: 72`), and state only the essential _what_ and _why_.

Example valid commits:

```text
chore(deps): bump vitest to 5.1.2
```

```text
feat(programs): add GZCLP progression calculator

Implement pure progression rules for T1, T2, and T3 lifts so
workout targets stay deterministic and easy to unit test.
```

## 4. Repository Conventions

```text
CONTRIBUTING.md          # Local setup, scripts, testing, and Git workflow
src/
  app/                   # Next.js App Router pages, layouts, metadata, global CSS
  components/
    ui/                  # Reusable shadcn/ui (Radix UI) primitives
    layout/              # Application shell, responsive navigation, theme controls
  features/              # Isolated domain features (no cross-feature deep imports)
    workouts/
    exercises/
    programs/
    analytics/
  lib/                   # Shared utilities (env validation, cn helper, pure helpers)
  types/                 # Shared TypeScript types across features
tests/
  AGENTS.md              # Scoped testing rules and conventions
  setup.ts               # Shared Vitest setup
  unit/                  # Unit and component tests (Vitest + Testing Library)
  e2e/                   # End-to-end browser tests (Playwright)
docs/
  architecture/
    AGENTS.md            # Scoped C4, ERD, SQL migration, and architecture rules
    architecture.md      # System architecture and AWS Amplify Gen 3 plan
    data-model.md        # Logical data model (Mermaid ERD) and domain invariants
    c4/                  # Static C4-PlantUML (.puml) context, container, and component diagrams
    sequences/           # Runtime C4-PlantUML (.puml) use-case sequence diagrams
  decisions/             # Architecture Decision Records (ADRs)
```

- Keep feature-specific components, schemas, data access, and domain logic inside
  `src/features/<feature>/`.
- Place all automated tests under `tests/` (`tests/unit/` and `tests/e2e/`).
- Use the `@/*` path alias for imports from `src/`.

## 5. Coding Standards & Development Principles

- **Use Australian English only.** Write all documentation, UI copy, comments, commit messages, and
  domain copy in Australian English (e.g., `initialise`, `colour`, `behaviour`, `authorisation`,
  `optimise`, `customise`). Only use US spellings where external language, CSS, or library APIs
  mandate them (e.g., `themeColor`, `transition-colors`).
- **Wrap Markdown and text documents at 100 characters** (enforced by Prettier
  `proseWrap: "always"`).
- **Prefer simple, maintainable implementations.** Avoid clever code and premature optimisation.
- **Avoid unnecessary abstractions.** Introduce an abstraction only when duplication or decoupling
  genuinely calls for it.
- **Keep features modular.** Features should expose a clear boundary and avoid reaching into another
  feature's internal files.
- **Avoid duplicated business logic.** Centralise domain calculations (e.g., 1RM formulas, volume
  math, progression rules) in pure functions.
- **Strict TypeScript everywhere.** Never bypass strict checks with `any`, `@ts-ignore`, or unsafe
  type assertions. Handle `undefined` explicitly (`noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`).
- **Write idiomatic TSDoc (`/** ... */`) on exported logic.** Every exported function, class, and
  method in `src/lib/**/*.ts` and `src/features/**/*.ts` must have a concise TSDoc summary
  explaining its purpose and invariants (enforced by `eslint-plugin-jsdoc`). Omit redundant `{type}`
  annotations (TypeScript signatures own the types), and add `@param`, `@returns`, or `@throws` only
  when they clarify non-obvious behaviour or units.
- **Validate boundaries with Zod.** Parse environment variables, form inputs, and external API
  responses through Zod schemas.
- **Mobile-first UI.** Design layouts and touch targets for phones first, then enhance cleanly for
  larger desktop screens.

## 6. Related Guides

- **Local setup, prerequisites & scripts**: Read [CONTRIBUTING.md](CONTRIBUTING.md).
- **Architecture, C4 diagrams, ERDs & database portability**: Read
  [docs/architecture/AGENTS.md](docs/architecture/AGENTS.md).
- **Testing standards, Red/Green TDD workflow & verification**: Read
  [tests/AGENTS.md](tests/AGENTS.md) and
  [docs/decisions/002-locked-tdd-guard.md](docs/decisions/002-locked-tdd-guard.md).

## 7. Security Requirements

- **Never hardcode or commit secrets**, credentials, API keys, or `.env` files.
- Use `.env.example` for safe placeholder documentation only.
- Enforce single-user protection in depth when auth and database are introduced:
  - Minimal Google OAuth scopes (`openid`, `email`, `profile`) only.
  - Public registration disabled / restricted to the single owner account.
  - PostgreSQL Row-Level Security (RLS) policies enforcing `auth.uid()` on every user-owned table.
- Validate all inputs with Zod and avoid `dangerouslySetInnerHTML` or unvalidated redirects.

## 8. Dependency Policy

- **Do not introduce dependencies without a clear, justified reason.**
- **Always consult official documentation first** before adding or upgrading a library or platform
  tool.
- Verify peer dependency compatibility with the installed Next.js, React, TypeScript, and ESLint
  versions before installing.
- Prefer built-in web/Node/TypeScript capabilities over small utility packages.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your
training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's
directory; in monorepos the `next` package may not be visible from the repo root) before writing any
code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at
`node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates
the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build`
are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while
respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
