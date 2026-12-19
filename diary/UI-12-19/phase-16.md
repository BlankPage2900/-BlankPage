> Historical snapshot of `docs/ui-audit/phase-16/README.md` · Record date Unknown

# Phase 16 · Workspace regression checks

13 December 2026 · Local verification for Komori

The [Phase 15 review](../UI-12-19/phase-15.md) recommended clearer Task Panel guidance. The current build points first-time users to Task Planning. When a status filter hides existing tasks, Show all tasks restores the list and returns focus to the status selector.

The TypeScript and Vite build and the full [navigation suite](../../BlankPage-Web/frontend/tests/navigation-regression.cjs) passed in headless Chrome with synthetic data. At 1440 and 1024 px the suite covered task states, project and engineering drafts, graph settings, dataset guidance and analyzer retries. Preview playback, keyboard navigation, history, modal focus and font checks also passed.

## Registration touch checks

| Emulated viewport | Terms label height |
| --- | ---: |
| 1024 × 768 | 44 CSS px |
| 390 × 844 | 56 CSS px |
| 320 × 568 | 56 CSS px |

Tapping 3 px inside the top edge selected the checkbox. Tapping 3 px inside the bottom edge cleared it. The label stayed between the Terms and Register buttons without overlap.

From BlankPage-Web/frontend with local Chrome and playwright-core available, run `npm run build` followed by `node tests/navigation-regression.cjs dist`.

Physical iPad Safari, screen readers and live submissions remain unverified. The sidebar touch sizing trial is still open. This check leaves the Phase 15 score unchanged.
