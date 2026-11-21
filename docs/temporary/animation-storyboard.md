> Purpose: storyboard for the Rive success animations, starting with the document-upload one (folder into a drawer), until the first one is built.

# Success animations: storyboard

Started 2026-11-16. Built in Rive (MCP connected, file open in the desktop editor). Palette only: 3 colors x 3 shades from `docs/designRules.md`, no gradients, no other hues.

## Format: mobile first

- Portrait full-screen overlay. Artboard 390 x 844 (phone), scaled to fit the screen, background extends past the edges so any phone height works; keep the action in the central safe area (away from the notch and the floating tab bar).
- Flight path is vertical-friendly: the folder arcs from the center toward the lower third, where the drawer sits, not across a wide landscape.
- Drawer is wide and low, fitting the phone width with side margins. Caption sits in the lower third, large enough to read (at least 16 px).
- Tap anywhere skips to the end. Respect reduced motion: show a short fade version instead.
- RTL (Hebrew, Arabic): the layout mirrors, and the caption text comes from the app.

## Color change (user, 2026-11-16)

The Stitch frames use a bright green, and the user wants `#06D63E` as the green. Proposed shades, not approved: light `#4FE57A`, base `#06D63E`, dark `#04A32E` (extra deep `#036F20` for tiny details). Whether the app background and the rest of the palette follow is undecided; `docs/designRules.md` stays unchanged until the user confirms a settled look. Colors live as tokens in the Rive file so a change is one edit.

## Principles ("alive" but flat)

- Superseded 2026-11-16: smooth and continuous, no bounce or overshoot; only one soft cabinet hop. Motion rules now live in `docs/animations.md`.
- Liquid green is the transition language: a flat 2D blob that floods in from a point and recedes, never a gradient.
- Shapes are flat and thick, soft corners, no outlines. Shading only by the 3 shades of a color.
- Same skeleton for every flow; only the object, the labels and the destination change.

## Animation 1: document upload (folder into a drawer)

Proposed short version for repeat uploads, about half the length. Tap to skip.

Current build (Rive, artboard "Upload Success", about 4.3 s at 60 fps, plays once). Beats as the user described them on 2026-11-16:

| Beat | Frames | What happens |
|---|---|---|
| 1. Zoom out | 0-34 | The white folder starts large (the form zooming out into a folder) and settles at normal size. |
| 2. Fly out | 34-102 | It flies right in front of us, shrinking, and leaves the frame. The cabinet, small and off the left edge, starts gliding in on a slow curve. |
| 3. Return far | 102-160 | After about half a second it comes back from the same side, tiny (farther than the cabinet), on a curve, narrowing mid-turn to fake a rotation. |
| 4. Approach | 160-174 | It grows toward the cabinet as the cabinet reaches full size. |
| 5. Tilt and drop | 158-188 | The top drawer tilts forward as a parallelogram (hinge at the bottom); the folder drops in from above. |
| 6. Hop and close | 180-248 | One soft cabinet hop, then the drawer tilts shut. |

Still to build: wind lines behind the flight, lock and shine, the smaller caption (for example "Document added"), the liquid flood, data binding for file name and caption.

Original plan (before the choreography changed), kept for the unbuilt beats: a lock pops onto the closed drawer, a soft shine sweeps across, one ring pulse, then the caption settles in; the green liquid floods the whole screen as a transition.

## Colors in the scene

- Background: green 1 `#5C8064` (same as the app), liquid in green 2 and green 3.
- Folder: green 2 body, green 1 highlight, green 3 shadow side. Paper: white 1/2.
- Drawer and cabinet: white 2 and white 3 (white, not dark gray: dark gray is for small details only).
- Lock, keyhole, caption text: dark gray 2, small details only (caption on white, or white on green).

## Inputs the app sends (Rive data binding)

- `start` trigger: fired when the upload has succeeded (not on tap, so it never lies).
- `fileName` text, `caption` text (translatable, Hebrew/Arabic aware: mirror the layout).
- `failed` boolean (later): the drawer stays open and the folder returns, no lock.

The form data is never stored in the animation. The upload goes to the backend as usual, the form resets as usual; the animation is only a visual confirmation.

## Scenarios (user, 2026-11-16)

One ending per outcome of the upload. Every ending has its own text line (success included).

| Outcome | Idea from the user |
|---|---|
| Success | The built folder-into-drawer animation, plus a success caption. |
| File too heavy | A heavy weight and the file fall and break the floor, leaving a crack. |
| Ordinary failure | The folder falls to the ground and digs into it at a diagonal angle, with a shadow, an X and an error text. |
| Connection lost | A steel chain that breaks. |

Heavy ending redone 2026-11-16 after the object rule (`studio/docs/rules/objects.md`): real pictures studied on Wikimedia Commons (bathroom scale, antique tabletop two-pan balance, hanging beam balance). The user chose a two-pan balance standing on the floor, seen straight from the front. A dark "KG" weight (the user's own reference picture: dark gray trapezoid, ring handle, white KG letters) sits in the left pan; the folder lands in the right pan; for about one second they rock up and down against each other; then the folder side slams down and the weight is launched up out of the screen. No floor cracks and no breaking beam in this version.

Earlier decision (superseded): the weight scene is a scale on the floor, below the folder; the camera pans down to show the folder landing on it; the cracks are two thick triangles. All four endings are built (see `docs/animations.md`); text lines are still missing.

Open: exact wording of each text.

## Next animations (same skeleton)

- **Report an issue:** envelope instead of folder; instead of a drawer it flies to the Issues tab icon and drops in.
- Others from `redesign.md` (payment done, signed in, building created, resident added): same layout, different object and caption.

## Open questions

- Caption wording and whether the file name shows.
- Keep the 3.4 s full version for every upload, or full the first time and short after?
- Decided 2026-11-16: the liquid floods the whole screen (grows from the folder's start point, covers the screen in green, then recedes to reveal the drawer scene).
