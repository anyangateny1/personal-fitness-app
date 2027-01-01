# ADR 002: Red/Green TDD Test Guard for Agentic Development

- **Status**: Accepted
- **Date**: 2027-01-02

## Context

When AI coding agents implement features in a repository, they can open or modify files in `tests/`,
alter test runner configuration, or read expected fixture values from raw test output—leading to
weakened assertions or solutions hardcoded to specific test cases.

We need a simple, local-first Red/Green TDD guardrail for **Gym Tracker** (Next.js, TypeScript,
Vitest, Playwright) and **Antigravity** that keeps tests protected during implementation without
adding Docker dependencies, custom CLI workflows, or extra npm packages.

## Decision

Adopt an **Antigravity `PreToolUse` (`force_ask`) hook** paired with a **blinded test runner
script** (`tools/tdd/`) and two lightweight workspace skills:

1. **Permission-Prompt Guard (`tools/tdd/guard-hook.mjs`)**:
   - Installed via `node tools/tdd/guard-hook.mjs --install` to
     `~/.gemini/config/gym-tracker-test-guard.mjs` and wired into `~/.gemini/config/hooks.json`,
     scoped strictly to this repository path.
   - Intercepts every `PreToolUse` call and returns `decision: "force_ask"` whenever an agent tries
     to:
     - Read, search, list, or edit anything under `tests/` (or run an unscoped repo-root search)
     - Edit test configuration (`vitest.config.mts`, `playwright.config.ts`, `tsconfig.json`,
       `package.json`, `package-lock.json`) or the guard itself (`tools/tdd/`, `~/.gemini/config/`)
     - Run raw test commands (`npm test`, `vitest`, `playwright`, or shell commands referencing
       `tests/`)
   - In a **Test-Author** session, the user clicks **Allow**; in an **Implementer** session, the
     user clicks **Deny**. No lock/unlock commands or state files are required.
2. **Blinded Test Runner (`npm run test:blind` / `npm run test:blind:e2e`)**:
   - Implemented in `tools/tdd/test-blind.mjs` using built-in Node APIs only.
   - Runs Vitest or Playwright with `--reporter=json`, strips raw stdout/stderr, code frames, stack
     traces, and assertion diffs, and outputs **only** suite/test titles and pass/fail/skip counts.
   - Explicitly allowed (`decision: "allow"`) by the guard hook so Implementers have a fast (~1–2s),
     prompt-free Red → Green feedback loop without inspecting test code.
3. **Role Skills (`.agents/skills/`)**:
   - `tdd-author` guides Test-Author sessions to write descriptive Australian-English test titles in
     `tests/unit/` and `tests/e2e/` and verify a compiling **RED** baseline.
   - `tdd-implement` guides Implementer sessions to work in `src/` only, iterate with
     `npm run test:blind`, and raise a dispute if a test appears to contradict the spec.

## Alternatives Considered

- **Containerised hidden test vault (Docker volume + ephemeral runner)**: Provides filesystem-level
  secrecy, but introduces a large Playwright browser image, offline Next.js build complexity, and
  slower feedback loops.
- **Stateful lock CLI (`author` / `lock` / `unlock` + manifest file)**: Automates mode switching,
  but adds ongoing CLI and state maintenance compared to Antigravity's native `force_ask` prompt.
- **OS file permissions (`chmod 000 tests/`)**: Breaks `tsc --noEmit`, Git, and local editor access.
- **Prompt-only instructions in `AGENTS.md`**: Zero tooling, but offers no tool-level enforcement
  against reading or weakening tests.

## Consequences

- Zero Docker dependency, zero custom CLI commands, zero state files, and zero added npm packages.
- Fast native Vitest (`~1–2s`) and Playwright execution via `npm run test:blind` and
  `npm run test:blind:e2e`.
- Test-Author sessions should write clear behavioural test titles because `test:blind` suppresses
  assertion diffs.
- Enforcement relies on Antigravity's `PreToolUse` hook and human approval/denial rather than an OS
  sandbox, fitting solo local development in Antigravity cleanly.
