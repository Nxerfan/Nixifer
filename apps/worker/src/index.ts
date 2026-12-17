/**
 * @nixifer/worker — long-running crawling worker (external VM, Iran egress IP).
 *
 * Planned in upcoming PRs (see docs/implementation-plan.md section 18):
 * - Lease-based job runner (PostgreSQL leases, monotonic fencing tokens,
 *   FOR UPDATE SKIP LOCKED, idempotent job keys)
 * - The only two crawl triggers: manual refresh + hourly validation tick
 * - Snapshot pipeline: staging tables -> atomic commit (never expose partial
 *   snapshots)
 * - Five-sentinel freshness gating per store; manual refresh never pollutes
 *   the sentinel baseline
 * - Rate limiting, exponential backoff with jitter, circuit breaker, 429
 *   respect, per-store queues
 */
export {};
