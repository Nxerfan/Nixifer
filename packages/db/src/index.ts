/**
 * @nixifer/db — PostgreSQL schema, migrations and data access (Neon).
 *
 * Planned in upcoming PRs (see docs/implementation-plan.md section 18):
 * - Offers, observations (price history + inventory), snapshots with
 *   staging -> atomic commit (never expose partial snapshots)
 * - Job queue + lease table with monotonic fencing tokens and
 *   FOR UPDATE SKIP LOCKED; idempotent job keys survive duplicate delivery
 *   and stale workers
 * - Explicit offer_scope separation: guest/public vs
 *   account_id + address_id + platform + offer_scope (never mixed)
 * - Identity tables (canonical product, variant, platform product, store
 *   offer, identity groups)
 * - Single database is the source of truth; previews use non-production
 *   database branches
 */
export {};
