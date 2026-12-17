/**
 * @nixifer/core — domain layer shared by web and worker.
 *
 * Planned in upcoming PRs (see docs/implementation-plan.md section 10):
 * - Persian text normalization pipeline (Arabic/Persian yeh and kaf, digit
 *   conversion, ZWNJ handling, diacritics, whitespace, unit normalization,
 *   brand aliases)
 * - Product identity model (canonical product / variant / platform product /
 *   store offer / observation) + hybrid matching engine
 * - VARIANT SAFETY INVARIANT: different package sizes, flavors or variants
 *   are NEVER merged into one identity group; variant safety outranks match
 *   recall
 * - Freshness model (900s staleness threshold; exact Persian warning string
 *   is an open question — TODO(open-question: OQ-01, Ch.10.4 missing))
 * - Per-user/per-address three-state machine (DISABLED / ERROR / ACTIVE)
 * - Offer scoping (guest/public vs account_id + address_id + platform +
 *   offer_scope) — the two scopes are never mixed
 */
export {};
