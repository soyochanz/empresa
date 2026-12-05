import type Stripe from 'stripe';
export const UAE_STRIPE_ACCOUNT = 'acct_1UOtALHJlgS1C2ZZ';
export function wioPayoutRow(accountId:string,payout:Stripe.Payout) {
 const bank=payout.destination;
 if(accountId!==UAE_STRIPE_ACCOUNT || !bank || typeof bank==='string' || bank.object!=='bank_account' || !('country' in bank) || bank.country!=='AE' || !/\bwio\b/i.test(bank.bank_name||'')) return null;
 if(!Number.isSafeInteger(payout.amount)||payout.amount<0||!['aed','eur','usd','gbp','chf','mxn'].includes(payout.currency))throw new Error('Importe/divisa de transferencia no admitidos.');
 const status=payout.status==='paid'?'paid':['failed','canceled'].includes(payout.status)?'failed':'pending';
 return {id:`tx_stripe_payout_${accountId}_${payout.id}`,user_id:null,type:'income',category:'Transferencia interna',amount:payout.amount/100,date:new Date(payout.arrival_date*1000).toISOString().slice(0,10),description:`Traspaso Stripe Emiratos → Wio · ${payout.id} [PM:transfer] [PACC:wio_uae] [CURRENCY:${payout.currency.toUpperCase()}]`,isRecurring:false,recurrencePeriod:null,status};
}
