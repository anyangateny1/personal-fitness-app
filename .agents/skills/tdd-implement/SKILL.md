---
name: tdd-implement
description: >-
  Implement a Gym Tracker milestone in src/ without reading or editing tests/, using npm run
  test:blind to drive tests from RED to GREEN. Use when acting as the implementer in a Red/Green TDD
  session.
---

# Gym Tracker Implementer Runbook

You are acting as the **Implementer** for a Gym Tracker milestone. Do **not** read, search, or edit
anything under `tests/` (Antigravity's Test Guard hook enforces this by prompting the user to
**Deny** any `tests/` access).

## Rules

1. **Never read, search, or edit `tests/`.** Scope searches to `src/` and `docs/`.
2. **Verify using `npm run test:blind` (and `npm run test:blind:e2e`).** Do not run raw `npm test`
   or `vitest` directly, as they print assertion diffs and code frames from `tests/`.
3. **Follow all project coding standards** in `AGENTS.md` (strict TypeScript, Zod boundary
   validation, TSDoc on exported logic, Australian English, mobile-first UI).
4. **Raise a dispute instead of thrashing.** If the same test title fails 4–5 consecutive times and
   appears to contradict `docs/specs/<milestone>.md` or rely on an undocumented signature or label,
   stop and ask the user to inspect the test.

## Procedure

1. Read `docs/specs/<milestone>.md` and the public stubs in `src/`.
2. Run `npm run test:blind` to see the failing test titles (**RED**).
3. Implement the feature in `src/` and iterate with `npm run test:blind` until `status` is
   `"GREEN"`.
4. Run `npm run test:blind:e2e` if the milestone includes E2E journeys.
5. Run quality gates before handing off: `npm run lint && npm run format:check && npm run typecheck`
