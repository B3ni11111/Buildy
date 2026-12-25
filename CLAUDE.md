# buildy

Apartment-building resident management app. Backend: NestJS + Prisma + Postgres. Frontend: Vite + React 19 + TypeScript (the dark web design, no UI library). Dockerized locally; runs on AWS (staging live since 2026-11-07, prod not built).

## Where it runs

- **Local:** `docker compose up` (live reload). Still uses the old AWS account's Cognito pool and dev bucket from the gitignored `.env` files; runs migrations and the full seed (demo buildings, mock users, dev sign-in).
- **AWS staging** (account 603148113576, `eu-west-1`): frontend on Amplify (`staging` branch), backend as a container Lambda behind a function URL, RDS Postgres, S3 files bucket, Cognito with Google. Infra is Terraform in the sibling repo **`../build-infra`**; read `../build-infra/docs/ARCHITECTURE.md` for the full picture, deploy steps and gotchas.
- **Cloudflare Pages (main site, `buildy.bennybar.dev`):** project `buildy`, builds `frontend/` on every push to `staging` (`npm run build:cloudflare`, public values in `frontend/.env.cloudflare`). Prefer Cloudflare over Vercel. New site addresses must also be added in `../build-infra/env_staging.tf`.
- **Deploying:** frontend = push to `staging` + start the Amplify build; backend = `../build-infra/deploy-backend.sh staging` (`RUN_MIGRATE=yes` also runs migrations). Pushing to GitHub does not update the backend.
- Backend code that exists only for AWS: `backend/src/prisma/database-url.ts` (DB URL from Secrets Manager), `backend/src/migrate-server.ts` (`RUN_MODE=migrate`), `backend/prisma/seed-cities.ts` (cities only; the full seed must never run on AWS). The Dockerfile `CMD` only starts the server; `docker-compose.yml` overrides it locally to migrate + seed.

## The idea

Buildy replaces the WhatsApp group, the paper notes and the personal bank account of the person who runs a building (usually the committee head, or a management company). One place per building where:

- **People** are known: who lives where, owner or renter, who manages (added by user ID, never self-join).
- **Problems** are visible: issues with a status and history, so nothing is lost in chat.
- **Documents** are kept: rules, contracts, and later **receipts for maintenance bills**.
- **Money** is clear: each apartment has a monthly fee, the committee head sees *collected / goal* for the month, and each resident sees only their own part.

The core value is **trust and transparency** between neighbours and the people managing the building. Privacy stays strict: residents never see other residents' payment state.

Money roadmap (design every step so the next one fits without a rewrite):
1. **Demo payments** (now): fixed fee per apartment, the head marks paid or "select all", resident has a fake instant Pay button. Real DB data, no real money.
2. **Record-only** (decided 2026-12-24, for going public): residents pay the building directly (Bit/PayBox, transfer, cash), the head records it; Buildy never holds residents' money. In-app card payment shows as "coming soon".
3. **Building's own provider** (later): each building connects its own payment provider account, money goes straight to the building, the provider confirms payments. Payment rows stay provider-neutral (provider, external reference, status).
4. **Money out**: receipts and maintenance bills uploaded through Documents become expenses, so the budget turns into a real balance (money in vs money out).

Details of the payments interview and open questions: `docs/temporary/payments.md`.

## The web frontend (`frontend/`)

