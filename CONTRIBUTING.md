# Contributing to Gym Tracker

This guide covers local development setup, available scripts, testing, formatting, Git hooks,
branching strategy, and commit conventions for **Gym Tracker**.

## 1. Prerequisites

### Required Today (Frontend & Tooling)

- **Node.js**: `>=24.0.0` (Node **24** is pinned in `.nvmrc` to match the AWS Amplify Gen 3
  SSR/build runtime; Node 26 Active LTS is also supported locally).
- **npm**: `>=10.0.0` (bundled with Node.js).
- **Git**: Any recent version.

### Required for Future AWS Amplify Gen 3 Backend Milestone

Not required for the initial setup milestone, but planned for local backend development:

- **Docker** (e.g., Docker Desktop, OrbStack, or Colima) to run the local Amplify Gen 3 PostgreSQL
  17 and auth containers.
- **AWS CLI v2** (latest release supporting `aws amplifygen3`).
- An AWS account configured via AWS IAM Identity Center (SSO) targeting **`ap-southeast-2`**
  (Sydney). Never place AWS credentials in this repository.

## 2. Local Installation

1. Clone the repository and enter the project directory:

   ```bash
   git clone <repository-url>
   cd personal-fitness-app
   ```

2. (Optional) Switch to the pinned Node.js version if using `nvm` or `fnm`:

   ```bash
   nvm use
   ```

3. Install npm dependencies (this also initialises Husky Git hooks via the `prepare` script):

   ```bash
   npm install
   ```

4. Install Playwright browsers (Chromium and WebKit for Desktop Chrome + Mobile Safari E2E tests):

   ```bash
   npx playwright install chromium webkit
   ```

5. Environment variables:

   The app validates public environment variables with Zod in `src/lib/env.ts` and provides safe
   local defaults so it runs out of the box without any secrets. To override values locally, copy
   `.env.example` to `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

   Never commit `.env` or `.env.local`.

## 3. Running Locally

Start the Next.js development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

Build and serve the production bundle locally:

```bash
npm run build
npm run start
```

## 4. Quality Checks, Formatting & Typechecking

| Command                | Description                                                            |
| ---------------------- | ---------------------------------------------------------------------- |
| `npm run lint`         | Run ESLint across the repository                                       |
| `npm run format`       | Format files in place with Prettier (including Tailwind class sorting) |
| `npm run format:check` | Verify formatting without modifying files                              |
| `npm run typecheck`    | Run TypeScript strict compiler checks (`tsc --noEmit`)                 |

## 5. Testing

All automated tests live under `tests/`:

- **Unit & component tests** (`tests/unit/`): Powered by Vitest and Testing Library.

  ```bash
  npm test
  npm run test:watch
  ```

- **End-to-end tests** (`tests/e2e/`): Powered by Playwright across Desktop Chrome (Chromium) and
  Mobile Safari (WebKit / iPhone 15 viewport).

  ```bash
  npm run test:e2e
  ```

Playwright automatically boots the local Next.js server via `playwright.config.ts` when running
`npm run test:e2e`.

## 6. Branching & Pull Request Workflow

- `main` is the **production** branch and must stay deployable at all times.
- Always create a short-lived branch off `main` for your work before committing:
  - `feat/<short-name>` — New user-facing functionality or milestones
  - `fix/<short-name>` — Bug fixes
  - `chore/<short-name>` — Tooling, dependencies, CI, or maintenance
  - `docs/<short-name>` — Documentation, C4 diagrams, or ADRs
  - `refactor/<short-name>` — Code restructuring without behaviour changes
  - `test/<short-name>` — Test additions or improvements
- Open a Pull Request into `main` once all checks pass (`lint`, `format:check`, `typecheck`, `test`,
  `build`, and `test:e2e`).
- Merge PRs using **squash-and-merge** so `main` history remains clean and linear.

## 7. Git Hooks & Commit Message Conventions

Husky configures two local Git hooks automatically:

1. **`pre-commit`** (`lint-staged`): Runs `eslint --fix` and `prettier --write` on staged source
   files and Prettier on staged JSON, CSS, Markdown, and YAML files.
2. **`commit-msg`** (`commitlint`): Enforces **Conventional Commits** and **Chris Beams' Seven Rules
   of a Great Git Commit Message** (including the **50/72 rule**):
   - Format: `<type>(<optional-scope>): <imperative subject>`
   - Subject line (entire first line) max **50 characters**
   - No trailing period on the subject line
   - Imperative mood in the subject line (e.g., `feat(workouts): add rest timer`)
   - Default to subject-only commits (omit the body unless non-obvious context is required)
   - When a body is genuinely needed: separate it with a blank line, keep it brief, wrap lines at
     **72 characters**, and state only the essential _what_ and _why_

## 8. Architecture & Design Documentation

- Update C4 PlantUML diagrams in `docs/architecture/c4/` and `docs/architecture/sequences/` plus
  prose in `docs/architecture/architecture.md` whenever system boundaries, containers, or major
  flows change.
- Model database schema changes in a logical Mermaid `erDiagram` (`docs/architecture/data-model.md`)
  alongside plain PostgreSQL 17 SQL migrations.
- Record significant technology or architectural choices as numbered ADRs under `docs/decisions/`.

## 9. Future AWS Amplify Gen 3 Local Backend Workflow

When the backend milestone begins (do not run until AWS integration is scoped):

1. Ensure Docker is running locally.
2. Initialise and start the local full-stack Amplify Gen 3 environment:

   ```bash
   aws amplifygen3 local init --type fullstack
   aws amplifygen3 local run
   ```

3. Manage SQL migrations and generate TypeScript types:

   ```bash
   aws amplifygen3 local migration create --description "init schema"
   aws amplifygen3 local migration apply
   aws amplifygen3 local gen-types --output-file src/types/db.types.ts
   ```
