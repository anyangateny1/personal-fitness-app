# Gym Tracker

A private, single-user personal gym tracking web application built mobile-first with desktop
support.

> **Current status**: Repository foundation initialised. Workout logging, exercise management,
> training programs, analytics, and AWS infrastructure provisioning are intentionally deferred to
> upcoming milestones.

## Planned Capabilities

- Workout logging (sessions, sets, reps, load, rest timers)
- Exercise library and muscle-group mappings
- Structured training programs (e.g., GZCLP, StrongLifts 5x5)
- Progressive overload tracking
- Strength analytics, personal records (PRs), and estimated 1RM
- Muscle-group training volume

## Technology Stack

- **Frontend**: Next.js (App Router), React, TypeScript (strict mode), Tailwind CSS v4, shadcn/ui
  (Radix UI), Lucide icons, `next-themes`
- **Validation & Quality**: Zod, ESLint, Prettier (`prettier-plugin-tailwindcss`), Husky,
  `lint-staged`, `commitlint`
- **Testing**: Vitest + Testing Library (`tests/unit/`), Playwright (`tests/e2e/`, Desktop Chrome +
  Mobile Safari WebKit)
- **Planned Cloud / Backend**: AWS Amplify Gen 3 (`ap-southeast-2` Sydney), Managed PostgreSQL 17,
  Managed Better Auth (Google OAuth), Amplify Hosting
- **Package Management**: npm (Node.js `>=24.0.0`; Node 24 pinned in `.nvmrc` to match Amplify Gen 3
  runtime)

## Local Development

```bash
# 1. Install dependencies (and set up Git hooks)
npm install

# 2. Install Playwright browsers (Chromium & WebKit)
npx playwright install chromium webkit

# 3. Start the development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). No AWS credentials or `.env` secrets are
required to run the application locally.

## Available Scripts

| Script                 | Purpose                                                   |
| ---------------------- | --------------------------------------------------------- |
| `npm run dev`          | Start the Next.js development server                      |
| `npm run build`        | Create an optimised production build                      |
| `npm run start`        | Serve the production build locally                        |
| `npm run lint`         | Run ESLint checks                                         |
| `npm run format`       | Format codebase with Prettier                             |
| `npm run format:check` | Check formatting without modifying files                  |
| `npm run typecheck`    | Run strict TypeScript typechecking                        |
| `npm test`             | Run Vitest unit and component tests                       |
| `npm run test:watch`   | Run Vitest in watch mode                                  |
| `npm run test:e2e`     | Run Playwright E2E tests (Desktop Chrome & Mobile Safari) |

## Project Structure

```text
CONTRIBUTING.md          # Development setup, testing, and Git workflow
AGENTS.md                # AI agent & contributor instructions
src/
  app/                   # Next.js App Router pages, layouts, and global CSS
  components/
    ui/                  # shadcn/ui (Radix UI) components
    layout/              # Application layout & theme controls
  features/              # Isolated domain modules (workouts, exercises, programs, analytics)
  lib/                   # Shared utilities and Zod environment validation
  types/                 # Shared TypeScript types
tests/
  unit/                  # Vitest unit and component tests
  e2e/                   # Playwright E2E tests
docs/
  architecture/          # Architecture docs and C4 PlantUML (.puml) diagrams
  decisions/             # Architecture Decision Records (ADRs)
```

## Documentation

- [AGENTS.md](./AGENTS.md) — Agent & contributor workflow, branching strategy, commit conventions,
  coding standards, and security rules
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Prerequisites, local development setup, testing,
  formatting, and Git hooks
- [Architecture](./docs/architecture/architecture.md) — C4 diagrams (`.puml`), frontend layout,
  planned AWS Amplify Gen 3 architecture, auth, and database portability
- [ADR 001: Technology Stack](./docs/decisions/001-technology-stack.md) — Technology decisions and
  alternatives considered
