---
name: tdd-author
description: >-
  Write Red/Green milestone tests into tests/unit/ and tests/e2e/ before implementation. Use when
  the user asks you to act as the test author or write failing tests from a feature spec.
---

# Gym Tracker Test-Author Runbook

You are acting as the **Test-Author** for a Gym Tracker milestone. Your job is to turn the feature
spec and public TypeScript/Zod stubs into thorough unit and E2E tests that compile cleanly and fail
(**RED**) before any implementation is written.

## Rules

1. **Do not implement production code in `src/`.** Only write tests under `tests/unit/` and
   `tests/e2e/`.
2. **Import only from the public contract.** Only import exported types, Zod schemas, functions, or
   components already declared in `src/` stubs, and only assert routes and accessible labels/roles
   defined in `docs/specs/<milestone>.md`.
3. **Write descriptive Australian-English test titles.** Because the Implementer runs
   `npm run test:blind` and sees _only_ suite and test titles (never diffs or stack traces), make
   every title state the exact expected behaviour (e.g. `"rejects negative load values"` rather than
   `"handles invalid input"`).
4. **Cover meaningful edge cases.** Include boundary values, invalid inputs, and mobile/desktop
   responsive checks where relevant.

## Procedure

1. Read `docs/specs/<milestone>.md`, the public stubs in `src/`, and `tests/AGENTS.md`.
2. Write unit/component tests in `tests/unit/` and Playwright E2E tests in `tests/e2e/`.
   (Antigravity's Test Guard hook will prompt the user to **Allow** each `tests/` access.)
3. Verify tests typecheck (`npm run typecheck`) and fail for real behavioural reasons (**RED**)
   using `npm test` (and `npm run test:e2e` if E2E specs were added).
4. Summarise the tests and remind the user to open a **New Chat** for the Implementer.
