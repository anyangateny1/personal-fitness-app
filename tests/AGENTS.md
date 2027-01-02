# Testing Agent Guide

Scoped guidance for AI coding agents working on automated tests under `tests/`.

## 1. Test Structure & Scope

- **Unit & component tests (`tests/unit/`)**: Powered by Vitest and Testing Library
  (`tests/setup.ts`).
  - Cover meaningful business logic: 1RM formulas, progressive overload rules, volume calculations,
    Zod validation schemas, and non-trivial state or UI behaviour.
- **End-to-end tests (`tests/e2e/`)**: Powered by Playwright across both **Desktop Chrome
  (Chromium)** and **Mobile Safari (WebKit)**.
  - Cover critical user journeys, responsive layout integrity (no horizontal overflow),
    accessibility, and core navigation/auth flows.

## 2. Testing Principles

- **Assert observable behaviour, not implementation details**: Prefer accessible roles, labels,
  headings, and visible state over internal component structure or private state.
- **Keep tests deterministic**: Avoid real network calls, live AWS dependencies, or timing-sensitive
  sleeps.
- **Verify before committing**: Keep `npm test` and `npm run test:e2e` passing before opening or
  merging a PR.
- **Never weaken tests to hide regressions**: Do not relax or delete existing assertions merely to
  make failing code pass without explicit user approval.
- **Use Australian English only**: Keep test descriptions and comments in Australian English.

## 3. Red/Green TDD Workflow

To keep Implementer sessions focused on `src/` and prevent assertion-diff leakage—without Docker,
custom CLIs, or per-file permission prompts—Gym Tracker uses role-based skills (`tdd-author` and
`tdd-implement`) paired with a blinded test runner (`npm run test:blind`) (see
[ADR 002](../docs/decisions/002-locked-tdd-guard.md)).

- **Test-Author (`tdd-author` skill)**: Writes descriptive Australian-English tests in `tests/unit/`
  and `tests/e2e/` against `docs/specs/` and `src/` stubs, and verifies RED with `npm test` (and
  `npm run test:e2e`).
- **Implementer (`tdd-implement` skill)**: Works in a **fresh chat**, edits `src/` only (never
  reading or editing `tests/`), and loops on `npm run test:blind` (and `npm run test:blind:e2e`),
  which prints only pass/fail counts and test titles (no code frames or assertion diffs).

### Tiny Worked Example (`one-rm-calculator`)

```bash
# 1. Spec & stubs (normal chat): add docs/specs/one-rm-calculator.md +
#    src/features/analytics/one-rm.ts exporting calculateOneRepMax() throwing NotImplementedError.

# 2. Test-Author chat: "Act as test author for one-rm-calculator"
#    Writes tests/unit/one-rm.test.ts and verifies RED via `npm test`.

# 3. Open a NEW chat for the Implementer: "Implement one-rm-calculator"
#    Implementer edits src/features/analytics/one-rm.ts and loops until GREEN:
npm run test:blind
```
