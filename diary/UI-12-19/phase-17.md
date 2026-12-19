> Historical snapshot of `docs/ui-audit/phase-17/README.md` · Record date Unknown

# Phase 17 · Tablet navigation

13 December 2026 · Local trial following [Phase 16](../UI-12-19/phase-16.md)

The sidebar toggle, navigation rows, Learning Mode summary and header navigation now use a minimum height of 2.75rem on coarse pointers. At the default font size the smallest measured target dimension increased from 36 to 44 CSS px. Mouse layouts retain their previous spacing.

Increasing height alone left 11 of 12 Frank rows fully visible at 1024 × 768. The revised tablet layout uses the former gaps between rows as tappable space and trims padding between groups. Learning Mode was expanded for measurement.

| Viewport and sidebar | Fully visible rows before → after | Vertical scroll range before → after |
| --- | --- | --- |
| 1024 × 768 Frank | 12 → 12 | 15 → 6 px |
| 1024 × 768 Miru | 10 → 11 | 27 → 6 px |
| 1194 × 834 Frank | 12 → 12 | 0 → 0 px |
| 1194 × 834 Miru | 11 → 11 | 0 → 0 px |

Headless Chrome with touch emulation and synthetic data showed no sidebar horizontal overflow. Tapping Collapse, Expand and Mode Changer worked in both views. Counts include disabled navigation rows and exclude the task tracker. Physical iPad Safari and touch accuracy remain unverified.

From BlankPage-Web/frontend run `npm run build` and `node tests/navigation-regression.cjs dist` with local Chrome and playwright-core available. An optional second directory argument prints the same measurements for a previous build before testing the current build.
