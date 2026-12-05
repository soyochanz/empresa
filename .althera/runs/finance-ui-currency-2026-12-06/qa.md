# Scope
cli_altherasolutions / prj_altherasolutions. Transaction modal surfaces, saved-theme first paint and monochrome logo loading, client/transaction currency, fiscal heading, Equipo subnavigation and company invoice grouping/ZIP.

# Verification
TypeScript, finance regression suite and production build pass. Browser local in-memory fixture verified solid light modal, AED default and USD amount prefix switching, Equipo -> Comerciales/Nóminas, collapsed invoice rows grouped by client with EUR/AED labels, and light/dark animated loader screenshots. Actual ZIP downloaded with two entries; both have PDF signatures. No real financial mutations used. Fixture files removed.

# Semantics
Invoice-linked transactions retain invoice currency; independent edits now respect chosen currency. Existing client currency persistence retained and helper text improved. Historical documents unchanged. ZIP includes all invoices for the selected company, including those hidden by current filters; individual PDFs retain their existing rendering. Groups use client ID, else email, else normalized client name. No new fiscal conversion ledger implemented: present summary FX remains indicative, not fixed historical CBUAE accounting rates.

# Limitations / rollback
No bank reconciliation or tax registration changed. Revert task commit for UI rollback; no schema migration. ZIP generation runs sequentially in browser and large batches may take time. Failure aborts entire ZIP rather than silently omitting an invoice. Production build retains existing large-chunk warning. Unrelated staff-role changes excluded from commit.
