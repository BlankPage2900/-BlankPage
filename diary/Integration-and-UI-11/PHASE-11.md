> Historical snapshot of `BlankPage-Web/frontend/audit/PHASE-11.md` · Record date Unknown

# BlankPage · Phase 11 frontend audit

12 December 2026 · Independent Codex review · **Partial implementation, not ready for final submission**

The new stage continues [Phase 10](../Integration-and-UI-11/FINAL-BUILD-REPORT.md). The app is a React 19 and TypeScript SPA with Vite, one CSS file, a hash-based screen registry and history entries preserving agent context. Its default route stays Frank Conversation. The bilingual cover opens through the home control or the welcome route. No backend, permission, account, deployment or Figma file changes were made.

## Evidence and scope

The installed Codex catalog returned 15 Skills. Neither UI/UX Pro nor UI/UX Auditor was present. For each, instructions, dependencies, invocation and output verification are blocked. The catalog also flagged an unrelated Franke manifest. Both perspectives below are independent review methods. There was no Komori runtime verdict to compare against.

The supplied [Figma Page 1](https://www.figma.com/design/GbwMaQN6t6oqp6u1zSEoux/Untitled) supersedes the older blank-canvas description. The Figma design-to-code workflow retrieved document metadata, design context with screenshots for 34 section frames and three standalone frames, plus a 261-interaction prototype overview. There is one page with 12 sections. The 37 Figma frames include variants and examples. They do not correspond one-to-one to the 36 application routes. No mobile reference was identified.

| Design references on Page 1 | Implementation comparison |
| --- | --- |
| Cover 1:131, alternative 1:2 | Used the numbered Blank Page cover and its Register then Login order. Excluded Avonal branding. Retained Open Frank as an escape from unavailable authentication. |
| Authentication 9:183, 9:188, 9:189, 16:522, 16:524, 29:227, 30:234, 1:1017 | Centered forms, password feedback, agreement preview and Terms. No published terms or successful session simulation. |
| Frank 1:206, 1:270, 1:314, 16:618, 1:1041 and earlier 1:59, 1:105 | Shared centered lesson and conversation area. Actual curriculum and local drafts replace example transcripts. Preserve the existing expandable chapter list. |
| Course and resources 1:358, 1:415, 1:466, 15:279, 15:347, 15:415, 15:483 | Inspected chapter variants and resource designs. No fabricated progress, attachments or articles. Current six course pages remain accessible as previews. |
| Miru 1:497, 1:543, 1:596, 29:271, 1:1068 | Creator confirmation, chat, project directory, collapsed rail and status cues. Existing planning, magazine and task destinations retained. |
| Engineering 1:646, 1:710, 1:753, 1:819, 1:885, 1:961 | Empty dataset, model controls, prediction, graph and task screens. No invented project names, model runs, plotted values or subtasks. The analyzer remains a separate working destination. |
| Settings 15:230 and Account 15:231 | Preferences navigation and aligned action rows. Administration and API Management remain reachable. |
| Additional routes without exact equivalents | Mode chooser, Creator introduction, project creation and restore, project files, plan review and status, model run, API administration and task panel retain their existing workflow. |

## Discrepancy register

Current state describes the baseline. The last column records the check and remaining limits.

| ID / severity | Surface and baseline issue | Expected design or usability requirement | Correction | Verification |
| --- | --- | --- | --- | --- |
| C1 Critical | Sign-in and registration cannot start a session | 16:524 leads to learning on success | Keep submit disabled and warn before entry. Separate integration and published terms required | Disabled login checked. Live session blocked |
| C2 Critical | Frank and Miru accept typing but cannot send | 1:314 and 1:497 show messages and attachment actions | Mark local drafts, preserve Miru opt-in and disable unavailable actions | Draft state checked. Live delivery blocked |
| H1 High | Welcome had workspace chrome and small text actions | 1:131 centered bilingual identity with paired actions | Rebuilt cover composition inside existing route | Desktop comparison and account navigation |
| H2 High | Narrow fixed rail, hover indistinguishable from selection | 1:206, 1:270 and 1:543 show 284/100 px rails and distinct current rows | Full-width header, compact toggle, agent context and separate hover/current styling | Desktop and mobile navigation tests |
| H3 High | Creator confirmation occupied the workspace and led to an extra intro | 29:271 is a centered overlay leading to 1:497 | Native modal, Cancel and Escape, direct Miru Chat. Introduction still in rail | Escape and Confirm tests |
| H4 High | Analyzer displayed the prior answer as current after edits | Independent correctness check, no matching Figma frame | Label previous result until parameters match again or recalculation finishes | Change material, valley and temperature |
| H5 High | Data, training, prediction and graph views lack connected results | Populated tables and plots in 1:646, 1:753, 1:819 and 1:885 | Add project navigation and honest empty state. Keep unavailable operations disabled | Layout and navigation tested. Live services pending |
| H6 High | Missing file and progress state | 1:415 and 1:358 show resources and completion | Keep unavailable file control disabled. Do not imply saved progress | Source check. Requires approved service integration |
| M1 Medium | Misaligned chat title and body, disconnected input and action | 824 px column and grouped composer in 1:314 | Align title, transcript, draft notice and composer | Desktop and phone screenshots |
| M2 Medium | Registration did not explain differing passwords | 9:189 mismatch feedback | Inline alert and accessible field association | Synthetic mismatch and correction |
| M3 Medium | Settings mixed actions into one group | 15:230 aligned role-specific rows | Preference rail and separate rows | Desktop screenshot |
| M4 Medium | No visible full task ID despite prior report | Phase 10 continuity requirement | Show ID with existing task metadata | Mixed-case synthetic IDs and tracker navigation |
| L1 Low | Desktop proportions, borders and active shapes differed | 76 px header plus divider, graphite text, neutral rail, rounded Frank and square Miru selection | Reused CSS conventions and local system font fallbacks | Representative visual checks. Exact font metrics unverified |
| L2 Low | Phase 10 reported favicon 404 | No approved favicon identified | Leave identity unchanged | Outstanding on a real host |

## Independent review and synthesis

| Creative proposal | Independent objection | Decision |
| --- | --- | --- |
| Adopt the cover, workspace label and collapsible navigation | An authentication-only entrance would strand visitors. A permanent 284 px rail would consume narrow screens. | Adopt the desktop hierarchy, preserve the conversation default and an Open Frank link, use expandable mobile navigation. |
| Reproduce the populated Figma pages | Sample conversations, graphs, course locks and project names could be mistaken for personal records or permissions. | Reject simulated production data. Use disabled actions and clear availability notices. |
| Follow the confirmation prototype | Navigating to another page without a modal loses keyboard containment. Replacing an existing destination could hide the introduction. | Native dialog with Escape and explicit actions. Keep the introduction in Creator tools. Tour mode uses an inline dialog so preview controls remain available. |
| Apply uniform selected rows everywhere | Frank and Miru use different geometry. Hover alone cannot convey current location. | Use rounded rows for Frank, square rows for Miru and a filled current state with semantic location markers. |
| Expose Komori as an additional user mode | The design provides no such mode. Komori governs the frontend. | Reject. No role or permission changes. |

Seven reusable design components were also inspected, including the earlier header, card and lesson composer, three button states and input. The numbered workspace frames take precedence over the older standalone variants. The gear is inline SVG. No hosted fonts or external images are required. The live implementation uses system fallbacks when Inter is unavailable. The previous 46 rem chat column conflicted with the 824 px heading region. Both now use the same width. The engineering workspace keeps a wider layout.

## Implementation and verification

Changed [main.tsx](../../BlankPage-Web/frontend/src/main.tsx), [screens.ts](../../BlankPage-Web/frontend/src/screens.ts), [PlatformScreen.tsx](../../BlankPage-Web/frontend/src/PlatformScreen.tsx), [PlatformViews.tsx](../../BlankPage-Web/frontend/src/PlatformViews.tsx), [EngineeringViews.tsx](../../BlankPage-Web/frontend/src/EngineeringViews.tsx), [TaskViews.tsx](../../BlankPage-Web/frontend/src/TaskViews.tsx) and [styles.css](../../BlankPage-Web/frontend/src/styles.css). Existing navigation utilities, API clients, task polling and model contracts remain intact. No new application dependency, service or deployment. The working tree was already untracked under BlankPage-Web on main at 983c1d4. No Git writes.

| Evidence | Result and limits |
| --- | --- |
| Build | TypeScript no-emit and Vite production build passed for baseline and final using Node 22.22.0. Baseline assets matched Phase 10 names. Final 37 modules, 82.45 kB gzipped JS and 3.27 kB gzipped CSS. Temporary output preserved the prior dist directory. No dedicated test script in package.json. |
| Rendering | Automated headless Chrome, temporary Playwright Core 1.56.1, isolated origin, intercepted requests and synthetic fixtures only. All 36 screen IDs rendered a visible main heading at 1440×900, 768×800, 390×844, 640×320 and 320×568 in the final build. No measured main or document horizontal overflow over one pixel. Tables can scroll internally. Short screens require vertical scrolling. |
| Navigation | Preview selector visited all 36 entries. Arrow-key boundary wrapping, compact rail, mobile chapter selection and auto-close, Creator modal Escape and Confirm, Miru draft opt-in, return to learning, Projects through Dataset, Models, Graphs and Prediction passed. |
| Forms | Login disabled, register mismatch and correction, Terms close with retained username and Escape with retained agreement passed. No credentials submitted. |
| Data and failures | Synthetic Check connection, analyzer result, changes to all three parameters, restoration, forced materials 503 and retry, task Active, Completed and Incomplete filters, refresh, detail ID and title, Back and Tracker passed. Synthetic values verify presentation only. |
| Accessibility | Checked labels on rendered input, select and textarea controls, keyboard focus visibility on initial Tab, native modal Escape, alert and live status patterns. No full screen-reader, zoom, forced-color or formal WCAG conformance test. |
| Assets and console | No unexpected page exceptions or unhandled asset requests in the route sweep. Only the injected 503 appeared in focused checks. Static interception cannot verify a deployed favicon. |
| Visual comparison | Compared representative rendered screenshots with Figma including the cover, login, Frank, Miru, dataset, project directory, confirmation, settings, models, graphs and task layouts. The full frame inventory and interaction map informed the audit. No pixel-diff claim or claim of replaying all 261 prototype interactions. No real devices or non-Chromium browsers tested. |

## Before and after evidence

Open each original PNG at full size. Data in all screenshots is synthetic. The local test harness never called production services.

| Surface | Before | After |
| --- | --- | --- |
| Cover | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-1440welcome.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-1440welcome.png) |
| Frank | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-1440conversation.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-1440conversation.png) |
| Prologue | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-1440course-prologue.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-1440course-prologue.png) |
| Creator confirmation | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-1440creator-confirm.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-1440creator-confirm.png) |
| Projects | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-1440workspace.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-1440workspace.png) |
| Dataset | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-1440dataset.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-1440dataset.png) |
| Settings | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-1440settings.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-1440settings.png) |
| Login | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-1440sign-in.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-1440sign-in.png) |
| Phone conversation | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-390conversation.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-390conversation.png) |
| Phone dataset | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-390dataset.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-390dataset.png) |
| Phone analyzer | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-390analyzer.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-390analyzer.png) |
| Landscape conversation | [Baseline](../../BlankPage-Web/frontend/audit/phase-11/before-640conversation.png) | [Refined](../../BlankPage-Web/frontend/audit/phase-11/after-640conversation.png) |

