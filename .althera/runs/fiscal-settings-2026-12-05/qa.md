# Company fiscal settings — 2026-12-05
Client cli_altherasolutions / project prj_altherasolutions.

User confirms VAT registration pending; Corporate Tax not registered. Financial year end unknown. No tax exemption inferred.

Implemented locally: Finance > Fiscal settings, editable legal/trade name, license, address, email, distinct VAT and CT registrations, effective VAT date, financial year end. AED accounting currency fixed. Server-side validation and admin authorization. Database migration adds RLS-protected profile/history and transactional optimistic concurrency. Invoice history is not rewritten and no Stripe changes occur. Settings do not yet drive invoice generation.

Validation: TypeScript check passed. Dedicated validation tests passed (TRN, registered status, invalid dates, accounting currency). npm run lint and npm run build passed, including the full existing finance test suite.

Database: migration applied transactionally in production via Supabase SQL Editor on 2026-12-05. Both tables verified with RLS enabled, anon SELECT denied, authenticated UPDATE denied, service_role UPDATE allowed. No financial records altered. Code prepared for push; live application deployment not yet verified.

Remaining broader accounting scope: fiscal invoice treatment and historical AED rates, credit notes, accounting journal/ledger, Wio reconciliation, retention/export policy and tax reports. Current changes do not constitute completed fiscal compliance or a complete accounting system.

Rollback: revert new routes/UI; retain profile/history tables to preserve audit data. No financial records were changed.
