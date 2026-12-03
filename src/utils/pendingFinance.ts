import {recurrenceAmount} from './futureInstallments';
import type { FinanceTransaction } from '../types';
import { buildManualRecurringTransaction, getPendingManualRecurrences, isManualFinanceRecurrence, toFinanceDateKey } from './financeRecurrence';

export const isStripeManagedTransaction = (transaction: FinanceTransaction): boolean => Boolean(
 transaction.paymentMethod === 'stripe' || transaction.stripePlanId || transaction.stripeInvoiceId
 || transaction.stripeCheckoutSessionId || transaction.stripeCheckoutUrl
 || /^(tx_stripe_|tx_auto_stripe_)/.test(transaction.id)
);

export interface PendingFinanceItem {
 id: string;
 transaction: FinanceTransaction;
 existing?: FinanceTransaction;
 source?: FinanceTransaction;
}

// Include the entire selected month, including instalments not yet due today.
export function getMonthlyPendingFinance(transactions: FinanceTransaction[], month: string): PendingFinanceItem[] {
 if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return [];
 // Older CRM service templates used a local plan identifier even for cash/transfer
 // and marked the template paid without creating a payment. Recover only those
 // templates without any Stripe checkout/invoice evidence; never rewrite receipts.
 transactions = transactions.map(tx => tx.isRecurring
  && /^(recurring_service_|recurring_tx_)/.test(tx.id)
  && isManualFinanceRecurrence(tx) && !tx.stripeCheckoutSessionId && !tx.stripeCheckoutUrl && !tx.stripeInvoiceId
  && (!tx.stripePlanId || !tx.stripePlanId.startsWith('sub_'))
  ? { ...tx, stripePlanId: undefined, status: 'pending' as const } : tx);

 const [year, monthNumber] = month.split('-').map(Number);
 const through = new Date(year, monthNumber, 0, 12);
 const items = new Map<string, PendingFinanceItem>();
 const stripeSourceIds = new Set(transactions.filter(isStripeManagedTransaction).map(transaction => transaction.id));
 for (const transaction of transactions) {
  if (transaction.isRecurring || transaction.status !== 'pending' || isStripeManagedTransaction(transaction)
   || stripeSourceIds.has(transaction.recurrenceSourceId || '') || transaction.date.slice(0, 7) !== month) continue;
  items.set(transaction.id, { id: transaction.id, transaction, existing: transaction });
 }
 for (const source of transactions.filter(transaction => isManualFinanceRecurrence(transaction) && !isStripeManagedTransaction(transaction))) {
  for (const due of getPendingManualRecurrences(source, transactions, through)) {
   if (toFinanceDateKey(due.date).slice(0, 7) !== month || due.existing?.status === 'failed') continue;
   if (due.existing && isStripeManagedTransaction(due.existing)) continue;
   const amount = recurrenceAmount(source,toFinanceDateKey(due.date),due.existing);
   if (!due.existing && (!Number.isFinite(Number(amount)) || Number(amount) <= 0)) continue;
   const transaction = due.existing ? {...due.existing, amount} : { ...buildManualRecurringTransaction(source, due.date), status: 'pending' as const, paidAt: undefined, description: source.description };
   items.set(transaction.id, { id: transaction.id, transaction, existing: due.existing, source });
  }
 }
 return [...items.values()].sort((a, b) => a.transaction.date.localeCompare(b.transaction.date) || a.id.localeCompare(b.id));
}
