---
name: backend-api-development
description: >-
  Use this skill when adding or modifying Express routes, Zod schemas, JWT
  middleware, controllers, or services in the Apna Garage TypeScript ESM backend.
---

# Backend API Development

## Activation Criteria
- Implementing or updating REST endpoints in `backend/src/routes/index.ts`, `controllers/*.ts`, or `services/*.ts`.

## Instructions
1. Use `.js` extensions on all relative TypeScript imports (`moduleResolution: "NodeNext"`).
2. Validate all request inputs with `zod` and return consistent `{ success, message, data }` JSON envelopes.
3. Protect internal endpoints with `requireAuth` and owner-only endpoints with `workshop.ownerOnly`.
4. Always scope authenticated SQL queries by `req.user.garageId` and bind inputs via `mssql` `.input()`.
5. Wrap multi-step writes in `withTransaction()` and handle SQL errors with `isUniqueConstraintError()` / `isForeignKeyError()`.

## Constraints
- Never interpolate user input into SQL strings or expose secrets/stack traces in responses.
- Keep rate limiters intact on `/api/auth` and `/api/public/bookings`.

## Verification Steps
- Run `npm run typecheck` and `npm run build` in `backend/`.
- Test endpoints with valid, invalid (400), and unauthorized (401/403) payloads.
