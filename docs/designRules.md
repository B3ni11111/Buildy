# buildy — design rules

> Purpose: the short list of visual rules (colors, fonts, corners, shadows, spacing, style) that keep the app looking consistent.

The code is the source of truth: [`frontend/src/theme.ts`](../frontend/src/theme.ts). Rules are added here only after a style has been settled and approved.

## Feel

Warm, calm, editorial. Muted forest green on warm neutrals, a serif for big headings, generous whitespace. No neons, gradients or heavy shadows.

> Direction update (2026-11-17): the animations settled a new look, "playful minimalism" (see [Visual style](#visual-style-playful-minimalism-flat-25d-2026-11-17) below). The user wants the app itself to move toward it during the mobile redesign. Until it is built, the sections below describe what the code does today; where they disagree with the new style section, the new section is the direction.

## Platforms

These rules are shared by web and mobile. Mobile-specific rules (screen size, safe areas, thumb reach, overlays) live in [designRules.mobile.md](designRules.mobile.md). A separate `designRules.web.md` will be created only when web needs rules that differ from this file.

## Colors (redesign, 2026-11-11, shades not final)

Three colors only, each in 3 shades (light → dark). Use these for everything, including layering and the 3D scene's flat shading. No other hues, no gradients.

| Color | Shade 1 (light) | Shade 2 (base) | Shade 3 (dark) |
|---|---|---|---|
| Green | `#5C8064` | `#3A5A40` | `#2A4030` |
| White | `#FFFFFF` | `#F1F0EC` | `#DEDCD5` |
| Dark gray (never pure black) | `#4B4E4B` | `#343634` | `#232523` |

- Green 1 is the app background behind the Home scene and cards; white cards sit on it.
- Dark gray is for text and small details, never for large building surfaces.
- The exact shades may still change; keep every color behind a token so a change is one edit.
- The old palette (forest green on cream, navy dark mode) is being replaced; `frontend/src/theme.ts` still has it until the redesign is built.

## Animation colors (2026-11-16)

Used in the Rive success animations; motion rules are in [animations.md](animations.md).

| Role | Value |
|---|---|
| Background | Bright green `#06D63E` |
| Green shades (shadows, tiny details) | `#4FE57A` light, `#04A32E` dark, `#036F20` deepest |
| Folder, cabinet and drawers | The three whites: `#FFFFFF`, `#F1F0EC`, `#DEDCD5` |
| Small details (lock, text) | Dark gray from the table above, never large surfaces |

- The bright green is for animations. Whether it replaces the muted app green `#5C8064` is still open; keep every color behind a token.
- The green shades beyond `#06D63E` are proposed, not final.

## Visual style: playful minimalism, flat 2.5D (2026-11-17)

Settled with the user while building the upload feedback animations (`docs/animations.md`). In one line: white shapes on a single bright green, flat colors, rounded chunky forms, depth only from a solid fake side shade, calm continuous motion. Duolingo is the user's closest reference for the feel (gamified, friendly, clean).

**Names for this style (established industry terms, for briefing other tools):** playful minimalism, flat design (semi-flat), flat 2.5D or pseudo-3D (faux 3D), flat or two-tone shading, hard (solid) shadow as opposed to a soft blurred drop shadow, chunky rounded UI, illustration-led UI, gamified UI.

### Look

- **Color:** white objects on one flat bright green background (`#06D63E`, see Animation colors). Dark gray only for small details and text. Deeper greens (`#04A32E`, `#036F20`) only for shade and cracks. No gradients, no black outlines, no other hues.
- **Depth:** a solid side shade, never a blurred shadow. Light comes from the left, so the shade sits on the right (and on undersides). The shade is one flat darker tone of the same object (for white, `#DEDCD5`).
- **Shade geometry:** the shade must share the silhouette exactly. Its outer edge sits on the object's own curve; nothing may poke out above or beside the lit shape (a spike at a rounded tip is a bug). The shade's outer corner radius is slightly smaller than the lit side's (for example 5 against 8) so it reads as thickness.
- **Shape language:** rounded and chunky, with round stroke caps and joins on every stroke. Letters and marks are built from rounded strokes, kept simple and centered in their surface.
- **Marks:** a white circle (about 92px on the 390 wide animation canvas) holding a dark gray X, or a bright green check made of two rounded bars (a single closed path turns into a triangle). Minimal, no extras.
- **Components:** not every component needs the side shade. Use it for key objects and primary actions (for example a pressable button with a solid darker band underneath, the usual "3D button" of Duolingo-like apps). Plain cards and secondary controls stay flat. Keep it minimal.
- **Text:** dark gray on white, white on green. A short caption sits under the mark, large enough to read (at least 16px).

### Motion

- Fluid and continuous: ease-in-out with velocity flowing across keyframes, no stepped or pulsing movement.
- No overshoot and no spring bounce. At most one gentle squash and stretch moment (the cabinet hop).
- Depth by size and position (far is small and high), camera pans instead of cuts, objects may leave the frame on purpose.
- Marks enter with a short fade and a 16px rise (about 12 frames at 60fps).
- Every flow step is its own moment: a clear beginning, one idea, a clear end.
- Reduced motion: replace the animation with a short fade. Tap skips to the end.

### Loading and waiting

- No endlessly spinning wheel. Use a calm illustrated waiting state (for example the folder zooms out and holds still until the result arrives), skeleton screens for lists, and optimistic UI where safe. The pause is part of the design: leave air, do not fill every second.
- The animation never guesses the result: it freezes until the app sends one (success, too heavy, error or no connection).

### Brief for another AI (paste as is)

> Design style: playful minimalism, flat 2.5D / pseudo-3D UI in the spirit of Duolingo. Mostly white elements on one bright green background (#06D63E), flat colors only (no gradients, no black outlines), rounded corners, chunky shapes. Depth is shown with a solid flat side shade (two-tone shading, hard shadow), never a blurred drop shadow; the shade shares the object's silhouette and has a slightly smaller corner radius. Buttons and cards may use a solid darker bottom band like Duolingo's 3D / pressable buttons, but not on every component.
>
> Motion: UI motion design with fluid, continuous easing, no overshoot and no spring bounce, with at most one gentle squash and stretch moment. Use state feedback animations (success, error, too heavy) as delight moments, and illustrated waiting states instead of a spinner, built in Rive.
>
> Tone: clean, professional, clear, slightly toy-like; each step of a flow feels like its own moment.

## Typography

- **Serif** (`Georgia, "Iowan Old Style", "Palatino Linotype", serif`) for h1, h2, page and section titles, and the "buildy" wordmark.
- **Sans-serif** (system UI stack) for everything else, including h3 and h4.
- Sizes: h1 2.5rem · h2 2rem · h3 1.5rem · h4 1.125rem · body 1rem · small 0.875rem. Headings weight 600.
- Body line-height 1.5–1.6. Never go below 12px.

## Corners

MUI multiplies a numeric `borderRadius` in `sx` by the theme's base of 14px.

| Element | Value in code | Actual |
|---|---|---|
| Theme default (Paper, inputs) | `shape.borderRadius: 14` | 14px |
| Buttons | theme override | 10px |
| Cards, dialogs, wizard panels | `borderRadius: 4` | 56px |
| Dashboard tiles, menus, alerts | `borderRadius: 3` | 42px |
| Avatars, dots | `'50%'` | round |

## Surfaces and shadows

- Cards are mostly `variant="outlined"`: a thin divider-colored border and no shadow.
- An elevated card gets a soft two-layer shadow, slightly stronger on hover.
- Buttons have no elevation. A contained button gets a faint green-tinted shadow, plus a 1px lift on hover.
- No background images on Paper.

## Interaction

- Transitions are `all 0.2s ease`.
- Focus: `2px solid` primary outline with a 2px offset. Inputs get a soft 3px primary glow.
- Button text is not uppercased (set per button with `textTransform: 'none'`, not yet in the theme).

## Spacing and layout

- MUI spacing unit is 8px. Section gaps are 24–32px, and card padding 24–32px.
- Touch targets are at least 44px.
- Content uses centered containers (`xs`/`sm` for forms and settings, `md` for the dashboard). Mobile is a single column.

## Icons

- Material icons, mostly the **Outlined** variant.

## RTL

- Hebrew and Arabic mirror automatically (`stylis-plugin-rtl` flips left and right at runtime), so styles are written once, for LTR.
