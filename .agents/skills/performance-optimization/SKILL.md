---
name: performance-optimization
description: >-
  Use this skill when optimizing SQL Server queries, React Query caching, Vite
  bundle size, or base64 bike image payloads in Apna Garage.
---

# Performance Optimization

## Activation Criteria
- Slow page loads, sluggish lists, redundant API requests, or oversized payloads.

## Instructions
1. Check TanStack Query keys and `enabled` flags (`CustomersPage`, `public-garage`) to prevent duplicate fetches.
2. Inspect `BikeImagePicker` compression/dimensions so uploaded bike photos stay lightweight inside `express.json({ limit: '5mb' })`.
3. Optimize `mssql` queries by selecting only needed columns and adding non-clustered indexes in SQL Server where appropriate.
4. Avoid unnecessary React re-renders on large forms (`react-hook-form` uncontrolled/isolated field subscriptions).

## Constraints
- Do not sacrifice correctness, validation, or readability for premature micro-optimizations.

## Verification Steps
- Run `npm run build` in `frontend/` and `backend/` and inspect bundle/query behavior.
