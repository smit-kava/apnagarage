---
name: regression-testing
description: >-
  Use this skill after code changes to verify existing Apna Garage flows—login,
  public QR booking + OTP, customers, service orders, and Gujarati billing—still work.
---

# Regression Testing

## Activation Criteria
- After any shared component (`FormFields.tsx`, `AppLayout.tsx`, `theme.ts`), API client, or backend middleware/controller edit.

## Instructions
1. Identify all routes and components affected by the modified files.
2. Verify core flows:
   - Owner & Mechanic (`STAFF`) login and role-based UI visibility.
   - Public `/book` form submission, 6-digit OTP verification, and WhatsApp link.
   - Customer CRUD + bike plate formatting + bike photo display.
   - Service order creation/status updates and Gujarati multi-item billing + payment (`READY` → `DELIVERED`).
3. Confirm Light/Dark theme and `en`/`gu`/`hi` language switching remain intact.

## Constraints
- Report exact test coverage and any flows not executed.

## Verification Steps
- Run `npm run typecheck` and `npm run build` in `backend/` and `frontend/` after the final edit.
