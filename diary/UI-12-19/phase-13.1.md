> Historical snapshot of `docs/ui-audit/phase-13.1/README.md` · Record date Unknown

# Phase 13.1 · Target device decision and preview verification

12 December 2026 · Owner approved · Local frontend only

## Product decision

Prioritize desktop, laptop and landscape iPad workspaces. Preserve basic access at other sizes where practical. Smartphone portrait, including 320 CSS pixels, is supplemental regression coverage and is outside full workspace release acceptance. Protect the established design and Komori's frontend authority.

## Review for Komori

UI/UX Pro Max guidance informed the 44 px targets and visible guidance. The UI/UX Auditor check covered content visibility, controls sharing a row, center hit tests, available space, motion preference and keyboard behavior.

In frontend/src/styles.css the instructions can wrap independently of the controls. Only short windows between 34rem and 48rem wide visually hide the preview description. The short-window height cap of 20dvh applies only through 48rem width. Exit preview now has a 44 px minimum height. In main.tsx Play references the instructions via aria-describedby. Reduced motion guidance names Previous and Next.

| Chrome viewport | Previous normal height | New normal height |
| --- | ---: | ---: |
| 1440×900, 1366×768, 1280×720, 1194×834, 1180×820 | 88 | 88 |
| 1024×768, 1024×545 | 144 | 96 |
| 1024×540, 1280×500 | 60 | 78 |

Heights in CSS pixels exclude the bottom border. Short wide windows use 18 extra pixels to restore visible guidance. [1024×768](../../docs/ui-audit/phase-13.1/768no-preference.png) · [1024×540 with reduced motion](../../docs/ui-audit/phase-13.1/540reduce.png)

## Evidence

TypeScript and Vite passed. The [regression suite](../../BlankPage-Web/frontend/tests/navigation-regression.cjs) checked Conversation preview across nine sizes and two motion settings. All 18 combinations retained visible instructions and label, five controls at least 44×44, one control row and no toolbar overflow. Separate test URLs isolate keyboard focus between scenarios after an initial skip-link timeout. The final run passed keyboard skip, playback, fonts, history, drafts and mobile navigation.

The separate [Phase 13](../UI-12-19/phase-13.md) smoke matrix passed again across 36 screens and five sizes with synthetic data. Mobile results are informational. No new full score was assigned. Chrome viewport simulation does not verify physical iPad touch, Safari or screen readers. No deployment.
