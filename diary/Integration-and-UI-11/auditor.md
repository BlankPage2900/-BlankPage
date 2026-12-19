> Historical snapshot of `docs/ui-audit/auditor.md` · Record date Unknown

# UI/UX Auditor · Phase 11 assessment

12 December 2026 · Critic perspective · **6.3/10, grade C** · Changes withheld

Codex applied the [Auditor instructions](../../.agents/skills/ui-ux-auditor/SKILL.md), [99 rules](../../.agents/skills/ui-ux-auditor/references/ux-guidelines.csv) and [shared visual checklist](../../.agents/skills/frontend-design/references/ai-slop-blacklist.md). This package has no standalone program. Scores are reviewer judgments using its rubric. They are neither a benchmark result nor accessibility certification.

## Independent evidence

The [Vite SPA](../../BlankPage-Web/frontend/package.json) uses a screen registry, React state and authored CSS. Reviewed layout, colors, responsive rules, input semantics, feedback, focus, navigation, local state, font loading and motion. Built an isolated copy with TypeScript and Vite. Verified the source hashes and reproduced the Phase 11 asset names. Used Playwright Core with headless Chrome and intercepted synthetic responses, no live user session. Ten fresh light-mode renders were inspected, plus one keyboard diagnostic. There is no product dark theme to evaluate.

| Screen | Desktop 1440 × 900 | Mobile 390 × 844 | Rendered observation |
| --- | --- | --- | --- |
| Cover | [Desktop](../../docs/ui-audit/screenshots/welcome-1440-light.png) | [Mobile](../../docs/ui-audit/screenshots/welcome-390-light.png) | Clear centered bilingual identity. Register and Login still lead to previews. |
| Frank | [Desktop](../../docs/ui-audit/screenshots/conversation-1440-light.png) | [Mobile](../../docs/ui-audit/screenshots/conversation-390-light.png) | Calm reading area, compact composer. Textarea occupies 218 px on mobile with 14 px text. |
| Registration | [Desktop](../../docs/ui-audit/screenshots/register-1440-light.png) | [Mobile](../../docs/ui-audit/screenshots/register-390-light.png) | Explicit sample-only warning and visible field labels. |
| Dataset | [Desktop](../../docs/ui-audit/screenshots/dataset-1440-light.png) | [Mobile](../../docs/ui-audit/screenshots/dataset-390-light.png) | Clear no-data state. Selecting a file cannot complete an import. |
| Analyzer | [Desktop](../../docs/ui-audit/screenshots/analyzer-1440-light.png) | [Mobile](../../docs/ui-audit/screenshots/analyzer-390-light.png) | Result moves below inputs. No horizontal main-area overflow. |

### Scorecard

| Area | Weight | /10 | Evidence |
| --- | ---: | ---: | --- |
| Theme | 10% | 7 | Light interface legible, repeated literal colors. Dark support unverified and outside the current design. |
| Responsive | 15% | 7 | All ten main regions fit. Open mobile navigation introduces a separate visibility defect. |
| Accessibility | 15% | 5 | Rules 28, 41, 45. Focus ring present but sometimes hidden. No skip link. |
| Loading and performance | 10% | 7 | Status and retry states present. JS 82.45 kB gzipped. No real network latency or field metrics. |
| Forms | 10% | 5 | Rules 33, 56, 61. Registration explains availability. Local drafts are easy to lose. |
| Navigation | 10% | 5 | Rule 4. Browser Back reopens a confirmed decision. |
| Typography and spacing | 15% | 7 | Rules 67, 74. Clear hierarchy. Inter fallback confirmed here. |
| Animation | 10% | 6 | Rules 9 and 99. Limited decorative animation, but tour advances under reduced motion while choosing a page. |
| Generic visual patterns | 5% | 9 | Intentional monochrome brand, restrained composition. No checklist hard rejection observed. Inter is a checklist concern, not a reason to discard Figma. |

### Reproduction and triage

- **P0 · Hidden keyboard focus.** At 390 × 844 open Dataset → Navigation, press Tab twelve times, then reverse using Shift+Tab. [Evidence](../../docs/ui-audit/screenshots/focus-390-light.png). Prediction, Fun Fact Magazine and Miru Chat each occupied y 87.58–131.58 at different steps, exactly under the 44 px sticky toggle. Center hit testing returned the toggle in each case. Projects and Creator Mode were partially covered. The visible ring can look like focus on Navigation. Reserve sticky space during scroll and verify both directions with every item visible.
- **P1 · Losing a draft.** Enter text in Frank. Settings → Back returned an empty draft. Opening Creator Mode and choosing Cancel also erased the draft. Preserve the draft during temporary navigation, with no persistent storage required.
- **P1 · Unstable return path.** Confirm Creator Mode, then use browser Back. The confirmation dialog opens again. Separately, Escape from the confirmation returned focus to BODY even after 350 ms. Return to the invoking context and avoid adding the confirmed prompt to history.
- **P2 · Bypass navigation.** From a fresh desktop Conversation page, first focus inside main took eleven Tab presses. Add a focus-visible skip link.
- **P2 · Preview selector.** Emulate reduced motion, start Play and focus Jump to screen. After 5.35 seconds the selection had changed from Welcome to Login. Pause while the user is choosing. Playback was explicitly started, not automatic on page load.
- **P3 · Typography.** Loading Inter at weight 600 returned no registered face. Measuring BlankPage at 32 px with and without Inter in the declared stack yielded 150.625 px both times. Record the fallback for review. Do not add a remote font automatically.

The inherited authentication and message delivery blockers remain separate. Findings are limited to this Chrome environment. No physical device, assistive technology or live backend test was performed. Stop before remediation.