Additional checks include [task](../../BlankPage-Web/frontend/audit/phase-11/after-task.png), [tablet](../../BlankPage-Web/frontend/audit/phase-11/after-tablet.png), [short](../../BlankPage-Web/frontend/audit/phase-11/after-short.png), [draft](../../BlankPage-Web/frontend/audit/phase-11/after-draft.png), [collapsed](../../BlankPage-Web/frontend/audit/phase-11/after-collapsed.png), [register](../../BlankPage-Web/frontend/audit/phase-11/after-1440register.png), [graphs](../../BlankPage-Web/frontend/audit/phase-11/after-1440graphs.png), [models](../../BlankPage-Web/frontend/audit/phase-11/after-1440models.png), [prediction](../../BlankPage-Web/frontend/audit/phase-11/after-1440prediction.png), [account](../../BlankPage-Web/frontend/audit/phase-11/after-1440account.png).

## Release decision

**Not ready for full product submission.** The visual pass is suitable for Owner review. The most important inherited gaps are the missing authenticated UI and live conversation flows. The project, dataset, publication, progress, model and graph workflows also require additional integration. Obtain separate scope approval before wiring services or changing governance. No such approval was assumed. The design includes proposed states, not permission to implement new backend capabilities.

Before submission, validate the remaining data-dependent states with isolated accounts, review the extra navigation entries and fallback fonts with the Owner, and test on actual mobile devices and other browser engines. The original UI/UX Skills and Komori comparison remain unavailable. Use a fresh production build for evaluation because the Phase 10 dist folder was intentionally preserved.
