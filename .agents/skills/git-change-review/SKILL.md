---
name: git-change-review
description: >-
  Use this skill before committing or delivering work to inspect git status and
  diffs, catch accidental edits, and confirm no secrets or debug code remain.
---

# Git Change Review

## Activation Criteria
- Before finalizing a task, creating a commit, or handing off changes.

## Instructions
1. Run `git status` and `git diff` to inspect all modified and untracked files.
2. Confirm no `.env` files, credentials, `console.log` debug statements, or unrelated edits are included.
3. Verify `.js` import extensions in `backend/src/`, `en`/`gu`/`hi` parity in `resources.ts`, and `typecheck` passes cleanly.
4. Preserve any pre-existing uncommitted user changes outside the current task.

## Constraints
- Never run destructive git commands (`git reset --hard`, `git checkout --`) without explicit user approval.

## Verification Steps
- Confirm `git diff --stat` matches only intended task files and `npm run typecheck` succeeds.
