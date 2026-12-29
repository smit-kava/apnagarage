---
name: ui-ux-design-and-consistency
description: >-
  Use this skill when designing screens, updating MUI styling, supporting light
  and dark themes, or improving mobile/desktop responsiveness in Apna Garage.
---

# UI/UX Design and Consistency

## Activation Criteria
- Designing new UI views, refining layout/spacing, or fixing mobile vs. desktop alignment.

## Instructions
1. Use MUI theme tokens (`background.paper`, `background.default`, `text.primary`, `divider`, `action.selected`) so Light and Dark modes both work automatically.
2. Keep `borderRadius: 1` (`8px` via `theme.ts` `shape.borderRadius: 8`) consistent across cards, buttons, inputs, alerts, and chips.
3. Design mobile-first (`xs: '1fr'`, `sm`/`md` multi-column CSS grids) and account for the mobile bottom navigation bar (`pb: { xs: 10, md: 4 }` inside authenticated `AppLayout`).
4. Keep flows simple and accessible for non-technical/older users (clear icons, large tap targets, bilingual/Gujarati-friendly helpers).

## Constraints
- Do not hardcode light-only or dark-only colors that break theme switching.
- Do not break print layouts (e.g., Gujarati bill printing or QR card printing).

## Verification Steps
- Inspect both Light and Dark themes on mobile (`375px`) and desktop (`1280px+`) viewports.
