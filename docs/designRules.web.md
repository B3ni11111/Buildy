> Purpose: the short visual rules of the web app (palette, type, shapes, spacing, components); the code in `frontend/src/styles/web.css` is the source of truth.

# Web design rules

Source: the Figma design (dark mode), saved as `docs/references/web-figma-home-dark.png` and `web-figma-money-dark.png`. The mobile prototype's rules (`docs/designRules.md`) still apply to the upload/report flows and the Rive animations only.

## Principles

- **No repeated functions.** Nothing on a page does what a menu item or another control already does. A card or row opens the thing it talks about, never just a tab.
- **A page is not a copy of the mobile screen.** Lists are tables with search, filters and pages. Sections with several views use tabs (Money). Home is a summary of the state of the building, led by what needs attention.
- **Every page starts the same way:** breadcrumbs (building / section / page), a title, one line of explanation, actions on the right.
- **Dialogs only for short moments** (pay, receipt, door code, report or upload). Everything else is a page with an address. No side drawers.
- Flat: no side shades, no blur, no gradients. Surfaces are told apart by color and a 1px line. Only dialogs have a shadow.

## Palette (tokens in `web.css`)

| Token | Dark (Figma) | Light (ours) | Use |
|---|---|---|---|
| `--bg` | `#0d0f0d` | `#FFFFFF` | page |
| `--rail` | `#101310` | `#F1F6F2` | far-left rail |
| `--surface` | `#1d211d` | `#EBF5EE` | cards, active menu item, side panels |
| `--surface-2` | `#272d27` | `#DCEBE1` | inside a card: inputs, tracks, icon tiles, secondary buttons |
| `--line` | `#303830` | `#D3E3D8` | row dividers, column dividers |
| `--text` / `--text-2` / `--muted` | `#f3f5f0` / `#bdc0bb` / `#888a86` | `#121512` / `#454D46` / `#6F7870` | text |
| `--accent` | `#00d438` | `#00D438` | primary actions, progress, selected building, switch on. **Text on it is dark** (`#0d0f0d`) |
| `--accent-soft` | `#16331f` (text `#78e69a`) | `#CFF3D9` (text `#0B7A2B`) | Paid, In progress, Resolved, live icons |
| `--cta-bg` / `--cta-ink` | `#f3f5f0` / `#0d0f0d` | `#121512` / white | Report or upload, selected filter |
| `--warn` | `#ff7a7d` | `#C62828` | Overdue |

Light mode is derived, not designed in Figma. Night hours (light theme) dim the light palette. The upload and report forms, the coin screen and the Rive animations keep the prototype's green page.

## Type

Inter (Heebo for Hebrew). Page title 40/46 bold (38/44 on tabbed pages). Card title 25 semibold. Body and names 17, menu 18. Muted lines 15 to 16. Small caps labels (table heads, menu section, panel groups) 12 to 13, uppercase, letter-spaced. Figures 36 to 40 bold, tabular numbers.

## Shapes and spacing

- Radius: cards and tables 24, side panels and dialogs 28, buttons and inputs 12 to 14, rail squares 16, pills and switches full.
- Grid: rail 84, menu up to 304, page, right column up to 392 with a 28px margin from the screen edge. Page content is centred (up to 1360px), 24px after the menu line and 32px before the right column.
- Cards: 28px padding, 20px between cards. Table rows 80px high. Menu items 52px high with 10px between them.

## Forms and animation screens

- Upload and report forms: a 720px card centred on the page color, same tokens as the app, big fields (58px, 18px text), pills 44px, button 58px. The card turns into the animation's folder or paper, so its color eases into the object's color on the way.
- Animation screens: dark mode on the page color, light mode on the prototype's green (the objects are white). On wide windows the stage is 20% bigger. **Done** sits inside the stage, only as wide as its text (58px high): under the caption for the upload, under the clipboard for the issue. On the web a successful upload always ends with the folder dropping into the big cabinet (the variant where the folder flies out of the screen is switched off).
- A 2px `--divider` line between the menu and the page; the right column sits 28px from the screen edge and scrolls inside its panel.

## Components

- **Figures strip:** one card, three columns split by 1px lines; label, big number, progress bar (85% of the column) or a short line.
- **Needs attention row:** 44px icon tile, title, one line, a status pill plus a quiet note, chevron. Footer line with the key number.
- **Tables:** uppercase head, 1px dividers, columns sized with fr ratios (1.27 / .5 / 1 / .45), 6 rows per page with "1–6 of 24" and page numbers.
- **Status pills:** Paid, In progress, Resolved = soft green with a check; Unpaid, Open, Part paid = neutral; Overdue = red tint.
- **Switch:** 48x28, knob 22. On = accent with a dark knob; off = gray with a light knob.
- **Buttons:** primary = accent; secondary = `--surface-2`; the one white (black in light) button is "Report or upload". Selected filter pill = `--cta-bg`; selected segment in settings and "View as" = accent.
