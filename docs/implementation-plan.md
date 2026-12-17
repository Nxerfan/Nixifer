# Nixifer — Implementation Plan

Version: 0.1 (bootstrap)
Last updated: 2026-12-18
Maintainer: @Nxerfan

## 0. Scope, sources and evidence policy

The upstream research document is a **guide, not a specification**. Only its
Executive Summary and Chapters 1–4 are currently available; **Chapters 5–21
are missing**. Therefore:

1. Statements derived from available material are cited inline, e.g. `(Ch.2)`.
   Chapter citations mirror the mapping given in the project brief; where the
   mapping itself cannot be verified against the document (missing chapters),
   the item is additionally tracked in `docs/open-questions.md`.
2. Decisions we can responsibly infer are marked `INFERRED` and, when first
   implemented, must be backed by an ADR (`docs/adr/NNNN-*.md`).
3. Anything that cannot be inferred is **never invented**. It is recorded in
   `docs/open-questions.md` and marked in code as
   `TODO(open-question: OQ-XX ...)`.
4. Never fabricate citations to missing chapters (Ch.5–21).
5. Deviations from the research document are allowed only with a written ADR.
   Silent deviations are forbidden. The deliverable is the codebase, not a
   rewritten document.

## 1. Product summary

Nixifer is a **read-only** Persian (fa) RTL web application aggregating
discounted grocery offers from four Iranian platforms:

| # | Platform | Domain | Notes |
| --- | --- | --- | --- |
| P1 | Snapp Market | snapp.market | Guest JSON API (`svc.snapp.market`); vendor directory + vendor product pages; discount fields on offers; hot deals; auth-gated campaigns (Market Party / account-segmented) are feature-flagged |
| P2 | Okala | okala.com | `apigateway.okala.com/api`; public categories; product/search require OTP/Bearer session + Iran geolocation; F5 ASM WAF; ToS contains anti-automation clauses → legal gate |
| P3 | Tapsi Market | tapsi.markets | `apigateway.tapsi.markets/api`; same stack family as Okala; no public catalog; Tapsi OTP + Iran location required; no public reference code |
| P4 | Digikala Jet | digikalajet.com | `api.digikalajet.ir`; many catalog calls return HTTP 466 without browser/session context; MIT-licensed `discount-hunter` is a permitted request-shape reference (attribution required); listing vs checkout discount semantics differ |

### 1.1 Product features

- Unified (all platforms) and per-platform discount views; cross-platform
  merged view.
- Filters: category, subcategory, brand, price range, discount percentage,
  store.
- Full-text search; sorting by price and by discount percentage.
- Custom product groups (user-defined) and smart product groups.
- Cross-platform product and store price comparison.
- Price history per offer/product; inventory/stock status display.
- Manual refresh control.
- **Cross-platform grouping of the same real-world product** (identity
  groups). Identity groups and user groups are different concepts.

### 1.2 Hard product rule

Different package sizes, flavors, or variants of a product are **never**
merged into one identity group. Variant safety outranks match recall. Tests
must cover this invariant explicitly.

## 2. Non-negotiable constraints

1. Strictly read-only: no order, payment, cart, coupon, address mutation, or
   any platform write endpoint may be called. Adapters are reviewed against
   this list before merge.
2. No authentication bypass, CAPTCHA evasion, stealth browser profiles, TLS
   fingerprint spoofing, or rate-limit evasion of any kind.
3. Respect `robots.txt` for every platform. Okala's ToS explicitly prohibits
   automated access: legal review is a **hard gate** for enabling it.
4. No PolyForm-Noncommercial-licensed code may be introduced. MIT-licensed
   third-party code is allowed with attribution retained (e.g.
   `discount-hunter`). The project's own license is Apache-2.0 (see
   `LICENSE` and `LICENSE-POLICY.md`).
5. CI must never perform real scraping: adapters are tested against recorded,
   sanitized fixtures only.
6. No production secrets in the repository or logs; secret scanning runs in
   CI (added alongside the first dependency-bearing PR).
