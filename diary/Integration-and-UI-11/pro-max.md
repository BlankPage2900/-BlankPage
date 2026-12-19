> Historical snapshot of `docs/ui-audit/pro-max.md` · Record date Unknown

# UI/UX Pro Max · Phase 11 review

12 December 2026 · Creator perspective for Komori · Recommendations only

**Preserve the two workspace identities and make navigation reversible.** Frank invites drafting, while Miru offers project tools. In both cases a visitor should be able to inspect a setting or cancel a decision without losing work.

## Invocation

Applied [UI/UX Pro Max](../../.agents/skills/ui-ux-pro-max/SKILL.md) as a targeted review of the existing React 19, TypeScript and Vite product. The audience includes learners moving between lessons and engineers comparing inputs and results. The reference is the monochrome [Blank Page design](https://www.figma.com/design/GbwMaQN6t6oqp6u1zSEoux/Untitled). No new design system was requested.

Ran the installed search.py with Python 3.12.10 in isolated mode, bytecode disabled, local data only, two results maximum per query and JSON output. The following are actual returned rule titles. Recommendations are Codex's application of those rules to the source, not text produced by an autonomous reviewer.

| Query | Source | Relevant matches |
| --- | --- | --- |
| focus not obscured | ux | Focus Not Obscured (Enhanced), Focus Not Obscured (Minimum) |
| auto rotation pause | ux | Auto-Rotating Content Controls |
| draft unsaved changes | ux | Unsaved Changes Warning |
| touch target size | ux | Touch Target Size, Target Size (Minimum) |
| focus management | react | Manage focus properly |

The search returned nine rows. An unrelated video result and an easing result were excluded. The data validator passed 12 domains, 23 stack files and the reasoning catalog. Reviewed the quick reference and Pro checklist. No persistence or preview flags were used.

## Recommendations

1. **Protect unfinished input.** [Conversation state](../../BlankPage-Web/frontend/src/PlatformViews.tsx#L61) belongs to short-lived components. Preserve unsent text in memory for the same conversation across temporary UI transitions. If abandonment is intentional, offer Keep editing or Discard only when text exists. Keep Frank and Miru separate. Avoid browser storage and avoid transferring a draft to another user or lesson. Verify with a unique synthetic phrase and cancel, settings, Back and explicit discard.
2. **Give the keyboard a predictable landing point.** [Navigation](../../BlankPage-Web/frontend/src/main.tsx#L170) moves focus to main before a new view has finished rendering. On modal dismissal restore the actual opener after it remounts, falling back to the relevant heading only when the opener is gone. Offset the [sticky mobile toggle](../../BlankPage-Web/frontend/src/styles.css#L326) in the sidebar scroll area. Tab and Shift+Tab must expose every focused action.
3. **Keep control of the tour with the viewer.** The [tour](../../BlankPage-Web/frontend/src/main.tsx#L228) has manual controls but listens for focus in the content region only. Pause on selector or navigation interaction and respect reduced-motion preference. Keep the Play action intentional. Verify a focused selection remains stable beyond one interval.
4. **Keep the desktop proportions.** Use a larger effective hit area in coarse-pointer contexts when necessary. The web-specific result distinguishes a 24 CSS pixel minimum with exceptions from larger ergonomic targets. A visually compact desktop row is not sufficient evidence of a violation. Avoid a global resize that changes the approved desktop frames.

These are proposed acceptance checks. The review made no UI changes.
