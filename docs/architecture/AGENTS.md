# Architecture & Design Agent Guide

Scoped guidance for AI coding agents working on architecture documentation, C4 diagrams, data
models, and ADRs in `docs/`.

## 1. Design Workflow (C4 + ERD + SQL Migrations)

- **System Architecture (C4-PlantUML)**:
  - Author Context, Container, Component, and Sequence diagrams in
    `docs/architecture/diagrams/*.puml` and reference them from `docs/architecture/architecture.md`.
  - Use PlantUML's standard library includes (`!include <C4/C4_Context>`,
    `!include <C4/C4_Container>`, `!include <C4/C4_Component>`, `!include <C4/C4_Sequence>`).
  - Always use modern `SHOW_LEGEND()` as the final statement before `@enduml` — never use deprecated
    `LAYOUT_WITH_LEGEND()`.
  - Use `Container` / `ContainerDb` for containers owned by Gym Tracker (including AWS Amplify Gen 3
    services) and reserve `*_Ext` macros strictly for external third-party systems (e.g. Google
    Identity).
- **Logical Data Model (Mermaid ERD)**:
  - Model entities, relationships, cardinalities (Crow's Foot notation), and domain invariants using
    Mermaid `erDiagram` in `docs/architecture/data-model.md` before writing physical SQL.
- **Physical Schema (Source of Truth)**:
  - Treat plain PostgreSQL 17 SQL migrations (`migrations/*.sql`) as the physical schema source of
    truth, including constraints, indexes, and Row-Level Security (RLS) policies.

## 2. Core Architectural Principles

- **Preserve database portability**:
  - Define tables and RLS policies (`auth.uid()`) in standard PostgreSQL 17 SQL.
  - Isolate Amplify Gen 3 Data API calls behind thin feature-level data access modules.
  - Keep core domain calculations (1RM, volume, progression rules) in pure TypeScript with zero
    AWS/Amplify SDK dependencies.
- **Keep UI components thin**: Separate presentation from business rules and persistence.
- **Record major decisions**: Capture significant architectural, schema, or tooling changes as
  numbered ADRs in `docs/decisions/`.
- **Use Australian English only**: Keep all prose, diagram labels, and comments in Australian
  English.
