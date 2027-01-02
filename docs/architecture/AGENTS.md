# Architecture & Design Agent Guide

Scoped guidance for AI coding agents working on architecture documentation, C4 diagrams, data
models, and ADRs in `docs/`.

## 1. Design Workflow (C4 + ERD + SQL Migrations)

- **System Architecture (C4-PlantUML)**:
  - Author static C4 diagrams (Context, Container, Component) in `docs/architecture/c4/*.puml` and
    runtime sequence diagrams in `docs/architecture/sequences/*.puml`, referencing them from
    `docs/architecture/architecture.md`.
  - Use PlantUML's standard library includes (`!include <C4/C4_Context>`,
    `!include <C4/C4_Container>`, `!include <C4/C4_Component>`, `!include <C4/C4_Sequence>`).
  - Follow these six C4 modelling principles on every diagram:
    1. **Minimal wording**: Keep labels and descriptions concise and meaningful. Avoid unnecessary
       prose or visual clutter.
    2. **No external legends**: Do not include separate legends — never add `SHOW_LEGEND()` or
       `LAYOUT_WITH_LEGEND()`. Represent elements and relationships directly and consistently within
       the diagram.
    3. **Top-down approach**: Follow the C4 hierarchy, focusing on one level of abstraction at a
       time.
    4. **Single-level external connections**: Only show direct connections to the element currently
       being modelled. Avoid indirect or unrelated connections.
    5. **Clear relationship boundaries**: When modelling a specific container, show only connections
       involving that container and its immediate external dependencies (external boxes should not
       link to other elements unless directly relevant to the container being modelled).
    6. **Model dependencies, not dataflow**: On static C4 diagrams (Context, Container, Component),
       arrows represent dependency direction (`A -> B` means `A` depends on `B`), not dataflow or
       return paths. Use separate sequence diagrams (`C4_Sequence`) to model runtime calls,
       responses, and dataflow for key use cases.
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
