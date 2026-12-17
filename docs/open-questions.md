# Open Questions

Anything below is **not invented**. Each item is either blocked on missing
research material (Chapters 5–21 of the research document are unavailable) or
on an external decision (legal, product, operational). Code touching these
areas carries `TODO(open-question: OQ-XX ...)` markers and safe defaults.

| ID | Question | Why it matters | Current safe default | Unblocks |
| --- | --- | --- | --- | --- |
| OQ-01 | Exact Persian staleness warning string (Ch.10.4) | Mandatory 900s freshness warning wording | i18n key `ui.freshness.staleWarning` with provisional copy + `TODO(open-question)` | UI release of the freshness warning |
| OQ-02 | The 24-case failure matrix (missing chapter) | Required acceptance tests for failure handling | Inferable cases implemented (session expiry, 401, 429, WAF block, partial snapshot, stale worker); the rest recorded here | Full failure-matrix test suite |
| OQ-03 | Exact six-layer product identity schema | Correct identity grouping long-term | Four derivable layers + observations implemented; no invented layers | Identity schema finalization |
| OQ-04 | Okala ToS legal review outcome | Hard gate before any Okala traffic | `FEATURE_OKALA=off`; adapter code still built (no traffic) | Enabling Okala |
| OQ-05 | Okala/Tapsi authenticated API request/response shapes | Adapter implementation correctness | Fixtures pending human-assisted sanitized recording during PoC | Contract tests for Okala/Tapsi |
| OQ-06 | Digikala Jet 466 semantics; listing vs checkout discount semantics | Correct parsing + scope of discounts | 466 treated as "context required"; checkout-only discounts excluded by default | Digikala Jet PoC |
| OQ-07 | Per-platform rate-limit budgets | Avoid bans; politeness | Conservative defaults (≤1 rps per store, backoff+jitter) INFERRED | Tuning + ADR |
| OQ-08 | Sentinel product selection criteria | Correct freshness gating | Five stable, high-availability products per store chosen manually per store (INFERRED) | Automated sentinel selection |
| OQ-09 | `offer_scope` enumeration (which promotion types exist per platform) | Dedup key correctness | Minimal set: `guest_public`, `account`, `account_address`; extend only with evidence | Schema freeze |
| OQ-10 | Session refresh semantics per platform (401 vs 466 vs redirect) | Clean ACTIVE→DISABLED transitions | refresh-on-401; any ambiguous signal → re-verify via `getSessionState()` | PoC per platform |
| OQ-11 | Read-only way to verify address state per platform | ERROR state detection without writes | Read address-list endpoint (read-only); never call add/delete address | PoC per platform |
| OQ-12 | Snapp Market Party / account-segmented campaign scope | Auth-gated offers coverage | `FEATURE_SNAPP_AUTH=off` | Snapp auth PoC |
| OQ-13 | Price history retention + granularity | DB growth, product decision | Retain raw observations ≥ 90 days (INFERRED), aggregate later | Product decision |
| OQ-14 | robots.txt status + legal posture per platform | Compliance table | robots.txt checked at adapter PoC time; documented in an ADR | Legal sign-off |
| OQ-15 | Worker VM provider + Iran egress IP provisioning | Deployment | Deferred; runbook drafted when the worker PR lands | Ops decision |
| OQ-16 | Vercel Queues vs PostgreSQL outbox | Queue infrastructure | PostgreSQL outbox/job tables (baseline; ADR when implemented) | Infra choice |
| OQ-17 | Copyright holder line for the Apache-2.0 LICENSE appendix | License correctness | Existing repo LICENSE (Apache-2.0) kept as-is; NOTICE added when first needed | Release admin |
| OQ-18 | End-user auth model for Nixifer itself (accounts, sessions) | Web app scope | Deferred to the web shell PR; assumed email-based sign-in (INFERRED) | Product decision |
| OQ-19 | Exact Persian UI copy set beyond the freshness warning | Consistent product voice | i18n keys defined with provisional Persian copy; product owner reviews | Copy review |
| OQ-20 | Definition of "smart product groups" rules | Feature completeness | Deferred; user-defined groups first | Product decision |

Maintenance rules:

- Every OQ is blocked on a decision; when resolved, record the answer and the
  ADR link here, then remove the `TODO(open-question)` markers in the same PR.
- New unknowns must be added here before code that depends on them merges.
