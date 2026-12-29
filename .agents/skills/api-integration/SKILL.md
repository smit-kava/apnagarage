---
name: api-integration
description: >-
  Use this skill when connecting the frontend to backend endpoints or integrating
  external services like Fast2SMS, translation APIs, or WhatsApp deep links.
---

# API Integration

## Activation Criteria
- Adding external HTTP integrations on the backend or wiring new endpoints into `frontend/src/services/garageApi.ts`.

## Instructions
1. Keep backend external API credentials in `process.env` and handle timeouts/failures gracefully with clear user-safe error messages.
2. On the frontend, use `apiClient` (`services/api.ts`) which automatically attaches the Bearer token and formats errors via `getApiErrorMessage`.
3. Define strict TypeScript request/response interfaces in `frontend/src/types/index.ts`.
4. For WhatsApp deep links, reuse `frontend/src/utils/whatsapp.ts` (`formatWhatsappPhone`, `buildWhatsappBookingInviteUrl`).

## Constraints
- Never call external third-party APIs with secret keys from frontend code.

## Verification Steps
- Verify request/response shapes match backend controller outputs and `npm run typecheck` passes.