Vite + React 19 + TypeScript (not strict), plain CSS (`src/styles/prototype.css` = the prototype's components, `web.css` = the web layout and tokens). Everything runs on this repo's backend; there is no other server.
- **Data layer:** `src/auth.ts` (Cognito Hosted UI + Google, silent refresh; dev "sign in as" mock users with `VITE_DEV_LOGIN`), `src/api.ts` (one `http()` with the token and the admin's `X-View-As`), `src/backend.ts` (reads the real endpoints and builds the one `state` object the pages draw: `people` = one row per person, `apts` = one row per apartment for the committee, `months` from the payments log, `myApts` for a resident; plus `act.*`, one function per change), `src/store.tsx` (session, building list, `refresh()`, `mutate(fn)`, routes and dialogs).
- **Pages and flows:** `src/pages`, `src/components`, `src/flows` (sign-in, welcome, no building yet, create building). A person can have several apartments and an apartment an owner and a renter; People lists persons, Money lists apartments.
- **Legacy islands** (`src/legacy`): 3D building, Rive upload/report animations, Hebrew translator, app tour. They find their markup by id; write UI text in English and add Hebrew to `translator.js` (`NEWD` / `NEWD2` blocks).
- **Env:** `VITE_API_URL`, `VITE_COGNITO_DOMAIN`, `VITE_COGNITO_CLIENT_ID`, `VITE_COGNITO_SCOPE`, `VITE_DEV_LOGIN` (dev only), `VITE_CONTACT_EMAIL` (optional: the "tell us" link under payments coming soon; hidden while empty). `npm run build` = `tsc --noEmit` + `vite build`; build tools sit in `dependencies` because Amplify installs with `--omit=dev`.
- **Admin-only controls:** View as, Demo answers (force a failed pay/upload/report screen), Admin console. Only committee head and resident are offered (management company later); card is the only payment method.

## Docs map

Follows the global docs layout and rules in `~/.claude/CLAUDE.md`.

| File | Purpose | Update when |
|---|---|---|
| `README.md` | For outsiders: what the product does, features | A feature ships |
| `docs/dataStructure.md` | Current database structure: tables, relations, role hierarchy | Same day as any schema/role change |
| `docs/designRules.md` | Shared visual rules (web and mobile): palette, fonts, corners, shadows, the playful minimalism style | Only after the user approves a settled style |
| `docs/designRules.web.md` | The web app's look from the Figma design (dark, light, night): palette, type, shapes, components; references in `docs/references/` | Only after the user approves a settled web style |
| `docs/worklog.web.md` | History of the web design and the old demo server (read-only background) | Rarely; new decisions go in `docs/worklog.md` |
| `docs/designRules.mobile.md` | Mobile-only rules: canvas 390 x 844, safe areas, thumb reach, feedback overlays | Only after the user approves a mobile rule |
| `docs/temporary/cloud-plan.md` | The plan from local to AWS staging (web app, money schema, deploy order) | A step is done or the plan changes |
| `docs/themes.md` | Light and dark themes, day and night time of day, the three looks of the 3D building, how animations follow | A theme, palette or building look is settled |
| `docs/worklog.md` | Decisions, gotchas, architecture notes | Any notable change |
| `docs/animations.md` | How animations are conceived and built in Rive: concept, motion physics, easing, tool gotchas | An animation rule or technique is settled |
| `docs/ideas.md` | Brainstorming sandbox for future features | When the user says to note an idea |
| `docs/temporary/` | Working notes for the current iteration | Ask before deleting once the work is done |
| `backend/README.md` | Backend module map (`src/`, `prisma/`), access rules, API, env vars | Backend modules/routes/env added or restructured |
| `TEST_DATA.md` | The local dev seed: mock users and demo buildings | The seed changes |
| `../build-infra/docs/ARCHITECTURE.md` | (other repo) How Buildy runs on AWS | Infra or deploy changes |

Keep this table in sync with what exists.

## Skills

Skills are installed with the `skills` installer into `.agents/skills/` (the full taste-skill pack, tracked in `skills-lock.json`). Only those symlinked into `.claude/skills/` are active for Claude: `design-taste-frontend`, `minimalist-ui` and `impeccable` (pbakaus/impeccable, added 2026-10-22; its `scripts/impeccable` launcher downloads a binary on first run, which has not been run), calibrated by `.claude/guide/design.md` (a warm minimalist, editorial aesthetic that matches `docs/designRules.md`). There is no `.claude/agents/` folder, so no custom agents.

## Workflow rules

- Never push to production — only push to the `staging` branch.
- Test locally via `docker compose up` (live reload) before pushing to staging; keep the compose setup working.
