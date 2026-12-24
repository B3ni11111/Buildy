> Purpose: spec and gaps for the open demo building (for recruiters) versus real buildings.

# Demo building vs real buildings (2026-12-24)

## The spec (from the user)

- **Demo building:** every feature works, payments included (demo Pay, mark paid, log, settings).
- **Real buildings:** payments are marked "coming soon".
- A signed-in user joins the demo building from the place where they copy their user id.
- A notice on screen says it is not a real building, and that what other users add is deleted after 24 hours.
- Fake content stays all the time, so the building looks lived in.

## Decisions (round 2, 2026-12-24)

- **A lived-in fake building:** many fake neighbours with apartments, issues, documents and past months of payments. All of it comes back on every reset.
- **Info button that's hard to miss:** explains again that this is a fake demo building.
- **Floating island on every building page** (not on forms, settings or flows): says this is the demo building.
- **Entry from the buildings rail**, open to everyone (also people who already have buildings), with its own colour. It's an example building to look at.
- **Visitors choose a role when they join:** resident or committee head. Not committee head for everyone.
- **No real harm possible:** a visitor can't remove or block other visitors. What they change (remove fake people, edit things) isn't real and is undone at the next reset. Nothing a visitor saves lasts past the reset. (My reading; confirm.)
- **Visitors may see each other:** fine.
- **Real buildings: payments show "coming soon"**, with a short honest note: Buildy is a very small project; if you want in-app payments, email us.
- **How "coming soon" looks:** the payment buttons stay in place but disabled and grey, with a layer on top saying it's a feature that comes later.
- **Contact email:** a separate Buildy address, not opened yet. Build it as one setting (e.g. `VITE_CONTACT_EMAIL`); the "email us" link stays hidden until it's set.

## Built (2026-12-24, round 1; superseded where round 2 below differs)

- `buildings.is_demo`, `buildings.demo_reset_at` (migration `20261124000000_demo_building`).
- `POST /buildings/demo/join`: joins with both roles (committee head + resident) and an own apartment; cap 300 members.
- Reset after 24 h with no scheduler (`DemoService.ensureFresh`, claimed by one atomic UPDATE): wipes issues, docs (+ files), payments, notifications, contact links, apartment fee settings; puts back name, description, payment settings and 3 sample issues by the fake neighbour Dana.
- `prisma/seed-demo.ts` creates the building and Dana (create-only), run by the migrate Lambda too.
- Frontend: "Try the demo building" card on the no-building screen; demo notice on Home with hours left.

## Gaps against the spec

1. **Fake content is thin:** only Dana and 3 issues. No fake neighbours or apartments, no sample documents, no past months of payments, so Money and People look empty.
2. **Real buildings don't hide payments yet:** nothing marks them "coming soon".
3. **Notice only on Home**, not on every page.
4. **Join only from the no-building screen.** The user id is also shown in Account settings; someone who already has a building can't reach the demo.
5. **Visitors are committee heads**, so they can remove or block other visitors and Dana. Members are never reset, so this lasts.
6. **Privacy:** visitors see each other's names (and whatever People shows) in the demo building.

## Round 2 built (2026-12-24)

All decisions above are built and checked locally: rail Demo button and join dialog with role choice, floating island + info dialog, 14 pretend neighbours with payments, issues and sample PDFs, visitor guards, payments "coming soon" in real buildings. Not done: the contact email (set `VITE_CONTACT_EMAIL` once the Buildy address exists), deploying to staging.
