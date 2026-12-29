---
description: Enforce security, parameterized SQL Server queries, and data protection in Apna Garage.
---

# Security & Database Rules

1. **Zero Hardcoded Secrets**
   - Never hardcode database passwords, `JWT_SECRET`, SMS/API keys (e.g., `FAST2SMS_API_KEY`), or credentials in source files or SQL scripts. Read all secrets from `process.env`.

2. **Parameterized SQL Server Queries Only**
   - Always bind parameters via `request.input('param', sql.<Type>, value)` in `mssql`. Never concatenate or interpolate user input into SQL strings.
   - Wrap multi-table writes (bookings, service orders, invoices, payments) in `withTransaction()`.
   - Verify exact table and column names in `backend/database/mssql/*.sql` before writing queries; never guess schema columns.

3. **Authentication, Authorization & Validation**
   - Protect all internal garage routes with `requireAuth` and restrict admin-only routes (mechanic/user management, workshop directory, shop profile) with `workshop.ownerOnly`.
   - Enforce `garage_id` scoping (`req.user.garageId`) on every authenticated query so one garage cannot read or mutate another garage's data.
   - Validate all request bodies and params with `zod` before hitting the database.
   - Never expose password hashes, raw JWTs, OTP codes in production logs, or sensitive customer PII in error messages.
   - Never execute destructive database statements (`DROP`, `TRUNCATE`, mass `DELETE`) without explicit user approval.
