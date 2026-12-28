# Apna Garage frontend

Run `npm install`, then `npm run dev`. Set `VITE_API_URL` in `.env` to override the default API URL.

## Structure

- `src/app` contains routing, providers and the MUI theme.
- `src/components` contains shared layout and feedback components.
- `src/features` groups screens by business feature.
- `src/i18n` contains typed English, Gujarati and Hindi UI translations.
- `src/services` contains the HTTP client.
- `src/types` contains API and domain types.

The selected language persists in local storage. Service names come from the API in English and Gujarati. Hindi currently uses the English service name because the API has no Hindi field.

Use `npm run typecheck` for TypeScript checks and `npm run build` for the production PWA build.
