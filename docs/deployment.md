# Deployment

Status: **interim (bootstrap)**. This document describes how the repository
deploys today and how it will transition to the production deployment model
defined in `implementation-plan.md`.

## Why the previous deploy failed

Vercel builds from the repository root with the **Other** framework preset:
it runs `npm install`, then the root `npm run build`
(`npm run build --workspaces --if-present`), and then looks for a static
output directory. At bootstrap there was no deployable output at all, so the
build failed with `[STATIC_BUILD_NO_OUT_DIR]` (no `public` directory found).

## Current deployment (interim static status page)

- `vercel.json` pins `outputDirectory` to `public/`.
- `public/index.html` is a dependency-free, single-file Persian RTL status
  page describing the project, target platforms, red lines and documentation.
- The page is fully passive: no database, no environment variables, no
  outbound requests to any platform. This keeps the deployment aligned with
  the project red lines (no secrets in the repo, no real platform traffic
  outside the worker).
- CI is unaffected: ESLint only lints JS/TS sources and Prettier checks the
  HTML/JSON files, both of which are formatted.

## Node version note

The root `package.json` declares `"engines": { "node": ">=22.0.0" }`. Vercel
resolves this range to the newest matching major and auto-upgrades when a new
major is released (hence the build-log warning). Pin `"node": "22.x"` in a
follow-up change if you prefer a deterministic runtime; CI already pins
Node 22 explicitly.

## Transition to the production deployment model

When the Next.js web shell lands in `apps/web` (per the implementation plan):

1. The Vercel project **Root Directory** moves to `apps/web` (or an equivalent
   `vercel.json` build configuration replaces this one), and the interim
   `public/` output is removed.
2. Preview deployments use preview env vars and a **non-production database
   branch**; production deploys happen only after a human-approved merge to
   `main`, with backward-compatible migrations and Vercel rollback available.
3. Long-running, session-bearing sync stays on the **external worker VM with
   an Iranian egress IP** — never on Vercel Functions (hard execution-time
   limits), as recorded in the architecture decision in
   `implementation-plan.md`.
4. Hourly validation ticks arrive via **Vercel Cron** once the job queue and
   the tick endpoint exist.
