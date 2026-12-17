import type { FinanceTransaction } from '../types';
import type { ScheduledPayment } from './paymentSchedule';
import { buildManualRecurringTransaction, getPendingManualRecurrences, toFinanceDateKey } from './financeRecurrence';

export function canChangeMethod(p:ScheduledPayment){
 return !!(p.clientId && p.transactionId && p.direction!=='expense' && !p.excluded && !p.processing &&
  !p.invoiceId && !p.subscriptionId && (!p.state || p.state==='pending') && p.amount>0 &&
  (p.source==='manual'||p.sessionId||p.renewable));
}

export function methodTarget(p:ScheduledPayment, rows:FinanceTransaction[]) {
 if(!canChangeMethod(p)) return;
 const source=rows.find(t=>t.id===p.transactionId);
 if(!source || source.type!=='income'||source.clientId!==p.clientId) return;
 const date=p.scheduledDate||p.date;
 let tx=source, create=false;
 if(source.isRecurring){
  const due=getPendingManualRecurrences(source,rows,new Date(date+'T12:00:00')).find(d=>toFinanceDateKey(d.date)===date);
  if(!due)return;
  create=!due.existing;
  tx=due.existing||{...buildManualRecurringTransaction(source,due.date),description:source.description,
    status:'pending',paidAt:undefined,paymentAccount:undefined,stripePlanId:undefined};
 }
 if(tx.status!=='pending'||tx.clientId!==p.clientId||tx.stripeInvoiceId||Number(tx.stripeInstallmentCount)>1||
    tx.amount!==p.amount||(tx.currency||'EUR')!==p.currency)return;
 return {tx,create};
}
