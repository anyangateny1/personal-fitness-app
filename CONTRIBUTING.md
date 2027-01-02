# Contributing to Gym Tracker

This guide covers local development setup, available scripts, Git hooks, and the future local
backend workflow for **Gym Tracker**. For branching strategy, commit message rules, coding
standards, and security requirements, see [AGENTS.md](./AGENTS.md).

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

Start the Next.js development server at [http://localhost:3000](http://localhost:3000):

```bash
npm run dev
```

Build and serve the production bundle locally:

```bash
npm run build
npm run start
```

## 4. Quality Checks & Testing

| Command                  | Description                                                             |
| ------------------------ | ----------------------------------------------------------------------- |
| `npm run lint`           | Run ESLint across the repository                                        |
| `npm run format`         | Format files in place with Prettier (including Tailwind class sorting)  |
| `npm run format:check`   | Verify formatting without modifying files                               |
| `npm run typecheck`      | Run TypeScript strict compiler checks (`tsc --noEmit`)                  |
| `npm test`               | Run Vitest unit and component tests (`tests/unit/`)                     |
| `npm run test:watch`     | Run Vitest in interactive watch mode                                    |
| `npm run test:e2e`       | Run Playwright E2E tests (`tests/e2e/`, Desktop Chrome & Mobile Safari) |
| `npm run test:blind`     | Run blinded Vitest summary for Red/Green TDD implementation sessions    |
| `npm run test:blind:e2e` | Run blinded Playwright summary for Red/Green TDD sessions               |

Playwright automatically boots the local Next.js server via `playwright.config.ts` when running
`npm run test:e2e`.

## 5. Git Workflow, Hooks & Conventions

Husky configures two local Git hooks automatically via `npm install`:

1. **`pre-commit`** (`lint-staged`): Runs `eslint --fix` and `prettier --write` on staged source
   files and Prettier on staged JSON, CSS, Markdown, and YAML files.
2. **`commit-msg`** (`commitlint`): Enforces the commit message format defined in
   [AGENTS.md](./AGENTS.md#3-git-branching--commit-rules).

For full repository rules, refer to the canonical guides:

- **Branching, PRs & commit conventions**: [AGENTS.md](./AGENTS.md#3-git-branching--commit-rules)
- **Coding standards & security**:
  [AGENTS.md](./AGENTS.md#5-coding-standards--development-principles)
- **Architecture docs, C4 diagrams, ERDs & ADRs**:
  [docs/architecture/AGENTS.md](./docs/architecture/AGENTS.md)
- **Testing & Red/Green TDD workflow**: [tests/AGENTS.md](./tests/AGENTS.md) and
  [ADR 002](./docs/decisions/002-locked-tdd-guard.md)

## 6. Future AWS Amplify Gen 3 Local Backend Workflow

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