7. The automation agent must never merge PRs, modify branch protection or CI
   secrets, or force-push shared branches.

## 3. Baseline architecture

```
apps/web           Next.js (App Router) on Vercel — Persian RTL UI
apps/worker        Long-running worker on an external VM with an Iran egress IP
packages/adapters  One adapter per platform behind a common interface
packages/core      Domain: identity model, normalization, matching, freshness
packages/db        Schema, migrations, data access (Neon PostgreSQL)
packages/testkit   Fixtures, factories, Postgres test harness
```

- **Single Neon PostgreSQL database is the source of truth.** Redis is not
  required for the initial scope (INFERRED — see ADR when implemented).
- **Why an external worker VM:** authenticated crawling is long-running and
  must egress from an Iranian IP; Vercel Functions have hard execution-time
  limits and cannot host 24/7 sessions.
- **Web → DB ← Worker:** the web app never talks to platforms directly for
  user-scoped data; it reads committed snapshots from PostgreSQL. Guest/public
  catalog reads also flow through worker-produced snapshots (INFERRED — keeps
  egress centralized and observable).
- **Queue:** Vercel Queues when available, otherwise a PostgreSQL-backed
  outbox/job table (default choice for bootstrap; ADR when implemented).

## 4. Per-user, per-address discount model (Ch.3) — read this twice

Discounts on these platforms depend on which platform account the user is
logged into **and** which delivery address is set inside that account.
Scraping is therefore user-context-driven, never a global singleton.

For every `(user, platform)` pair there is an explicit three-state machine:

| State | Meaning | System behavior | UI behavior |
| --- | --- | --- | --- |
| `DISABLED` | No valid session | No user-scoped scraping. Public/guest offers still apply. | Persian i18n copy guiding login to the platform (i18n keys; wording is a product decision) |
| `ERROR` | Logged in but no delivery address set | No user-scoped offers are scraped. **Never** call any "add address"-like endpoint (read-only rule). | Persian error banner guiding the user to set an address on the platform |
| `ACTIVE` | Valid session + address set | Scrape for that address; offers keyed by `(user, platform, address_id)` with `address_id` and observed-at timestamps | Data is current for that address only |

Rules:

- Adapters **verify, never assume**: they expose `getSessionState()` and
  `getAddressState()`, re-checked on the hourly tick, on session refresh, and
  on manual refresh.
- `UNKNOWN` adapter state is rendered as `DISABLED` with a clear Persian
  notice; the system never guesses.
- Session expiry must produce a clean `ACTIVE → DISABLED` transition; stale
  user-scoped offers must be invalidated, never leaked as current data.
- When a user changes their address, offers of the old address must never be
  presented as current.
- Addresses are per-platform, per-account scoped.
- OTP login is completed by a **human** through the admin/bootstrap CLI; the
  system never automates or bypasses OTP. Sessions are stored encrypted at
  rest; refresh-on-401; SMS abuse protections apply (per-account/per-phone
  cooldowns).

## 5. Offer scoping and deduplication (Ch.3 — read twice)

Two explicit, never-mixed scopes:

| Scope | Dedup/job key | Consequence |
| --- | --- | --- |
| Guest / public | `platform + platform_offer_id` | Fully deduplicable across users: "ten users, one job" |
| Per-user per-address | `account_id + address_id + platform + offer_scope` | Jobs are **never** shared across accounts or across addresses of the same account |

Both scopes are explicit in code (type `OfferScope`) and in the schema
(`offer_scope` column). Mixed-scope bugs are release blockers.

## 6. Only two crawl triggers

1. **Manual refresh** by the user (dedup by idempotent job key; bounded
   budget).
2. **Hourly validation tick** (Vercel Cron → job queue).

Nothing else may schedule crawls. Manual refreshes never pollute the sentinel
baseline (§8).

## 7. Snapshot pipeline

- Every crawl writes to **staging** tables, then an **atomic commit** swaps
  staging into the visible snapshot. Partial snapshots are never exposed.
- Offers carry `observed_at` timestamps; price history and inventory states
  are persisted as observations.

## 8. Sentinel freshness gating (details INFERRED)

