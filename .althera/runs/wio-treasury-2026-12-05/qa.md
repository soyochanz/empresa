# Active treasury: UAE Stripe, Wio and cash
Client cli_altherasolutions / project prj_altherasolutions. Date 2026-12-05.

Scope: replace active Revolut/personal-account choices with Wio, retain historical records. Stripe treasury explicitly uses UAE account; payout destination must resolve to a Wio bank account in AE. No money sent. Payout IDs map to stable finance row IDs; latest Stripe status is retrieved on events and balance reconciliation. Paid payouts credit Wio; pending/failed/canceled do not. Transfers and opening balances are excluded from revenue totals and exports. No second deduction from Stripe's authoritative live balance.

Wio opening balance requires amount, currency and closing date. Missing opening or FX is unknown, not zero. Only movements after closing day are added. Not a live Wio bank integration. Bank details no longer default to a personal Revolut IBAN; Wio IBAN must be entered when issuing bank-transfer instructions.

Validation: npm run lint, full finance suite and production build passed. Dedicated tests: bank destination, account separation, AED minor units, duplicate stable IDs, payout lifecycle, initial balance closing cutoff, historical account isolation, missing FX and no duplicate revenue. Source API confirmed Wio bank destination for UAE account and manual payout schedule. No real charge/transfer used for testing.

Pending: production deployment and webhook event activation verification; opening balance supplied by owner. Ane's separate access work remains local and unactivated.

Rollback: revert code commit and restore original webhook event list. Keep ledger transfer rows for audit; do not reclassify historical Revolut balances as Wio or revenue. Configuration changes do not move bank funds.
