> Purpose: the plan for taking the new web app (and its money/DB changes) from local to AWS staging.

# Plan: from local to AWS staging

Written 2026-11-21. Staging already runs in AWS (account `603148113576`, `eu-west-1`, see `../build-infra/docs/ARCHITECTURE.md`), but with the OLD frontend and the OLD backend. Everything new is still on this laptop.

## Where things are

| | Local (this laptop) | AWS staging |
|---|---|---|
| Frontend | new web app in `frontend/` (talks to the demo API, so empty on the real server) | old MUI frontend |
| Backend | NestJS with the new money/web changes (uncommitted) | old backend |
| Database | local Postgres, migrations applied | RDS Postgres, old schema |
| Sign-in | dev sign-in (`DEV_LOGIN`) | Google only, no dev sign-in |

## Steps

1. **Local: connect the web to the real backend.** Replace the demo API calls with the real API; sign-in with Google through the Cognito Hosted UI (and the dev picker locally); one person with several apartments; `npm run build` passes (Amplify runs it). Test end to end with the dev users.
2. **Backend fixes the cloud needs.** First admin on AWS (the DB is private, so `admin:grant` cannot reach it); later uploads over 6 MB (presigned PUT).
3. **Commit** (only when asked): backend, frontend and docs as separate commits, on the `staging` branch. Check that the git remote points at `B3ni11111/Buildy` (the repo only has a `mobile-prototype` remote today).
4. **Deploy to staging, backend and frontend together** (the payments API changed, the old frontend would break):
   1. manual RDS snapshot (automatic backups keep only 1 day);
   2. `RUN_MIGRATE=yes ../build-infra/deploy-backend.sh staging`;
   3. push to `staging`, then "Run job" in Amplify (no webhook yet);
   4. test with a real Google account.
5. **Tidy up:** retire the demo server (`buildy-web/backend`) into `buildy-archive`, merge the useful docs, then prod (later, always explicit).

## Rules

- Never push to production; only to `staging`. Terraform apply only on staging, after a shown plan and the user's "go".
- Do not turn on `DEV_LOGIN` in the cloud (the server would accept unsigned tokens). Test roles with one Google admin account and "View as".
- Nothing is committed yet; no deletions without asking.
