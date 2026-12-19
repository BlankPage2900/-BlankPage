> Historical snapshot of `docs/ui-audit/phase-12/README.md` · Record date Unknown

# Phase 12 · Keyboard focus and reversible navigation

12 December 2026. Scoped follow-up to the [Auditor findings](../Integration-and-UI-11/auditor.md) and [Pro Max guidance](../Integration-and-UI-11/pro-max.md). No release or production changes.

| Finding | Change | Final test evidence |
| --- | --- | --- |
| P0 Mobile focus obscured | Reserve scroll space for the sticky navigation button and focus outline. | 11 enabled Dataset menu items traversed with Tab and Shift+Tab at 390 × 844, 640 × 320 and 320 × 568. All 66 bounding-box and center hit checks passed. |
| P1 Drafts disappear | Keep unsent text in the app's React state, scoped to each screen. | Frank text survived Settings, Cancel, Escape, browser Back and mode changes. Miru opt-in remained required. Verified separate Miru and chapter drafts, and clearing on reload. |
| P1 Modal return and history | Restore the invoking button after the view commits. Replace the temporary confirmation on successful entry to Miru. | Both mode page triggers, Settings, Terms and header tested. Back after Confirm returns to Frank and Forward reopens Miru without a repeat prompt. |

[Original obstruction](../../docs/ui-audit/screenshots/focus-390-light.png) · [390 px](../../docs/ui-audit/phase-12/focus-390.png) · [640 px landscape](../../docs/ui-audit/phase-12/focus-640.png) · [320 px](../../docs/ui-audit/phase-12/focus-320.png)

The changes are limited to main.tsx, PlatformScreen.tsx, PlatformViews.tsx and styles.css in the frontend. The [new regression test](../../BlankPage-Web/frontend/tests/navigation-regression.cjs) runs from the frontend folder with Node, Chrome and playwright-core available. Run `node tests/navigation-regression.cjs <built-directory>`. Optional FOCUS_SHOTS points to an existing screenshot directory. No new runtime dependencies.

TypeScript and Vite production build passed in temporary storage. Headless Chrome rendered all 36 screens at the three sizes above plus 768 × 800 and 1440 × 900. No measured main or document horizontal overflow. Preview traversal, registration feedback, project navigation, task handling and analyzer retry passed with synthetic responses. Only the deliberately injected HTTP 503 appeared in console errors.

This is a targeted regression pass, not a new overall score. No persistent draft recovery, live account tests, physical-device testing or cross-browser sign-off. The skip link, tour playback policy and font fallback remain open. Before introducing live account switching, clear in-memory drafts at session boundaries.
