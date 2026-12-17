import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const tests = [
 'test-stripe-agenda.ts',
 'test-payroll-ledger.ts', 'test-monthly-funds.ts',
 'test-wio-treasury.ts', 'test-forecast-aed.ts',
 'test-company-fiscal-profile.ts',
 'test-future-installments.ts',
 'test-stripe-migration-history.ts',
 'test-client-currency.ts',
 'test-platform-packages.ts',
 'test-commercial-ledger.ts',
 'test-client-balance.ts',
 'test-manual-receipt-invoices.ts',
 'test-invoice-prefill-preservation.ts', 'test-customer-revenue.ts',
 'test-cobros-pagos.ts', 'test-payment-master.ts', 'test-payment-activity.ts', 'test-payment-schedule.ts',
 'test-invoice-totals.ts', 'test-invoice-attachment.ts', 'test-finance-recurrence.ts',
 'test-pending-finance.ts', 'test-stripe-forecast.ts', 'test-installment-commission.ts',
 'test-commercial-cashout.ts', 'test-fixed-commission.ts', 'test-stripe-payment-date.mjs',
];
for (const test of tests) {
 const file = `scripts/${test}`;
 const args = test.endsWith('.ts') ? [require.resolve('tsx/cli'), file] : [file];
 const result = spawnSync(process.execPath, args, { stdio: 'inherit' });
 if (result.error) throw result.error;
 if (result.status !== 0) process.exit(result.status || 1);
}
