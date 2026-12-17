<!--
One focused change per PR. Keep the PR as a Draft until CI is green, then mark
it Ready for review. The automation agent never merges PRs and never edits
branch protection or repository secrets.
-->

## What does this PR do?

<!-- One or two sentences. -->

## Why? (requirement mapping)

<!-- Link requirement IDs from docs/implementation-plan.md section 19, e.g.
     R-DEDUP-02, and the research chapter (e.g. Ch.3). Where content derives
     from missing research chapters, use the INFERRED convention
     ("INFERRED — see ADR-XXXX") and link the relevant open question. -->

## Evidence

<!-- Recorded observations, sanitized fixtures, benchmarks. Never commit real
     captured traffic containing tokens, sessions, or personal data. -->

## ADRs

<!-- Links to new or updated ADRs under docs/adr/, if any. Write "none". -->

## Tests

<!-- List the tests added (unit / integration / contract / E2E / failure
     matrix). If none, explain exactly why this change cannot be tested. -->

## Migration notes

<!-- Schema changes, migration dry-run summary, backfill plan. Write "none". -->

## Environment variable changes

<!-- New/changed/removed env vars; .env.example updated in the same PR.
     Write "none". -->

## UI changes

<!-- Screenshots of the Persian RTL UI for any user-visible change.
     Write "none". -->

## Risks

## Rollback plan

## Open questions

<!-- Anything unresolved — also record it in docs/open-questions.md.
     Write "none". -->

## Checklist

- [ ] CI green (lint, typecheck, tests, build — plus migration dry-run and secret scan once introduced)
- [ ] A 5–10 line Persian summary comment has been posted on this PR
- [ ] Read-only invariant respected: no order / payment / cart / coupon / address-write / any platform write endpoint touched
- [ ] No bypass tooling introduced (no auth bypass, CAPTCHA evasion, stealth browser profiles, TLS fingerprint spoofing, rate-limit evasion)
- [ ] robots.txt respected for every affected platform
- [ ] No real secrets, sessions, tokens, or personal data committed; fixtures sanitized
- [ ] No PolyForm-Noncommercial-licensed code introduced; third-party attributions preserved
- [ ] Tests are deterministic (no skip / `.only` / snapshot-only assertions / mocking of the function under test / lowered thresholds)
- [ ] docs/requirements-traceability.md updated if behavior changed
- [ ] docs/open-questions.md updated for any new unknown
