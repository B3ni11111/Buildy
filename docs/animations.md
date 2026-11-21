> Purpose: how Buildy's animations are conceived and built in Rive: the concept, the motion physics and logic, the easing method, and the tool gotchas.

# Animations

Decided with the user on 2026-11-16 while building the document-upload animation (folder into a drawer). Working storyboard: `docs/temporary/animation-storyboard.md`. Colors and shapes follow `docs/designRules.md`; this file is about motion. (Compacted 2026-11-20: same content, duplicates merged.)

## Concept

- Animations confirm a finished action (upload done, payment done, issue reported). They are visual only: the real work (saving, form reset) happens in the app and never waits on, or lives inside, the animation. They fire only after the action succeeded or failed on the server, never on the tap.
- One skeleton, many flows: same camera, depth and timing; only the object, destination and caption change (folder and drawer for a document, paper/pencil/clipboard for an issue, coin for a payment).
- Flat 2D that implies depth: depth comes from size, height on screen, speed and a visible side face, not shading. Mobile first: portrait artboard 390 x 844, the action in the central safe area.

## Rules for every new animation (user, 2026-11-17)

Follow these before improvising; if something seems to need a different approach, ask first.

**Process**
1. Story first: the user names the flow and objects (and may send Stitch frames as the look reference); agree what happens in each outcome before drawing.
2. Object approval: every new object goes through `studio/docs/rules/objects.md` (talk, real pictures from the web, understand the structure, ask how it should look, build a still model); the user approves the still model before any keyframe. Re-capture, check zoomed and re-show after each change. Never build from a bare name ("a scale" has many meanings).
3. Build in its own Rive file and artboard (390 x 844), animate, wire the state machine, add test buttons, export, test in a real runtime, then show.

**Look** (details in `designRules.md`)
- No background in the artboard (see Background-free animations). Objects in the three whites with a flat side shade on the right and underside (`#DEDCD5`); light gray (`#C4C2BB`, shade `#A3A19A`) only for small metal parts; dark gray only for tiny details (pencil tip). No outlines, gradients or blurred shadows. Rounded, chunky, simple shapes. A white object crossing a white surface needs its flat underside shade or it vanishes.
- One object, one copy: each real object exists once (one clip, fixed on the clipboard); no hidden duplicates or stand-ins unless the user approved it.
- **No text in Rive** (no Text objects, fonts or images): captions are HTML in the app (app font, translatable, RTL). Keep the caption zone (about y 214–240) clear.
- **The mark has one fixed place in every animation:** a 92 px white circle (flat `#DEDCD5` shade 5 px below) centered at x 195, y 150, holding a green check (two rounded bars) or a dark gray X; same size and entrance everywhere (a short fade with a 16 px rise, only after the action has landed). Each scene's last frame keeps this spot and the caption zone free.
- **Captions never cover the animation** (at least not its last frame): between the mark and the object (from about y 200 down), a bold title plus one short line, appearing together with the Done button once the mark is in.

**Motion** (feel, physics, easing below)
- Smooth and continuous: no bounce, overshoot, vibration or wobble; at most one soft hop or dip on landing (the user likes the single gentle cabinet hop with light squash and stretch). Speed has a curve, but it flows across keyframes: never ease to a stop at every key (reads as small steps).
- Think in a camera world: far is small and high, near is big and low; objects may leave the frame and come back; the camera pans instead of cutting; things arrive from where they plausibly live. When asked for slower or faster, scale the whole timing, not one key.

**Structure** (one Rive file, one state machine)
- States: Intro (the submitted thing turns into the object), a waiting state, then one ending per outcome. A view model holds `outcome` (0 waiting, 1 success, 2+ failures), set by the app when the server answers; the animation never guesses.
- The waiting state is the loading indicator. A loop (the pencil writing) always plays one full pass before any ending (transition exit time = one pass) and keeps looping until the answer arrives; a hold (the folder freezing) always lets the Intro finish first (absolute exit time = Intro length).
- Every ending keys every property it relies on, and every animation keys hidden scenes to hidden, so endings never leak into each other. Base opacity of the floor scenes (Error scene, Error mask, Heavy scene, badge) must stay 0, or the floor shows during the Intro.
- Variants of one outcome (success A and B) use random transitions with weights; the source state's random flag (state property 536 = 1) must be on, or the runtime always takes the first valid transition (success B never played until fixed on 2026-11-17).

