---
name: technical-documentation-and-release-notes
description: >-
  Use this skill when documenting API endpoints, database migrations, setup
  steps, Swagger specs, or release notes for Apna Garage.
---

# Technical Documentation and Release Notes

## Activation Criteria
- Summarizing releases, updating setup/SSMS instructions, or documenting new endpoints and env vars.

## Instructions
1. Verify all documented file paths, routes (`/api/...`), env variable names, and SQL script names directly in the codebase.
2. Keep setup docs clear for Windows PowerShell + SSMS + Node.js (`backend/` and `frontend/`).
3. Highlight any required `.env` additions, SQL migration scripts to run, and breaking changes.

## Constraints
- Never document unimplemented features, unverified endpoints, or placeholder values as working.

## Verification Steps
- Cross-check every route, script name, and command against `package.json`, `routes/index.ts`, and `backend/database/mssql/`.
