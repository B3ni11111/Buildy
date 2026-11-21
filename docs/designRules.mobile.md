> Purpose: the visual and layout rules that apply only to the mobile app (screen size, safe areas, thumb reach, overlays), on top of the shared rules in designRules.md.

# buildy — mobile design rules

Shared rules (palette, typography, the playful minimalism style, motion) are in [designRules.md](designRules.md). This file only holds what is specific to phones. It starts small and grows as the mobile redesign is settled; add a rule here only after the user approves it.

## Canvas

- Design and animate for a portrait phone: artboard **390 x 844**, scaled to fit. Backgrounds extend past the edges so any phone height works.
- Keep the action in the central safe area, away from the notch, the home indicator and the floating tab bar.
- Single column. Touch targets are at least 44px.

## Overlays and feedback animations

- Feedback animations (upload success, too heavy, error) play as a full-screen portrait overlay on the bright green, and only after the action finished (never on the tap).
- Mark (check or X) near the upper third, about y 150 on the 390 x 844 canvas; the caption below it, about y 230, at least 16px.
- Tap anywhere skips to the end. With reduced motion on, show a short fade instead.
- RTL (Hebrew, Arabic) mirrors the layout; the caption text comes from the app (`caption` property).

## To define during the mobile redesign

- Bottom navigation or floating tab bar style and its safe-area spacing.
- Primary button style (flat vs the solid-band "pressable" button) and thumb-zone placement.
- Sheets and dialogs on mobile, and which screens use the bright green background.
- Whether the app green stays `#5C8064` or moves to the animation green `#06D63E`.