**In the app**
- **Responsive to every screen:** never crop; contain at the same proportions on any phone or window, below the status bar, measured against the visible viewport; continue the background and floor to the screen edges in code (floor pixels only, 2 px overlap, every frame); resize the Rive drawing surface after every size change, or it looks zoomed in. Checked at 320x640, 390x844, 430x932, 540x844, 700x700. Every new animation reuses the same overlay (`rfb` in the prototype), so this comes for free.
- **The form becomes the object:** on submit the real form card zooms out and flies onto the object resting in the animation (a folder, a paper), in code, then the Rive file is released. The file waits in its first pose until then (an Idle state held by a `hold` boolean that defaults to true; the in-file test buttons release it), so the runtime's loading logo and the start are never seen. Tap skips to the end; reduced motion gets a short fade.
- The web runtime first draws a short Rive logo on black (about 2 s); the prototype keeps the canvas hidden until the artboard appears. Check whether a paid plan or a runtime option removes it.

**Testing**
- Test buttons in the file: one small circle per outcome (a listener setting `outcome`) to try each ending in the editor; hide (opacity 0, listeners kept) or delete before shipping.
- The editor can't simulate while a timeline is open, so export the `.riv` and play it in a browser (`motion/<name>/preview.html` with outcome buttons) for every ending, including an answer that arrives early and one that arrives late. Exports live in `motion/<name>/<name>.riv`; re-export after every change.
- Restore every value changed only for a capture right away (a clipboard left at opacity 0 once broke a whole test run).

## Test before showing (user rule, 2026-11-16)

Never send a result I have not checked myself. Look at the captured image of the exact thing and magnify small details (temporarily scale the object up 4–5 times, capture, restore); judge letters, marks and icons at the size the user will see AND zoomed. Check every shape is what it should be (a check mark is not a triangle, a G is not a pac-man). `createShapes` closes every path, so build open strokes from separate 2-point paths or rotated rounded rectangles, with round caps and joins (stroke properties 48 and 49 = 1). If something can't be checked (the editor shows frame 0, not playback), say so plainly.

## Background-free animations (2026-11-18)

The app has dark and night modes (`docs/themes.md`), so the animations hold only the moving objects on a transparent 390 x 844 artboard (positions and the mark spot unchanged); the app draws the background (the `rfb` overlay color is a token per mode: day green `#06D63E`, near-black dark page, darker night green). A new look costs a color value, not a re-render.
- **Done for both animations:** `motion/upload-feedback/upload-feedback-nobg.riv` and `motion/issue-feedback/issue-feedback-nobg.riv` (old green exports kept). The overlay, the issue form flight and the coin screen all use the mode's page color. Checked in light, dark and night, on a phone shape and a wide window.
- **Recipe:**
  - The green was the artboard's own fill (issue) or a full-screen `Background` shape plus a hidden dark artboard fill (upload). Switch off the fill's `isVisible` (key 41), don't delete.
  - Anything that only matched the background must be rebuilt, or it shows as a green dot: the clip ring's "hole" was a green disc, now a real hole (the circle moved into the ring shape and the ring shade, fills with even-odd rule, `fillrule` key 40 = 1).
  - A darker-green ground shadow (cabinet) becomes black at about 24% (`#3D000000`). The check's green `#06D63E` and the dark X are object colors and stay.
  - The tiny test canvas that detects "the artboard is up" must be cleared before each frame (otherwise old opaque Rive-logo pixels stay). Without a background the test is: top-left corner transparent and the paper or folder white in the middle. The Rive canvas must be transparent, and the loading logo hidden by the overlay until the artboard appears.
