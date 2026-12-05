# Stripe Spain → UAE — verified status, 2026-11-30

Project: prj_altherasolutions. Client: cli_altherasolutions.

## Customer copy

- Source: acct_1PBeU1RoCyq5J2Nt (Althera).
- Destination: acct_1UOtALHJlgS1C2ZZ (Althera Solutions).
- User explicitly confirmed rights/consents and authorized the request for 868 eligible customers and supported payment data.
- Recipient accepted the existing request. Dashboard verified **In progress**, 868 customers, received 30 November. Request ID displayed only as migreq...sISx.
- No completed copy or payment-method mapping file yet. Dashboard estimates typically a couple of hours for fewer than 10,000 customers, up to 72 hours.
- No subscriptions created/cancelled and no charges initiated. This customer copy does not migrate subscriptions, products, invoices or historical payments.

## Webhook inventory

All four active source destinations use snapshot payloads, own-account events and API 2024-04-10.

| App | URL | Source destination |
| --- | --- | --- |
| Althera | https://altherasolutions.com/api/stripe/webhook | we_1U8eqURoCyq5J2NtFSlHaHTR |
| InstaRemoveAI | https://instaremoveai.com/api/stripe/webhook | we_1UOzHIRoCyq5J2Nt0dH32c27 |
| GenerateYourCV | https://generateyourcv.com/api/webhook | we_1USDKPRoCyq5J2NthY62z4aj |
| Bites | https://ziwumcqfykbshcvycnnb.supabase.co/functions/v1/stripe-webhook | we_1TycZhRoCyq5J2NtKEXd2srJ |

Althera events: checkout.session.async_payment_failed, checkout.session.async_payment_succeeded, checkout.session.completed, checkout.session.expired, customer.subscription.created, customer.subscription.deleted, customer.subscription.updated, invoice.paid, invoice.payment_failed, payment_intent.payment_failed.

InstaRemoveAI events: charge.refunded, checkout.session.completed, customer.subscription.created, customer.subscription.deleted, customer.subscription.updated, invoice.paid, invoice.payment_failed.

GenerateYourCV events: checkout.session.async_payment_succeeded, checkout.session.completed, customer.subscription.deleted, customer.subscription.updated, invoice.paid, invoice.payment_failed.

Bites events: checkout.session.completed, customer.subscription.created, customer.subscription.deleted, customer.subscription.updated, invoice.paid, invoice.payment_failed.

Legacy destination at fbabyiecjrlmytvihgpb.supabase.co is disabled; do not blindly recreate it.

UAE Althera destination created: `we_1UhWmlHJlgS1C2ZZPMqgud7t`, same Althera URL and ten events above. Snapshot payload, own account, API `2025-02-24.acacia` (closest pre-Basil version offered by the dashboard; source 2024-04-10 not offered). Active in Stripe; no deliveries yet at creation.

Restricted key “Althera CRM — producción UAE” created by user and saved in Render Althera as `STRIPE_UAE_SECRET_KEY`. Separate `STRIPE_UAE_WEBHOOK_SECRET` and `STRIPE_UAE_ENABLED=true` saved without deployment pending tested code publication. Spain variables unchanged. Secret values are not recorded here.

## Findings and unresolved gates

- Spain Active subscriptions view shows 10 entries, including one with cancellation scheduled for 21 December 2026. Full migration must preserve existing cancellation intentions, dates, currencies and prices.
- Bites showed 47 failed deliveries out of 61 this week at last inspection. An invoice.paid delivery returned HTTP 500 with `No se pudo guardar el estado de facturación.` Root cause not yet established. No manual replay performed.
- New account routing keeps Spanish object operations and verified webhook processing pinned to Spain; new checkout creates use UAE. Lists combine both accounts, with explicit failures on API permission/network errors. Connect commercial payouts remain on the Spanish account because connected account IDs cannot be transferred by swapping credentials.
- SEPA Debit merchant-country documentation does not list UAE. Copying a payment method does not establish its usability in the new account. Validate supported payment methods before subscription migration.
- Stripe connector was unauthorized. Browser access worked. No private customer exports or secrets stored in this repository.

## Remaining execution

1. Verify copy completion and obtain Stripe's customer/payment-method ID mapping privately.
2. Bites, InstaRemoveAI and GenerateYourCV are outside the narrowed CRM cutover. Their configuration is unchanged; Bites delivery error remains unresolved.
3. Configure account-aware webhook validation/API routing and secure secrets in hosting configuration; retain Spanish processing during transition.
4. Recreate products/prices and prepare subscription migration with original billing dates and cancellation conditions; separately resolve unsupported payment methods.
5. Verify destination processing before switching new checkouts and retiring source billing. Do not run both subscriptions for the same billing period.

Rollback: retain old account, subscriptions, endpoints and credentials until migration validation. Customer copy leaves source data intact. No source rollback is currently needed because source configuration was not changed.

## CRM cutover implementation and limits

- `api/stripeAccounts.ts` provides account routing with request-local webhook scope; writes are never retried across accounts. Historical ID operations first resolve ownership using GET, falling back only on resource_missing/404. Customer portal selects account with active subscriptions and refuses ambiguous dual-account subscriptions.
- New checkout uses Stripe dynamic payment methods instead of forcing unsupported SEPA in UAE.
- Stripe signatures from either configured account accepted; tampered/foreign signatures rejected. Local tests include real SDK requests against a local HTTP fixture, account credentials, webhook concurrency and write-failure isolation. No real charges in tests.
- Startup diagnostics verify account identity and read permissions without printing customer data or keys.
- No subscription migration or cancellation, no customer charge, no production test invoice. Copied methods/customer mapping and eligibility remain separate migration work.
- Existing CRM event coverage reproduced; this change does not add new refund/dispute/fraud workflows.
- Rollback new checkouts: set STRIPE_UAE_ENABLED=false and redeploy. If UAE has already taken payments, retain UAE webhook processing in a revised routing configuration before disabling it; otherwise UAE events would no longer validate.

## Official references

## Deployment evidence (completed)

- Commit `f37eb6d85b1ad3bda627e9cb4486388ff22bec5c`, Render deployment `dep-dc6pm62vcj2c73csqsi0`: **Deploy succeeded | Live**.
- Startup Stripe read checks succeeded for UAE and Spain: correct account IDs, countries AE/ES, chargesEnabled true, primary true/false respectively, webhookConfigured true for both. Subscriptions, invoices, charges, invoice payments and Checkout Sessions read permissions verified.
- Public `GET https://altherasolutions.com/api/stripe/config` returns `{"hasKey":true,"primaryAccount":"AE"}`.
- Unsigned public webhook probe rejected HTTP 400, `Missing Stripe signature`.
- Local lint, seven account/signature/SDK tests, financial suite and production build passed. Existing CSS selector/chunk-size build warnings remain unrelated.
- No live signed Stripe delivery yet: end-to-end real payment completion is unverified. No production charge, test invoice or subscription change was performed.

### Reference URLs

- https://support.stripe.com/questions/data-that-can-be-copied-between-stripe-accounts
- https://docs.stripe.com/get-started/data-migrations/pan-copy-self-serve?copy-method=full
- https://support.stripe.com/questions/recreate-subscriptions-and-plans-after-moving-customer-data-to-a-new-stripe-account
- https://docs.stripe.com/payments/sepa-debit
