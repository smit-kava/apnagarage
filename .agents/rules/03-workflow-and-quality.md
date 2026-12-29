---
description: Standard development process, type safety, and verification rules.
---

# Development Process & Quality Rules

1. **Standard Task Workflow**
   - Understand the requirement → inspect relevant existing code → trace full UI/API/DB flow → identify root cause or exact change scope → reuse existing helpers → plan → implement minimal necessary changes → verify compilation, types, and tests → review for regressions → report accurately.

2. **Verification Honesty & Type Safety**
   - Never suppress TypeScript errors (`@ts-ignore`, `@ts-nocheck`, unsafe `any` casts) to make builds pass.
   - Never remove validation or security checks to bypass a failure.
   - Never introduce unnecessary third-party dependencies when existing libraries (`@mui/material`, `react-hook-form`, `@tanstack/react-query`, `zod`, `mssql`) already solve the problem.
   - Never claim tests, typechecks, or builds passed unless they were actually executed after the final edit and all reported cases passed. If a command cannot run in the environment, state that explicitly.
