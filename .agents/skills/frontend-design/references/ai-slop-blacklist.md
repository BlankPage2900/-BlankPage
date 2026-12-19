# AI Slop Blacklist — Shared Design Anti-Patterns

> Design skills including `frontend-design`, `ui-ux-auditor`, and `design-plan` (Aphrodite) share this file.
> Sources include the gstack design methodology, OpenAI’s “Designing Delightful Frontends” (2026), and lessons from our own design work.

---

## 10 AI Slop Patterns to Avoid

“Would a human designer at a respected studio ship this?” If the design fails this test, it qualifies as AI slop.

| # | Pattern | Why it fails | Alternative |
|---|------|----------|------|
| 1 | **Purple or indigo gradients** (blue to purple) | A hallmark of default AI-generated designs | Pair a solid accent color with neutrals. If a gradient is necessary, base it on the brand palette. |
| 2 | **Three-column feature grid** (three symmetrical blocks, each with an icon on a circle, a heading, and two lines of description) | The most recognizable AI-generated layout | Use an asymmetric grid, a zigzag layout, horizontal scrolling, or a bento grid. |
| 3 | **Icons on circular backgrounds** (decorative icons inside colored circles) | Looks like a SaaS starter template | Use standalone icons or meaningful illustrations. |
| 4 | **Centering everything** (overusing `text-align: center`) | Disrupts the F-shaped scanning pattern and ignores the bias toward the left side, which gets 69% of attention | Left-align by default. Reserve intentional centering for the hero CTA. |
| 5 | **Uniform rounded corners** (the same `border-radius` on every element) | Removes visual hierarchy | Match the radius to the hierarchy. Use sm for buttons, md for cards, and lg for modals. |
| 6 | **Decorative SVG blobs, waves, or circles** | Decoration masks a lack of substance | Fill sparse sections with better content. |
| 7 | **Emoji as design elements** | Looks amateurish | Use Radix Icons, Phosphor Icons, Lucide, or custom SVGs. |
| 8 | **Colored left borders on cards** (`border-left: 3px solid accent`) | A dashboard template cliché | Distinguish cards with subtle differences in background color or with icons. |
| 9 | **Generic hero copy** (“Welcome to X”, “Unlock the power of...”, “Your all-in-one solution”) | Communicates no meaningful information | State a specific value proposition in one sentence. |
| 10 | **Cookie-cutter section rhythm** (hero → three features → testimonials → pricing → CTA, all sections the same height) | Predictability makes people stop scrolling | Vary section height and density. Introduce unexpected changes in layout. |

---

## 7 Hard Rejections (Automatic Failure)

If a design review identifies any of these patterns, **rework the affected screen immediately**.

| # | Pattern | Applies to |
|---|------|------|
| 1 | A generic SaaS card grid makes the first impression | LANDING / APP |
| 2 | Beautiful imagery carries the design while the brand remains weak | LANDING |
| 3 | A strong headline offers no clear action | LANDING |
| 4 | A busy image behind text makes it hard to read | LANDING |
| 5 | Section after section repeats the same mood-setting phrases | LANDING |
| 6 | A carousel has no narrative | LANDING / APP |
| 7 | Stacked cards take the place of a deliberate app layout | APP |

---

## Font Blacklist

### Never use

Papyrus, Comic Sans, Lobster, Impact, Jokerman, Bleeding Cowboys, Permanent Marker, Bradley Hand, Brush Script, Hobo, Trajan, Courier New (for body text)

### Overused fonts to avoid as primary typefaces

> Use these only as secondary or fallback fonts. They make a design look generic when used as the primary typeface.

Inter, Roboto, Arial, Helvetica, Open Sans, Lato, Montserrat, Poppins

### Recommended alternatives by category

| Use | Recommended fonts |
|------|----------|
| Code and data | JetBrains Mono, Space Mono, IBM Plex Mono, Fira Code |
| Editorial and content | Playfair Display, Fraunces, Newsreader, Source Serif |
| Modern startups | Clash Display, Satoshi, Cabinet Grotesk, Bricolage Grotesque |
| Technical and professional | IBM Plex family, Space Grotesk, DM Sans |
| Korean text | Pretendard, SUIT, Noto Sans KR (secondary), Wanted Sans |
| Luxury and premium brands | Geist, Outfit, Plus Jakarta Sans |

---

## How to apply the checklist

### frontend-design

Apply the blacklist automatically when generating code. Consult the existing `Banned Patterns` section alongside it.

### ui-ux-auditor

Include “Area 9: AI Slop Detection” as an additional audit area.

- Use grep and visual inspection to check all 10 patterns.
- Check all 7 hard rejections. Classify any match as P0 (Critical).

### design-plan (Aphrodite)

Include this blacklist in the evaluation criteria for Phase 6, `Validate the Experience`.