- Each store has **five sentinel products** whose observed prices decide
  whether an hourly full crawl of that store is worth running.
- Sentinel baselines are updated only by the hourly tick, never by manual
  refresh.
- Per-store independent pricing/promotion/validation state.

## 9. Freshness model (Ch.5 + missing Ch.10.4)

- Offer data older than **900 seconds** must surface the exact Persian
  staleness warning specified in research document Chapter 10.4.
- **That chapter is missing.** Until the exact string is provided:
  - i18n placeholder key: `ui.freshness.staleWarning`
  - code marker: `TODO(open-question: OQ-01 exact Persian string from Ch.10.4)`
  - the placeholder copy must be clearly marked as provisional in UI review,
    and `docs/open-questions.md` tracks it as a release blocker.

## 10. Product identity model (derivable layers; exact six-layer schema missing)

Working model (to be formalized in `packages/core` with an ADR):

1. Canonical product
2. Variant (package size / flavor / count — variant-safe, never merged)
3. Platform product
4. Store offer
5. Observation (price + inventory at a time)

The research document references a richer six-layer identity model in a
missing chapter; we do **not** invent the extra layers
(`docs/open-questions.md` OQ-03).

- Persian normalization pipeline: Arabic↔Persian yeh/kaf, digit conversion,
  ZWNJ handling, diacritics, whitespace, unit normalization (kg/g/گرم/کیلو),
  brand aliases.
- Hybrid matching: exact (normalized barcode / brand + name + size) first,
  then conservative fuzzy; **variant safety overrides recall**.
- Identity groups and user groups are different concepts (identity = the same
  real-world product; user groups = user-defined or smart collections).

## 11. Platform adapter plan

Common interface (TypeScript, `packages/adapters`) — all four platforms
implement **all eight methods**; higher risk never means omission, risky
platforms are gated behind feature flags instead:

```ts
interface PlatformAdapter {
  listCategories(): Promise<Category[]>;
  listStores(): Promise<Store[]>;
  listOffers(query: OfferQuery): Promise<Offer[]>;
  getProduct(id: PlatformProductId): Promise<PlatformProduct | null>;
  getSessionState(): Promise<SessionState>; // DISABLED | ERROR | ACTIVE | UNKNOWN
  getAddressState(): Promise<AddressState>; // per account
  refreshSession(): Promise<SessionState>;
  healthCheck(): Promise<HealthReport>;
}
```

| Platform | Default flag | Blocking gate | Known facts | Unknowns |
| --- | --- | --- | --- | --- |
| Snapp Market guest | `FEATURE_SNAPP_GUEST=on` | none (guest catalog) | Guest JSON API; vendor directory; discount fields; hot deals | exact field coverage for variants; Market Party scope (auth-gated, `FEATURE_SNAPP_AUTH=off`) |
| Snapp Market auth | off | PoC | account-segmented campaigns are auth-gated | campaign offer scope |
| Okala | `FEATURE_OKALA=off` | **legal review** (ToS anti-automation) + PoC | apigateway.okala.com/api; public categories; OTP/Bearer; F5 ASM WAF; Iran geo | post-auth request shapes; WAF behavior |
| Tapsi Market | `FEATURE_TAPSI=off` | PoC | apigateway.tapsi.markets/api; no public catalog; OTP + Iran location | full API surface; no public reference code |
| Digikala Jet | `FEATURE_DIGIKALA_JET=off` | PoC | api.digikalajet.ir; 466 without session context; MIT `discount-hunter` as request-shape reference (attribution) | 466 semantics; listing vs checkout discount semantics (checkout-only discounts excluded by default) |

Adapter quality rules: per-platform/per-store rate limits, exponential
backoff + jitter, circuit breaker, respect 429, per-store queues, no parallel
hammering; every adapter ships a health check and an explicit "why it failed"
error model; write-adjacent endpoints (cart/coupon/checkout) are excluded
from scraping; checkout-only discounts are excluded by default unless the
product owner explicitly approves.

## 12. Feature flag policy

