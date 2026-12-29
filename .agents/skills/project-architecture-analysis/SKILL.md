---
name: project-architecture-analysis
description: >-
  Use this skill when mapping the Apna Garage codebase, onboarding to a module,
  tracing cross-layer dependencies, or auditing architectural boundaries before
  making major changes.
---

# Project Architecture Analysis

## Activation Criteria
- Exploring an unfamiliar feature across `frontend/`, `backend/`, and `backend/database/mssql/`.
- Planning multi-layer changes or evaluating module coupling.

## Instructions
1. Inspect workspace manifests (`backend/package.json`, `frontend/package.json`, `tsconfig.json`).
2. Map backend entrypoints: `backend/src/server.ts` → `app.ts` → `routes/index.ts` → `controllers/*.ts` → `services/*.ts` → `config/db.ts`.
3. Map frontend entrypoints: `frontend/src/main.tsx` → `app/routes/AppRoutes.tsx` → `features/*` → `components/common/*` → `services/garageApi.ts` → `types/index.ts`.
4. Trace SQL Server tables and foreign keys in `backend/database/mssql/001_schema.sql` through subsequent migration scripts.
5. Document data flow, auth guards (`requireAuth`, `workshop.ownerOnly`), and reusable helpers.

## Constraints
- Do not modify application source code during analysis.
- Never assume table columns or API fields without reading the actual files.

## Verification Steps
- Confirm every referenced file path, route, and SQL table exists in the workspace.
- Summarize boundaries, entrypoints, and reusable modules concisely.
