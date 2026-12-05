import type {FinanceTransaction} from '../types';
import type {StripePaymentDetail} from './stripePaymentDetails';
export function stripeLedgerState(transaction:FinanceTransaction,index:Map<string,StripePaymentDetail[]>) {
 const candidates=[transaction.stripeInvoiceId,transaction.stripeCheckoutSessionId,transaction.id,transaction.id.startsWith('tx_stripe_invoice_')?transaction.id.slice('tx_stripe_invoice_'.length):''].flatMap(id=>id?index.get(id)||[]:[]);
 const latest=candidates.sort((a,b)=>b.created-a.created)[0];
 const stripeProcessing=transaction.paymentMethod==='stripe'&&transaction.status!=='paid'&&latest?.status==='pending';
 return {...transaction,stripeProcessing,status:stripeProcessing?'pending' as const:transaction.status,description:stripeProcessing?transaction.description.replace(/\s*\(Cobro denegado Stripe\)/gi,''):transaction.description};
}
