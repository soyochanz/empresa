# Stripe migration completed — 2026-12-03

Source acct_1PBeU1RoCyq5J2Nt; destination acct_1UOtALHJlgS1C2ZZ.

17 eligible subscriptions created in destination, verified one-to-one against source, then originals canceled with invoice_now=false, prorate=false. 13 renew, 4 retain exact cancellation timestamps. One SEPA subscription remains active in source. Ten previously canceled subscriptions not recreated. Final source inventory 28 total/1 current; destination17 current. Amount/currency/quantity/payment method/status/current_period_end/cancel_at and discount count checked. Original card mapping supplied by Stripe CSV (fingerprints are not cross-account identifiers). No charge.succeeded events in either account during execution.

CRM guard b8ca901 deployed live on Render (dep-dc8kcvdg1s2s73e8voag). Eleven guard tests, TypeScript and production build passed. Ten InstaRemoveAI user links atomically switched to UAE with old IDs guarded; final DB query confirms access/status. Source metadata and destination metadata mutually reference migration IDs.

UAE lifecycle events:18, pending_webhooks0. Spain legacy GenerateYourCV endpoint returns400; CRM/InstaRemoveAI/Bites returned200 for sampled source cancellation. No current GenerateYourCV subscription existed. Direct CRM Supabase SQL unavailable (permission denied); per-contact DB contents not independently verified.

Sensitive snapshots and per-customer report kept outside Git in Downloads: stripe-migration-2026-12-03-audit.json, stripe-migration-instaremove-before.json, stripe-migration-2026-12-03-result.json, Informe-migracion-Stripe-2026-12-03.md.

Rollback limitation: canceled Stripe subscriptions cannot be reactivated. Any reverse migration requires newly recreated subscriptions using saved dates/maps and disabling their UAE counterparts only after verification. Do not replay creation or cancellation blindly. Future card authorization success is not guaranteed by configuration checks.
