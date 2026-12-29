---
name: root-cause-analysis-and-bug-fixing
description: >-
  Use this skill when diagnosing runtime errors, HTTP 4xx/5xx responses, SQL
  Server failures, form validation bugs, or unexpected UI state in Apna Garage.
---

# Root Cause Analysis and Bug Fixing

## Activation Criteria
- Any bug report, stack trace, failed API request, or broken UI flow.

## Instructions
1. Reproduce or trace the failing flow end-to-end: UI component → `garageApi.ts` → `routes/index.ts` → controller → `mssql` query.
2. Inspect exact error payloads, Zod schemas, SQL constraints (e.g., `2627`/`2601` unique, `547` FK), and `i18n/resources.ts` keys.
3. Identify the root cause rather than masking symptoms.
4. Implement the minimal fix while preserving existing validation, `garage_id` scoping, and business logic.
5. Check related call sites for the same bug pattern.

## Constraints
- Never suppress TypeScript errors or bypass auth/validation checks to make a bug disappear.
- Never guess database schema; verify in `backend/database/mssql/*.sql`.

## Verification Steps
- Run `npm run typecheck` in `backend/` and `frontend/`.
- Re-test the failing flow and confirm expected status codes and UI feedback.