- **Dark objects:** not shared between modes. Each animation has a second export, `upload-feedback-dark.riv` / `issue-feedback-dark.riv` (loaded when the theme is dark); the light file serves light mode by day and by night. Two renders per animation, never one per look.
  - Palette by role (values and file ids in `motion/dark-palette.json`): faces `#282A28` (the form card `#1E201E` eases into it during the flight), recessed panels `#1B1D1B`, backs and side faces `#212321`, flat edge shades `#0A0B0A`, lines and handles `#494C49`, metal clip `#5A5D5A` (shade `#3A3D3A`), pencil body `#3B3E3B` with wood `#66696B`; the coin follows it. The V and X circles are dark too (face gray, dark edge); the V stays green, the X turns light `#D9DBD9`. Never recolored: green floors, shadows, hidden test buttons, the V's green.
  - Making a dark file: with the light master open, recolor fills and strokes by id (`path_editor setPaints`), export `*-dark.riv`, then restore the light colors. A white-on-white fill (the folder's highlight strokes) becomes a visible line in dark and must be recolored too. Rive tools only edit the tab in front: bring the right file forward first.
- **Still true / open:** the floors of the Upload error and Too heavy endings (`Ground front`, `Ground`, `Sink mask`, cracks) are opaque green objects (the folder sinks into the floor behind a same-colored mask), so on the dark page they show as green. Open option: drive the floor colors from the app through a view-model color property so the floor follows the mode.

## Feel and physics (the drawer scene)

- **Far is small and high, near is big and low.** The cabinet exists from the first frame, small and off the left edge, never faded in; it slides in and grows on a slow curve while the folder is away, like a camera following the folder.
- **Depth by size.** The folder zooms out, flies right and leaves the frame, goes farther than the cabinet (tinier), returns from the same side on a curve and grows approaching the drawer; narrowing its width mid-turn fakes a rotation. Things may leave the frame on purpose.
- **Hinge at the bottom.** The drawer tilts forward on its bottom edge; the folder is dropped in from the top.
- **Tilt is a skew, not a rotation:** the front becomes a parallelogram (bottom edge fixed, top edge shifts sideways away from the cabinet's visible side face and shortens to about 60%). The handle follows the top edge, level.
- **Hop on landing:** the cabinet hops once (squash, stretch, soft landing; its shadow shrinks), then the drawer closes by reversing the tilt.
- **Layering:** the dropped folder sits inside the cabinet group between the drawer front and the cavity, so the front hides it as it closes; a second copy flies around the screen and at the handoff pose (same place and size) the flying copy hides and the inner one shows.

## Scenarios and state machine

One Rive file, one state machine (`State Machine 1`), one ending per outcome (2026-11-16). View model `UploadResult`: `outcome` 0 waiting, 1 success, 2 file too heavy, 3 error or no connection; `fileName` and `caption` text properties. The Intro ends in the rest pose; success starts at frame 34 of its own timeline (work area) so it continues without a jump from zero speed; the Intro-to-ending transition uses an absolute exit time equal to the Intro length, so an early result still waits.
- **Success variants:** `Upload success` (A, cabinet slides in from the left) and `Upload success B` (a big cabinet, scale 170%, rises from the bottom edge, about three quarters visible; the folder shrinks and drops into the top drawer; same hop and close). Both transitions test `outcome == 1`; `randomWeight` 3 for B and 2 for A (B about 3 in 5). A's folder path was resampled (Gaussian-smoothed, a key every 2 frames from frame 34 to 174, linear interpolation) because per-waypoint keys made uneven speed ("pulses").
- **Too heavy (2):** the camera pans down to a two-pan balance on the floor with the KG weight in the left pan; the folder lands in the right pan; the two sides rock twice (about 1 s); a short slow creep and a pause build tension; the folder side slams down and the weight is launched out of the screen spinning. Three thick, jagged cracks of different lengths grow from the foot of the scale at different angles, like sun rays (user's red sketch), not straight down or parallel. Weight lettering is a clean K and G.
- **Error (3):** the folder falls tilted (scale 65%, about -22°, final pose x 86.5, y 570.5 placed by the user) and digs into the ground with a shadow beside it, then the X badge. Layers back to front: background, floor (tall block, top at about two thirds of the screen), dig shadow, folder, `Error mask` (a floor-colored rectangle from y 665 down, moving with the camera pan) hiding the folder's lowest part so it looks sunk in.
- **Connection lost (4) was dropped 2026-11-16:** the app sends outcome 3 for connection problems too, with its own caption (chain, state, transition, animation, button and listener deleted). A new chain model (alternating face-on and edge-on oval links) awaits approval if ever wanted.
- **Issue report animation (2026-11-17)**, a separate file, artboard `Fix issue`, export `motion/issue-feedback/issue-feedback.riv` (`preview.html` plays it; launch config `issue-preview`, `node serve.js`, http://localhost:3011). View model `IssueResult`, `outcome` 1 success, 2+ error. Idle (held by `hold`) shows the paper in place; in the app (Report an issue is its own full page) the form card zooms onto the paper in code, then `hold` goes false. Intro: the pencil comes in. Writing (loop): the white pencil writes 4 lines in one smooth pass (about 2 s), the lines fade, it restarts; endings wait for a full pass (exit time 2100 ms). Success: the pencil leaves right, the clipboard (its clip is part of the board, the only clip, above the paper) rises from the bottom under the paper and dips once, then the green check (y 150). Error: the board rises the same way but bounces off up and left, tilting, and falls out of the bottom; the paper stays alone; then the X. Two test circles (green dot success, dark dot error).
- Board group gotcha: a group made by wrapping objects gets its origin at their center (Board y 127.5), not 0; key positions relative to that real rest value.

## Easing method (smooth across keyframes)

- `cubicValue` interpolation with handles x1 = 1/3 and x2 = 2/3. Pick a tangent m at every key by monotone cubic Hermite (PCHIP): zero at the first and last key and at any peak or valley, otherwise the weighted harmonic mean of the neighbouring slopes. For a segment of duration d and change D: y1 = (m_start·d/D)/3, y2 = 1 − (m_end·d/D)/3; if D is 0, y1 = 0 and y2 = 1. Continuous velocity through every key, no overshoot. Plain ease-in-out per segment only for a single move between two keys (cabinet zoom, drawer tilt); a slow zoom-in uses a strong ease.

## Rive and tool gotchas

- Scale, opacity etc. are percentages in the editor (100 = normal; a scale of 1 is 1%). Animation duration is in frames (property 57, 60 fps). Draw order: the first child in the hierarchy is the front.
- A node's x/y is its origin: imported SVGs and groups have it top-left, parametric shapes at the center; scaling and rotating pivot on it, so compensate position to scale about another point.
- A property held before its first key keeps that key's value: put a key where a value must start.
- Deleting and adding keys at the same frames in one call can reuse ids and lose the new keys: delete in one call, add in the next.
- A rounded-rectangle drawer front can't skew: use a path with four straight vertices and a corner radius and animate the vertices.
- The editor's play button plays the active artboard (a leftover empty artboard made play do nothing); the state machine's play button is at the left of its panel. The headless simulation can't run while a timeline or state machine is open.
- New shapes sometimes render at the artboard origin until touched: nudge x by 0.001. An empty group created with x/y may end at 0,0 after wrapping: check and set again.
- Source art route: Stitch to Figma (real vector layers), download as SVG, upload to Rive as an editable shape hierarchy; don't redraw the user's art, change only what they ask.
- The editable source is the Rive cloud file "Untitled" (the free plan can't export the editable `.rev`); runtime exports are in `motion/`. The exported `.riv` files are embedded in `mobile/prototype/index.html`; captions are HTML over the canvas at about 25% height.

## Status and next steps

- Built: all endings above (never verified by playing in the editor, only in runtime previews and the prototype), the issue animation, background-free and dark versions of both, the coin screen (HTML/SVG, light and dark).
- Not built: wind lines, lock and shine, liquid flood, the envelope variant. Captions inside Rive aren't possible with the tools (the app draws them). To do: bring the animations into the real frontend after the app design; ask whether the dark/cream palettes go into `designRules.md`; floor color following the mode; remaining animations list in `docs/temporary/todo-next.md`.
