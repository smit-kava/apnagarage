---
name: feature-implementation
description: >-
  Use this skill when implementing a new end-to-end feature across the SQL
  Server schema, Express API, and React MUI frontend in Apna Garage.
---

# Feature Implementation

## Activation Criteria
- Building any new user-facing capability spanning UI, API, and/or database.

## Instructions
1. Clarify requirements and check existing modules for reusable components/helpers.
2. Trace the full flow: SQL Server (`backend/database/mssql/`) → controller/route (`backend/src/`) → `garageApi.ts` + `types/index.ts` → React feature (`frontend/src/features/`).
3. Draft a concise plan for multi-file or schema changes before editing.
4. Implement database migration (if needed), backend endpoint with Zod + `mssql`, and frontend UI with `react-hook-form`, `react-query`, and `i18n` (`en`, `gu`, `hi`).
5. Validate types, build, and end-to-end behavior.

## Constraints
- Keep changes minimal and scoped; do not alter unrelated features or uncommitted user work.

## Verification Steps
- Run `npm run typecheck` and `npm run build` in both `backend/` and `frontend/`.
- Test the feature in Light/Dark mode and across English/Gujarati/Hindi.
