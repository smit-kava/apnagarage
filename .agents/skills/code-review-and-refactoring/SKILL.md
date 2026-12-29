---
name: code-review-and-refactoring
description: >-
  Use this skill when reviewing diffs, eliminating duplicated logic, simplifying
  complex components/controllers, or improving TypeScript maintainability.
---

# Code Review and Refactoring

## Activation Criteria
- Reviewing completed work or refactoring oversized/duplicated code in `frontend/` or `backend/`.

## Instructions
1. Check for duplicated logic across components, API helpers, or controllers and extract shared utilities (e.g., `utils/whatsapp.ts`, `FormFields.tsx`, `db.ts`).
2. Verify functions are small, single-purpose, and use early returns instead of deep nesting.
3. Confirm strict TypeScript types (`no any` workarounds, no unused imports/variables).
4. Ensure all existing behavior, edge-case guards, and API contracts remain intact.

## Constraints
- Keep refactors strictly scoped to the task; do not rewrite unrelated modules.
- Preserve existing comments and docstrings unrelated to the change.

## Verification Steps
- Run `npm run typecheck` in both `backend/` and `frontend/`.
- Review the final diff line-by-line for regressions or dead code.
