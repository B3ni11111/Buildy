> Purpose: how Buildy's look changes with the theme (light or dark) and the time of day (day or night), including the three looks of the 3D building.

# Themes and time of day

Decided with the user on 2026-11-17 and 2026-11-18 while building the mobile prototype (`mobile/prototype/index.html`). This is a prototype so far; the real frontend does not have it yet. Shared visual rules stay in `docs/designRules.md` (flat colors, solid side shades, no blur); this file is about which colors and which building model show when.

## Two independent switches

| Switch | Values | Who decides |
|---|---|---|
| **Appearance** | Light, Dark, Auto (follows the phone) | the user, in Settings |
| **Time of day** | Day, Night, Auto (by the clock) | the building's night hours, which will be sent from the server later |

In the prototype the night hours are a placeholder (20:00 to 06:00) and the default is Day, so nothing changes by surprise. A "Time of day" row in Settings, under Prototype, forces Day or Night for testing.

## What shows in each combination

| | Day | Night |
|---|---|---|
| **Light** | White surfaces on the green. **Day** building. | The whole app dims: the page goes to a darker green and the white surfaces turn a little grayer. **Night** building. |
| **Dark** | Black page, dark gray surfaces, green for primary things. **Dim** building. | Same UI as dark by day. **Night** building. |

Dark mode at night changes only the building. Light mode at night changes the page and the surfaces too, so the night building never sits on the bright day UI.

## UI palettes (tokens)

Components use the color tokens (`--white-1`, `--white-2`, `--white-3`, `--gray-1`..`--gray-3`, `--page`, `--edge`, `--title-shade`, `--on-green`), never hard-coded colors, so every combination works. Each mode only redefines the tokens.

- **Light, day:** the original palette (`designRules.md`).
- **Dark:** page `#0D0E0D`, side shade (`--edge`) `#000000`, surfaces `#1E201E` / `#2A2C2A` / `#3D403D`, text `#F1F0EC`, secondary text `#A2A59F`, title shade `#2C2E2C`. Green stays the primary color: primary buttons, the + button, selected chips and toggles, the active tab, the money ring and the paid checks. Text on green is always white (`--on-green`).
- **Light, night:** the page is a darker green `#0A6A29` with a darker side shade `#054A1C`; surfaces stay neutral soft white, only a little grayer: `#E8E8E5` / `#D9D9D5` / `#C4C4C0` (a first try with a cream tint read brownish, so no tint). Text that sits directly on the page (small headings, action labels, chips, unselected filter text) turns light `#F1F0EC`. The green primary things (buttons, the + button, selected states) stay the bright green.
- **Kept as day colors in every mode:** the green calculator sheet, and the card that flies into an animation (it starts in the mode's surface color and turns white as it lands on the paper or folder). The animation screens themselves now use the mode's page color (see Animations).

## The 3D building: three looks

- **Day** (light mode): white building on a white plate, clouds, people walking, soft light shadows, lit windows in light green.
- **Dim** (dark mode, daytime): in between. A mid-gray building (`#8A909A`, `#6E747F`, `#565B66`, made a little darker on 2026-11-18) on a darker ground (`#373B41`), gray clouds, people drawn light so they show, darker soft shadows, lit windows in a stronger green. Street lamp off, no moon.
- **Night** (night hours, any theme): a dark moonlit building (`#3E4552`, `#2A2F38`, `#1C1F25`) on a darker ground, with the building casting shadows on the same side as in the day. A bright moon hangs high above the building and spins with the scene, like the clouds by day. No people. The ground floor and entrance are dark; about half of the lit upper windows stay on, in the same green. The street lamp is the only light that changes color: yellow-orange, a dark lamp head with only its underside glowing, a cone of light down onto the street and a warm pool on the ground (never a halo up into the sky). The trees and plants stay dark green.

Soft glows (lamp, moon, window glow) are generated pixel by pixel as gray strength maps, not with browser gradients: iPhone Safari adds random dither dots to gradients, which showed up as green specks.

## Animations

The Rive animations have no background anymore (2026-11-18): the overlay and the coin screen draw the page color of the current mode (day green, near-black in dark, darker green at night), and only the objects are drawn by Rive. In light modes the objects keep their white and cream colors; in dark mode they use a dark set that matches the dark form cards (the form card eases into the paper or folder gray, so there is no color jump), and the V and X mark circles and the coin are dark too (green V, light X). The captions, title shade and Done button follow the mode's tokens. The one exception is the green floor in the Upload error endings, which is still part of the drawing. Details in `docs/animations.md` (Background-free animations).

## Where it lives in the prototype

- `<html data-theme="light|dark">` and `<html data-tod="day|night">`, set by `setThemePref` and `setTodPref` (preferences are kept in the browser).
- CSS: `:root[data-theme="dark"]` and `:root[data-theme="light"][data-tod="night"]` redefine the tokens.
- 3D scene: the `LOOKS` table (`day`, `dim`, `night`) and `applyMode` in the scene script; the scene switches live when either attribute changes.

## Open

- Where the building's night hours come from (server setting per building, or from sunrise and sunset for its city).
- Whether the real frontend (MUI) gets the same tokens.
