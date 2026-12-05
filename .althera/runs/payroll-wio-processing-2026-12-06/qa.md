# Monthly payroll
Client cli_altherasolutions / project prj_altherasolutions. Scope expressly requested.
Monthly employee salary sources use existing manual recurrence model, unique occurrence ID shared with Payments. Month-specific amounts don't mutate the default. Confirmation registers an expense, not a bank transfer. Pending rows updated conditionally on previous status and amount; inserts protected by database primary key. Paid months locked in payroll view. Dates use Asia/Dubai. No existing payroll imported and no real payroll created for testing. Wio is payment account, AED default, other supported currencies remain explicit and need actual settlement reconciliation.
Validation: dedicated tests cover monthly ID, override isolation, shared recurrence, UAE date, invalid amounts and future paid month rejection. Browser test with in-memory fixture changed 1500 to 1650, saved pending then paid; single ledger row, disabled paid input and correct Wio debit observed. Real DB write not tested with fake payroll. Uses existing finance_transactions permissions/schema.

# Wio card
Official vector logo extracted from https://wio.io/ navigation, transparent SVG saved locally. Replaced plain text and removed semantic header that inherited the global light-theme white background. Browser screenshot confirms proper logo, integrated heading and no white header strip.

# Initiated Stripe payments
Latest exact invoice/session/transaction charge wins for pending state in ledger; processing is pending, never paid or counted as received. Stale rejection description hidden only with confirmed newer pending evidence. Unknown keeps stored state, paid keeps paid. Server now requires a current requires_payment_method PaymentIntent with last_payment_error before marking invoice failed, rather than treating every attempted open invoice as failed. Read failure propagates rather than guessing. Synthetic fixtures test retry pending, later failure, paid and unknown.
Stripe reference: https://docs.stripe.com/api/invoice-payment/list
No payment created, retried, canceled or changed in Stripe.

# Deployment and rollback
Final type check, finance suite and production build passed; git diff --check clean. Temporary in-memory browser harness removed after verification. Browser UI fixture passed; production verified after push fcade95: Nóminas tab opens with empty real employee list; Wio image loads; the reported SEPA row displays Iniciado with its stale rejection suffix removed. No live financial data changed during verification. Revert this task's commit to roll back UI/server. Preserve any genuine salary rows for accounting. Ane access changes remain local and excluded.
