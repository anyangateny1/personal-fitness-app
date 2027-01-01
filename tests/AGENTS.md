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
