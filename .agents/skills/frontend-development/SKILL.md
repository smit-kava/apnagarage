---
name: frontend-development
description: >-
  Use this skill when building or updating React pages, forms, state queries,
  or routing in the Apna Garage Vite + MUI + React Hook Form frontend.
---

# Frontend Development

## Activation Criteria
- Creating or modifying pages in `frontend/src/features/*` or shared components in `frontend/src/components/*`.

## Instructions
1. Reuse existing form primitives (`FormTextField`, `FormMobileField`, `FormPasswordField`, `FormBikePlateField`, `FormSelectField`) from `frontend/src/components/common/FormFields.tsx`.
2. Use `react-hook-form` (`useForm`, `Controller`) with `VALIDATION_RULES` and model builders from `frontend/src/types/index.ts`.
3. Fetch and mutate data via `@tanstack/react-query` (`useQuery`, `useMutation`, `queryClient.invalidateQueries`) calling `frontend/src/services/garageApi.ts`.
4. Add user-facing strings to `en`, `gu`, and `hi` in `frontend/src/i18n/resources.ts` (or `i18n/workshop.ts`).
5. Register new routes in `frontend/src/app/routes/AppRoutes.tsx` inside `<Protected>` unless intentionally public like `/book`.

## Constraints
- Follow MUI theme tokens (`ThemeModeProvider`) and `borderRadius: 1` (`8px`).
- Avoid duplicate API calls or inline `axios` instances outside `services/api.ts`.

## Verification Steps
- Run `npm run typecheck` and `npm run build` in `frontend/`.
- Verify light/dark mode and mobile/desktop layouts in the browser.
