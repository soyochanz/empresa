# Stripe subscription migration — 2026-12-03

## Verified
- Destination account: acct_1UOtALHJlgS1C2ZZ; source: acct_1PBeU1RoCyq5J2Nt.
- Destination copy-status UI now shows both copies Successful: 868 customers (30 November) and 1 additional customer (3 December). No copies in progress.
- Destination InstaRemoveAI Pro promotional EUR 9.90 monthly price exists: price_1UhcLrHJlgS1C2ZZRxQdszLv. UI reports zero active subscriptions for this price.
- Local reciprocal subscription migration guard implemented, including live-source lookup to handle delayed pre-migration events. Eleven routing/guard tests passed; TypeScript check passed.
- Read-only server audit script prepared and syntax checked. Not executed against live accounts.

## Not completed / limitations
- No subscription creation, cancellation or migration executed in this work. Existing charges remain on the source account until verified cutover.
- Guard is local only, not deployed. It protects contact synchronization only; other application entitlement and invoice handlers still require verification.
- Stripe connector continues to return UNAUTHORIZED/requires reauthentication.
- Render browser session is at login. User sign-in requested; awaiting completion.
- SEPA subscription is explicitly excluded from migration. Existing cancellations must be preserved; terminal subscriptions must not be reactivated.
- Exact billing timestamps, discount duration, pending invoices, destination duplicates and application webhook coverage require live audit before cutover.

## Rollback
- No production subscription mutations to reverse. Local changes can be reverted by scoped file diff; do not revert unrelated working-tree changes.