- Defaults: Snapp guest ON; Snapp auth, Okala, Tapsi, Digikala Jet OFF until
  their PoC succeeds (and, for Okala, legal approval lands).
- Flags are **never auto-enabled**. Enabling requires a human-approved PR
  changing the default plus the documented gate evidence.
- `UNKNOWN` states fall back to `DISABLED` in the UI with a clear Persian
  notice.

## 13. Job orchestration and concurrency

- PostgreSQL **lease table** with **monotonic fencing tokens**;
  `FOR UPDATE SKIP LOCKED` for safe concurrent claiming; **idempotent job
  keys** make redelivery harmless.
- Must survive duplicate delivery and stale workers (fencing check before any
  write).
- Per-store queues; global and per-platform budgets; observability on queue
  depth, lease age, fence rejections.

## 14. Security and compliance

- Session tokens and address data encrypted at rest; keys only in environment
  secret stores (Vercel / worker VM), never in the repo.
- Minimal-privilege DB roles; migrations run with a dedicated role.
- Secret scanning in CI; no real captured traffic with PII committed —
  fixtures are sanitized and synthetic where possible.
- `robots.txt` compliance is checked per platform; Okala stays OFF until
  legal approval (OQ-04).
- Admin/bootstrap OTP CLI is human-operated; SMS abuse protections
  (per-account/per-phone cooldowns) documented in the runbook.

## 15. Observability

- Structured logs with correlation IDs (request → job → adapter call); never
  log secrets, tokens, sessions, or personal data.
- Metrics: crawl success/failure per platform/store, freshness age, queue
  depth, lease rejections, adapter health.
- Health endpoints for web and worker; alerting thresholds documented in a
  runbook (later PR).

## 16. Testing strategy

| Layer | What it proves | CI environment |
| --- | --- | --- |
| Unit | Persian normalization, product matching, variant safety, sentinel algorithm, freshness model, job dedup, fencing tokens, discount semantics, three-state machine transitions | no network |
| PostgreSQL integration | migrations, `FOR UPDATE SKIP LOCKED`, duplicate queue delivery, stale-worker fencing, atomic snapshot commit, manual refresh vs sentinel baseline isolation, shared vs per-user-per-address dedup scope separation | real Postgres (testcontainers/service) |
| Contract | adapters parse recorded sanitized fixtures + build request shapes | **no real network in CI, ever** |
| E2E (Playwright) | Persian RTL UI, filters/search/sort, unified and per-platform views, refresh dedup, 900s warning, cross-platform comparison, three-state rendering | local/dev against fixtures |
| Failure matrix | acceptance tests for inferable failure cases; the rest recorded as open questions | mixed |

Determinism rules: tests are deterministic; no skipped tests, no `.only`, no
snapshot-only assertions, no mocking of the function under test, no lowered
thresholds. `docs/requirements-traceability.md` maps requirements to tests
(introduced with the first behavior-bearing PR).

## 17. GitHub workflow

- **Bootstrap exception (used exactly once):** the repository's initial push
  contains only: repo skeleton, CI workflow (lint/typecheck/test/build), PR
  template, `.env.example`, `.gitignore`, license policy,
  `docs/implementation-plan.md`, `docs/open-questions.md`, Persian
  `README.md`.
- From now on: **no direct pushes**. Branches `agent/<ticket>-<slug>`; one
  focused change per PR; Draft until CI green, then Ready; PR description in
  English (what / why / requirement mapping / evidence / ADR links / tests
  added — or why none / migration notes / env changes / UI screenshots /
  risks / rollback / open questions) plus a 5–10 line Persian summary comment
  on the PR.
- CI per PR: lint, typecheck, unit, integration, contract, E2E, build,
  migration dry-run, secret scan (expanded from the bootstrap CI as code
  lands).
- Vercel preview per PR using preview env vars and a **non-production
  database branch**; production deploy only after human-approved merge to
  main, with backward-compatible migrations and Vercel rollback available.
- The agent never merges PRs, never edits branch protection or CI secrets,
  never force-pushes shared branches; CI failures are fixed within the same
  PR; blocked work stays Draft with the blocker recorded.
