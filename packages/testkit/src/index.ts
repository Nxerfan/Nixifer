/**
 * @nixifer/testkit — test fixtures and helpers.
 *
 * Planned in upcoming PRs (see docs/implementation-plan.md section 16):
 * - Recorded, sanitized adapter fixtures for contract tests (CI performs no
 *   real network calls to the platforms)
 * - PostgreSQL test harness (ephemeral databases for integration tests:
 *   SKIP LOCKED, fencing, atomic snapshot commit, dedup scope separation)
 * - Deterministic factories and E2E helpers for the Persian RTL UI
 *
 * Determinism rules: no skipped tests, no `.only`, no snapshot-only
 * assertions, no mocking of the function under test, no lowered thresholds.
 */
export {};
