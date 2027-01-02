# ADR 002: Red/Green TDD Workflow for Agentic Development

- **Status**: Accepted (updated to remove the `PreToolUse` hook)
- **Date**: 2027-01-02

## Context

When AI coding agents implement features in a repository, reading raw test fixtures or assertion
diffs can lead to weakened assertions or solutions hardcoded to specific test cases.

We need a simple, low-friction, local-first Red/Green TDD workflow for **Gym Tracker** (Next.js,
TypeScript, Vitest, Playwright) and **Antigravity** that separates test authoring from
implementation without adding Docker dependencies, custom lock CLIs, extra npm packages, or
repetitive per-file permission prompts.

## Decision

Adopt a **blinded test runner script** (`tools/tdd/test-blind.mjs`) paired with two lightweight
workspace skills (`.agents/skills/tdd-author` and `.agents/skills/tdd-implement`), with **no
`PreToolUse` hook**:

1. **Blinded Test Runner (`npm run test:blind` / `npm run test:blind:e2e`)**:
   - Implemented in `tools/tdd/test-blind.mjs` using built-in Node APIs only.
   - Runs Vitest or Playwright with `--reporter=json`, strips raw stdout/stderr, code frames, stack
     traces, and assertion diffs, and outputs **only** suite/test titles and pass/fail/skip counts.
   - Gives Implementers a fast (~1–2s), prompt-free Red → Green feedback loop without leaking
     expected fixture values or internal assertion details.
2. **Role Skills (`.agents/skills/`)**:
   - `tdd-author` guides Test-Author sessions to write descriptive Australian-English test titles in
     `tests/unit/` and `tests/e2e/` and verify a compiling **RED** baseline using `npm test` and
     `npm run test:e2e`.
   - `tdd-implement` guides Implementer sessions (in a fresh chat) to work exclusively in `src/`,
     avoid reading or editing `tests/`, iterate with `npm run test:blind`, and raise a dispute if a
     test appears to contradict the spec.

## Alternatives Considered

- **Antigravity `PreToolUse` (`force_ask`) hook**: Originally trialled, but removed because
  Antigravity hooks are not scoped per skill—forcing manual **Allow** approval on every single
  `tests/` read, write, and test command during Test-Author sessions created too much friction for
  solo local development.
- **Containerised hidden test vault (Docker volume + ephemeral runner)**: Provides filesystem-level
  secrecy, but introduces a large Playwright browser image, offline Next.js build complexity, and
  slower feedback loops.
- **Stateful lock CLI (`author` / `lock` / `unlock` + manifest file)**: Automates mode switching,
  but adds ongoing CLI and state maintenance.
- **OS file permissions (`chmod 000 tests/`)**: Breaks `tsc --noEmit`, Git, and local editor access.

## Consequences

- Zero Docker dependency, zero hook prompts, zero custom lock CLIs, zero state files, and zero added
  npm packages.
- Fast native Vitest (`~1–2s`) and Playwright execution via `npm run test:blind` and
  `npm run test:blind:e2e`.
- Test-Author sessions should write clear behavioural test titles because `test:blind` suppresses
  assertion diffs.
- Trade-off: isolation between Test-Author and Implementer is enforced by skill instructions,
  separate chat sessions, and `git diff` review rather than tool-level blocking.
