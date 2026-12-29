---
name: security-auditing
description: >-
  Use this skill when auditing authentication, RBAC permissions, SQL injection
  resistance, rate limiting, CORS, or secret handling in Apna Garage.
---

# Security Auditing

## Activation Criteria
- Reviewing auth flows, public endpoints (`/api/public/*`), file/image uploads, or environment configs.

## Instructions
1. Verify `requireAuth` checks active `app_users` status (`is_active = 1`) and `workshop.ownerOnly` guards admin routes.
2. Confirm every authenticated query filters by `garage_id = @garageId` from `req.user.garageId` (never from unverified body/query params).
3. Audit all `mssql` queries for `.input()` parameterization and zero string interpolation.
4. Check `helmet()`, `cors()`, `express.json({ limit })`, and `express-rate-limit` on `/api/auth` and `/api/public/bookings`.
5. Ensure `.env` files, `JWT_SECRET`, `DB_PASSWORD`, and SMS API keys are never committed or logged.

## Constraints
- Never bypass or weaken auth, rate limits, or input validation.

## Verification Steps
- Confirm unauthenticated requests to protected routes return `401` and `STAFF` requests to `OWNER`-only routes return `403`.
