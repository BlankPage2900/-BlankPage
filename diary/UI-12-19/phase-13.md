> Historical snapshot of `docs/ui-audit/phase-13/README.md` · Record date Unknown

# Phase 13 · Keyboard access, preview controls and typography

12 December 2026 · Local frontend review for Komori

[Phase 12](../UI-12-19/phase-12.md) closed the mobile focus, draft and history findings. This pass addresses the remaining preview, keyboard and typography findings from the [Phase 11 audit](../Integration-and-UI-11/auditor.md). Git on main already showed a modified root README and untracked project directories. No earlier reports were replaced.

## UI/UX Pro Max

The UX searches for skip links and automatic rotation support a visible keyboard shortcut and user control over movement. Keep the monochrome design and Figma typography. In frontend/src/main.tsx and styles.css the first Tab exposes a skip link. Enter moves focus into main without changing the screen hash or adding history. The preview pauses on focus entry into other controls, pointer entry into content and document hiding. Reduced motion disables playback while keeping manual controls. Compact controls and button feedback preserve the layout at narrow widths.

Bundled [Inter](https://fontsource.org/fonts/inter) from @fontsource-variable/inter 5.3.1 under OFL 1.1. See [license](../../BlankPage-Web/frontend/public/fonts/LICENSE-Inter.txt). The 48,256-byte Latin variable font in src/fonts uses swap and local CJK fallbacks. No runtime package installation or external font service.

## UI/UX Auditor

The initial visual check caught cropped controls at 320 px and instructions displacing the controls in short landscape windows. Compact spacing and a visually hidden landscape hint restored the controls. The compromise is that landscape users have less visible explanation for disabled Play. Retain manual controls and check comprehension on real devices.

| Category | Weight | Phase 11 | Current | Evidence |
| --- | ---: | ---: | ---: | --- |
| Theme | 10% | 7 | 7 | Light theme only |
| Responsive | 15% | 7 | 8 | 180 screen and viewport combinations, compact controls rechecked |
| Accessibility | 15% | 5 | 8 | Skip, focus visibility and motion preference |
| Loading and performance | 10% | 7 | 7 | Local font adds bytes, no field metrics |
| Forms | 10% | 5 | 6 | Separate temporary drafts, reload clears them |
| Navigation | 10% | 5 | 8 | History, modal focus and skip destination verified |
| Typography and spacing | 15% | 7 | 8 | Actual bilingual glyph fallback checked on Windows |
| Animation | 10% | 6 | 8 | Pause and manual navigation tested |
| Generic visual patterns | 5% | 9 | 9 | Existing visual direction preserved |

Weighted reviewer judgment **6.3 C → 7.65 B** includes both Phases 12 and 13. No accessibility certification or release approval implied.

## Verification

TypeScript and Vite build passed. Headless Chrome with synthetic responses checked all 36 preview screens at 1440×900, 768×800, 390×844, 640×320 and 320×568. No document or main horizontal overflow or unexpected requests. The injected 503 exercised retry successfully.

[Regression suite](../../BlankPage-Web/frontend/tests/navigation-regression.cjs) passed with Playwright Core 1.56.1 and local Chrome. From BlankPage-Web/frontend with playwright-core resolvable, run `npm run build` then `node tests/navigation-regression.cjs dist`. Checks include skip focus and history, timed playback, selector and hover pause, reduced motion changes, draft and modal behavior, and 66 mobile menu focus checks. Chrome reported 11 Inter and 2 Microsoft YaHei glyphs in the brand at every size.

[Keyboard focus](../../docs/ui-audit/phase-13/1440skip.png) · [Narrow preview](../../docs/ui-audit/phase-13/320preview.png) · [Landscape preview](../../docs/ui-audit/phase-13/640preview.png) · [Desktop](../../docs/ui-audit/phase-13/1440conversation.png) · [Mobile](../../docs/ui-audit/phase-13/390conversation.png)

Komori should review the landscape tradeoff before further refinement. Real devices, other browsers, screen readers, live authentication and chat remain unverified. No backend, credential, permission or production changes.