- Operational note: the bootstrap CI uses `npm install` because no lockfile
  is committed yet; the first dependency-bearing PR must commit a reviewed
  `package-lock.json` and switch CI to `npm ci` + `setup-node` caching.

## 18. Delivery roadmap (PR series)

| PR | Focus | Key tests |
| --- | --- | --- |
| #2 | DB schema + migration tooling (leases, jobs, snapshots, offers, observations, identity tables) | integration: SKIP LOCKED, fencing, atomic commit |
| #3 | Core domain: Persian normalization, identity model, hybrid matching, variant safety | unit (fixture-driven, variant safety first) |
| #4 | Worker scaffolding: lease/fencing runner, job queue, two triggers | integration: duplicate delivery, stale worker |
| #5 | Snapp guest adapter + recorded fixtures | contract tests; health check |
| #6 | Web shell: Next.js, Persian RTL, i18n infrastructure | E2E smoke (RTL render) |
| #7 | Per-user/per-address state machine + session vault + human OTP CLI | unit: state transitions; integration: scope separation |
| #8 | Full UI: filters, search, sort, per-platform and unified views, compare, price history, inventory, refresh | E2E suite |
| #9 | Freshness, sentinels, hourly tick | unit + integration (baseline isolation) |
| #10 | Okala/Tapsi/Digikala Jet adapters behind OFF flags with fixtures | contract tests (flagged off by default) |
| #11 | Observability, health endpoints, runbooks | metrics/log assertions |

## 19. Requirement ID registry (seed)

| ID | Requirement | Source |
| --- | --- | --- |
| R-ARCH-01 | Monorepo layout as in §3 | Ch.5 |
| R-ARCH-02 | Single PostgreSQL source of truth | Ch.5 |
| R-ARCH-03 | External worker VM with Iran egress IP | Ch.5 |
| R-ARCH-04 | Only two crawl triggers | Ch.5 |
| R-USER-01 | Three-state per (user, platform) machine | Ch.3 |
| R-USER-02 | Adapter verifies session/address state, never assumes | Ch.3 |
| R-USER-03 | UNKNOWN renders as DISABLED | Ch.3 |
| R-USER-04 | Address change invalidates old-address offers as current data | Ch.3 |
| R-DEDUP-01 | Guest scope globally deduplicable | Ch.3 |
| R-DEDUP-02 | Per-user per-address key `account_id + address_id + platform + offer_scope`; no cross-account/cross-address job sharing | Ch.3 |
| R-IDENT-01 | Variant safety: never merge different package/flavor | Ch.2 |
| R-IDENT-02 | Persian normalization + hybrid matching | Ch.2/3 |
| R-SNAP-01 | Staging → atomic commit; never expose partial snapshots | Ch.5 |
| R-SENT-01 | Five sentinels per store gate hourly crawl; manual refresh never pollutes baseline | Ch.5 |
| R-FRESH-01 | 900s staleness warning with exact Ch.10.4 Persian string | Ch.5/10.4 (string missing → OQ-01) |
| R-ADAPT-01 | All eight adapter methods implemented for every platform | Ch.6 |
| R-ADAPT-02 | Flags default OFF except Snapp guest; never auto-enabled | Ch.6 |
| R-SEC-01 | Strictly read-only; no write endpoints | Ch.4 |
| R-SEC-02 | No bypass tooling of any kind | Ch.4 |
| R-SEC-03 | robots.txt respected; Okala legal gate | Ch.4 |
| R-LIC-01 | No PolyForm-Noncommercial code; third-party attribution retained | Ch.4 |
| R-CI-01 | CI never performs real scraping; fixtures only | Ch.4/9 |
| R-CI-02 | No secrets in repo/logs; secret scanning | Ch.4 |
| R-WF-01 | PR-only workflow after bootstrap; agent never merges | Ch.8 |
| R-OBS-01 | Structured logs, correlation IDs, metrics, health; no secrets/PII logged | Ch.5 |

(Extend this registry as PRs land; keep `docs/requirements-traceability.md`
in sync.)
