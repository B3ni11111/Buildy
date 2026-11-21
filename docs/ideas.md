# buildy — ideas

> Purpose: a brainstorming sandbox. Ideas get dropped here whenever they come up, then discussed in a dedicated session about new features. Nothing here is planned or agreed yet.

How to use it: when the user says "write this idea down", add an entry below with the date and a short title. Claude doesn't act on these ideas or tidy them away.

---

<!-- Newest at the bottom. Format:
## YYYY-MM-DD — Short title
One or a few lines describing the idea.
-->

## 2026-11-11 — Action ring on the building

Tapping the building on Home opens a ring of quick actions. Agreed so far: report an issue, upload a document (no Pay in the ring). Candidates: post a notice to the building, share my ID (resident) or add resident (committee head), contact the committee, start a vote (committee head). Keep it to 4 or 5 actions, and ask whether the ring changes per role. Also: a first-time hint to tap the building, and the building stops turning while the ring is open.

## 2026-11-11 — Bell button to remind residents to pay

On the Money tab, a bell button lets the committee head send a payment reminder to residents who haven't paid this month (all unpaid at once, or one apartment from its row). This is a manual reminder; the earlier payments decision was "no automatic reminders", so it fits as long as the head presses it.

## 2026-11-18 — Dark versions of the Rive animations

The app now has dark mode (black, dark gray, green primary), but the Rive feedback animations (upload, issue report) still have a green background baked in. Make dark versions of them too, after all the regular (light) animations are done.

## 2026-11-18 — Currency set by the committee

All currency signs (shekel, dollar, etc.) come from the committee's choice of currency for the building's payments, instead of a fixed ₪ everywhere.

## 2026-11-18 — Background-free animations (replaces "dark versions")

Build the Rive animations with only the moving objects and no background, and let the app draw the background per mode (day green, dark, darker night green). Then no animation is rendered again just for a color. Details and open questions: `docs/animations.md` (Background-free animations). This takes the place of the earlier "Dark versions of the Rive animations" idea above.
