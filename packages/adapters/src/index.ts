/**
 * @nixifer/adapters — one adapter per platform behind a common interface.
 *
 * Every platform implements ALL of the following methods — higher risk never
 * means omission; risky platforms are gated behind feature flags instead:
 *
 *   listCategories, listStores, listOffers, getProduct,
 *   getSessionState, getAddressState, refreshSession, healthCheck
 *
 * Per-platform status (docs/implementation-plan.md section 11):
 * - Snapp Market: guest catalog default ON (FEATURE_SNAPP_GUEST); auth-gated
 *   parts OFF until PoC (FEATURE_SNAPP_AUTH)
 * - Okala: OFF until PoC AND legal review (ToS anti-automation; F5 ASM WAF)
 * - Tapsi Market: OFF until PoC (OTP + Iran geolocation, no public catalog)
 * - Digikala Jet: OFF until PoC (HTTP 466 without session context; MIT
 *   "discount-hunter" is the permitted request-shape reference)
 *
 * Hard rules:
 * - Strictly read-only: no order / payment / cart / coupon / address-write /
 *   any platform write endpoint is ever called
 * - No auth bypass, CAPTCHA evasion, stealth browser profiles, TLS
 *   fingerprint spoofing, or rate-limit evasion
 * - Adapters verify session and address state (never assume): getSessionState
 *   and getAddressState; UNKNOWN falls back to DISABLED in the UI
 * - Contract tests in CI parse recorded, sanitized fixtures — CI never
 *   performs real network calls to the platforms
 */
export {};
