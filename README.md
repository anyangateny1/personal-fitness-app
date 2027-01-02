# Gym Tracker

A private, single-user personal gym tracking web application built mobile-first with desktop
support.

Built with Next.js (App Router), React, TypeScript, Tailwind CSS v4, shadcn/ui, Zod, Vitest, and
Playwright, targeting AWS Amplify Gen 3 (`ap-southeast-2`) with Managed PostgreSQL 17 and Better
Auth. See [AGENTS.md](./AGENTS.md#2-technology-stack) and
[ADR 001](./docs/decisions/001-technology-stack.md) for stack details.

> **Current status**: Repository foundation initialised. Workout logging, exercise management,
> training programs, analytics, and AWS infrastructure provisioning are intentionally deferred to
> upcoming milestones.

## Quick Start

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

For prerequisites, environment setup, available npm scripts, and testing workflows, see
[CONTRIBUTING.md](./CONTRIBUTING.md).

## Documentation

- [AGENTS.md](./AGENTS.md) — Project overview, technology stack, repository structure, branching and
  commit rules, coding standards, and security requirements
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Prerequisites, local development setup, available scripts,
  testing, and Git hooks
- [Implementation Plan](./docs/implementation-plan.md) — Vertical-slice milestone roadmap, locked
  product decisions, and TDD delivery cadence
- [Architecture](./docs/architecture/architecture.md) — C4 diagrams (`.puml`), frontend layout,
  planned AWS Amplify Gen 3 architecture, auth, and database portability
- [ADR 001: Technology Stack](./docs/decisions/001-technology-stack.md) — Technology decisions and
  alternatives considered
- [ADR 002: Red/Green TDD Test Guard](./docs/decisions/002-locked-tdd-guard.md) — Antigravity
  `PreToolUse` test guard and blinded test runner
