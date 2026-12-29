---
name: unit-and-integration-testing
description: >-
  Use this skill when writing or running verification tests for Apna Garage
  validation rules, models, Express endpoints, and UI workflows.
---

# Unit and Integration Testing

## Activation Criteria
- Verifying new features, edge cases, API endpoints, or model/validation helpers.

## Instructions
1. Identify the scope: pure helpers (`BookingModel`, `CustomerModel`, `utils/whatsapp.ts`), backend Zod/controller logic, or end-to-end API/UI flows.
2. Test happy paths, boundary values (10-digit mobile, 6-digit OTP, plate formatting, discount/qty calculations), and failure cases (400, 401, 403, 409).
3. Keep test fixtures isolated and never mutate production data.
4. Record exact commands executed and exact pass/fail counts.

## Constraints
- Never relax assertions or mock away the behavior being verified.
- Never claim tests passed without running them after the final edit.

## Verification Steps
- Execute `npm run typecheck` and any configured test/check scripts; report exact observed output.
