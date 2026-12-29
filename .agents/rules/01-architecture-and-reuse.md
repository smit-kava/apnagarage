---
description: Enforce Apna Garage architecture, component reuse, and clean engineering principles.
---

# Architecture & Reuse Rules

1. **Follow Existing Stack & Boundaries**
   - **Frontend (`frontend/`)**: React 18, TypeScript, Vite (`vite-plugin-pwa`), Material UI (`@mui/material` v6), React Router v6, TanStack Query v5, React Hook Form, Axios, and typed i18n (`frontend/src/i18n/resources.ts`).
   - **Backend (`backend/`)**: Node.js ESM (`"type": "module"` with `.js` relative import extensions), Express 4, TypeScript (`strict: true`), Zod validation, JWT (`jsonwebtoken`), `bcryptjs`, and `mssql`.
   - **Database (`backend/database/mssql/`)**: Microsoft SQL Server (`ApnaGarage` database, `dbo.*` tables, versioned SQL scripts `001_*.sql` onward).

2. **Reuse Existing Modules Before Creating New Ones**
   - **Frontend forms & UI**: Reuse `FormTextField`, `FormMobileField`, `FormPasswordField`, `FormBikePlateField`, `FormSelectField` (`frontend/src/components/common/FormFields.tsx`), `Page`/`Feedback`/`SubmitButton` (`Page.tsx`), `BikeImagePicker`, `CustomerTable`, and `ThemeModeProvider`.
   - **Frontend API & models**: Add endpoints to `frontend/src/services/garageApi.ts` using `apiClient` and `getApiErrorMessage` (`services/api.ts`), and keep DTOs/models/validation constants in `frontend/src/types/index.ts`.
   - **Backend DB & middleware**: Use `getPool()`, `withTransaction()`, `isUniqueConstraintError()`, and `isForeignKeyError()` from `backend/src/config/db.ts`, plus `requireAuth` (`middleware/auth.ts`) and `workshop.ownerOnly` (`middleware/workshop.ts`).

3. **Clean Design & Compatibility**
   - Apply SOLID, DRY, KISS, and separation of concerns; extract shared helpers instead of duplicating logic.
   - Maintain backward compatibility across API responses (`{ success, message, data }`) and existing routes.
   - Never modify unrelated functionality or overwrite existing uncommitted user changes.
   - Preserve existing business logic (e.g., `PENDING_OTP` → `BOOKED`, `READY` on invoice creation, `DELIVERED` on full payment) unless explicitly asked to change it.
   - Maintain consistent naming conventions (`camelCase` in TS/JSON payloads, `snake_case` in SQL columns/responses where established, `PascalCase` for React components and model classes).
   - Add concise comments for non-obvious business logic; avoid noisy comments explaining obvious code.
   - Ask for clarification whenever critical requirements or destructive actions are ambiguous.
