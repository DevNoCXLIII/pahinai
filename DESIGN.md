# Pahinai Design System

Pahinai is a university library circulation system. The interface should feel like a well-made catalogue: quiet, precise, and built for long use at a desk. It is not a SaaS dashboard, a marketing site, or a student social app.

## Direction

**Quiet editorial.** Archival paper with a faint sage cast, near-black ink, a deep forest accent, and Fraunces display type. The visual interest comes from typography, proportion, real book covers, and hairline rules — not from decoration. The paper is deliberately cooler than the default cream-and-serif look: it should feel like a reading room, not a tasteful SaaS landing page.

## Anti-slop rules

These are hard rules, not suggestions.

- No gradient hero sections, gradient buttons, glow effects, glassmorphism, blur panels, or floating orbs.
- No card-grid dashboard where every metric is an identical rounded rectangle.
- No stock “AI SaaS” palette: purple, indigo, cyan, or neon gradients.
- No default cream-and-serif editorial imitation. The paper has a deliberate sage cast; if it starts to read as beige, correct it.
- No rounded-everything. Default radius is 3px. Pills are only for compact status labels.
- No icon soup. Icons are optional; text labels come first. Never use an icon without an accessible label.
- No decorative illustrations or emoji in the product UI. Book covers are content, not decoration.
- No centered landing-page layout inside authenticated screens.
- No shadows for hierarchy. Use spacing, type scale, and 1px rules.
- No dark mode as an inverted afterthought. Both themes are designed and tested.
- No motion that delays reading. Only state feedback, focus, and disclosure.
- No uppercase body copy. Uppercase is reserved for short labels and table headers.
- No exclamation marks in UI copy. No “Oops!”, “Welcome aboard!”, or “Let’s get started!”.

## Typography

- **Display:** Fraunces. Book titles, page titles, empty-state headlines, the wordmark. Use optical sizing; avoid fake bold.
- **UI:** IBM Plex Sans. Body copy, forms, tables, navigation, buttons.
- **Mono:** IBM Plex Mono. Copy codes, barcodes, ISBNs, and other identifiers.
- **Scale:** 12 / 13 / 14 / 16 / 18 / 22 / 28 / 36 / 48 px. Don’t invent in-between sizes.
- **Line height:** 1.5 for body, 1.15 for display, 1.35 for dense table text.
- **Measure:** 62–72 characters for prose. Tables may be wider.
- **Numbers:** tabular figures in tables, counts, dates, and loan totals.

## Color

Tokens live in `src/app/globals.css`. Never hard-code a hex value in a component.

### Light

| Token | Value | Use |
| --- | --- | --- |
| `paper` | `#eceee5` | Page background; archival paper with a sage cast |
| `surface` | `#f6f7f0` | Inputs, raised rows, quiet panels |
| `ink` | `#1b1d18` | Primary text |
| `muted` | `#656a5e` | Secondary text, metadata |
| `line` | `#cdd2c4` | Hairline borders |
| `accent` | `#1f4d3a` | Primary actions, links, focus |
| `accent-strong` | `#15372a` | Hover/pressed primary |
| `accent-contrast` | `#f2f4ec` | Text on accent |
| `danger` | `#8a2f2f` | Destructive and overdue states |
| `warning` | `#8a5a1f` | Due-soon and attention states |
| `success` | `#2f6b4f` | Returned/available states |

### Dark

| Token | Value | Use |
| --- | --- | --- |
| `paper` | `#141713` | Page background |
| `surface` | `#1b1f1a` | Inputs, raised rows |
| `ink` | `#e7eadf` | Primary text |
| `muted` | `#a0a796` | Secondary text |
| `line` | `#353b31` | Hairline borders |
| `accent` | `#93c0a7` | Primary actions, links |
| `accent-strong` | `#b6d8c4` | Hover/pressed |
| `accent-contrast` | `#102019` | Text on accent |
| `danger` | `#d98b8b` | Destructive and overdue states |
| `warning` | `#d3a866` | Due-soon |
| `success` | `#8fc7a8` | Returned/available |

Status is never colour-only. Pair it with a word: **Available**, **On loan**, **Overdue**, **Lost**, **Damaged**, **Withdrawn**.

## Layout

- Page shell: max width 1200px, 24px gutters on mobile, 40px on desktop.
- Auth screens: two columns at `lg`; editorial statement on the left, form on the right. On mobile, only the form and wordmark.
- App screens: compact top bar, then content. No permanent sidebar in v1.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96px.
- Tables: full-width, 1px row rules, 12px vertical padding, no zebra stripes, no outer card.
- Forms: labels above inputs; hints below; errors directly under the field with `aria-describedby`. Never use placeholder text as a label.
- Empty states: one clear sentence, one action. No illustrations.

## Components

- **Button:** 3px radius, 40px default height, 32px compact. Primary uses forest fill. Secondary uses a hairline border. Ghost is text-only. Destructive uses danger colour, not a red fill.
- **Input:** 40px height, transparent or surface fill, 1px line. Focus uses a 2px accent outline with 2px offset.
- **Status label:** small uppercase label with a 1px border and 2px radius. Not a solid pill.
- **Book cover:** 2:3 aspect ratio. If no cover, show a typographic placeholder with the title in Fraunces on the surface colour. Never use a generic book icon.
- **Data table:** header in 11–12px uppercase with letter spacing; body in 14px; numeric columns right-aligned.
- **Toast/inline notice:** a hairline-bordered strip, not a floating rounded card.

## Motion

- 120–180ms, ease-out.
- Animate opacity and small translations only. No bounce, spring, parallax, or auto-playing carousels.
- Respect `prefers-reduced-motion`.

## Accessibility

- WCAG AA contrast in both themes.
- Every interactive element is keyboard reachable with a visible focus ring.
- Forms are complete with labels, descriptions, and error text.
- Tables use real `<table>` semantics.
- Dialogs use Radix primitives; never hand-roll focus trapping.
- Barcode and copy-code inputs accept scanner input (keyboard wedge) without special JS.

## Voice

Plain, specific, calm. Sentence case. Say what happened and what to do next.

- Good: “This copy is already on loan. Return it before withdrawing it.”
- Bad: “Oops! Something went wrong.”
- Good: “3 books due this week.”
- Bad: “You’ve got 3 books due! 📚”
