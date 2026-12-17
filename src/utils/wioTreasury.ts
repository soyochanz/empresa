import {receiptFor} from './wioReceipt';
import type {FinanceTransaction} from '../types';
import {convertCurrency,type ExchangeRates} from './currency';
export const WIO_OPENING_ID='tx_wio_opening_balance';
export function wioTreasury(transactions:FinanceTransaction[],rates?:ExchangeRates|null){
 const opening=transactions.find(t=>t.id===WIO_OPENING_ID&&t.status==='paid');
 const transit=transactions.filter(t=>!t.excludedFromLedger&&receiptFor(t)?.state==='transit');
 const movements=transactions.filter(t=>receiptFor(t)?.state!=='transit').map(t=>{
  const r=receiptFor(t);
  return r?.state==='received'?{...t,date:r.date,amount:r.net,currency:'AED' as const}:t;
 }).filter(t=>t.id!==WIO_OPENING_ID&&t.paymentAccount==='wio_uae'&&!t.isRecurring&&!t.excludedFromLedger&&(!opening||t.date.slice(0,10)>opening.date.slice(0,10)));
 const paid=movements.filter(t=>t.status==='paid');
 // A bank balance must not fluctuate with indicative report FX. Foreign-currency
 // entries need reconciliation to their actual AED settlement before consolidation.
 const unresolved=paid.filter(t=>(t.currency||'EUR')!=='AED');
 let balanceAED=opening&&(opening.currency||'AED')==='AED'&&!unresolved.length?Math.round(opening.amount*100):null;
 for(const t of paid){if(balanceAED===null)break;balanceAED+=(t.type==='income'?1:-1)*Math.round(t.amount*100);}
 balanceAED=balanceAED===null?null:balanceAED/100;
 const balance=balanceAED===null?null:convertCurrency(balanceAED,'AED','EUR',rates);
 const pending=transactions.filter(t=>t.paymentAccount==='wio_uae'&&!t.isRecurring&&!t.excludedFromLedger&&t.status==='pending'&&t.type==='expense');
 const reserved=pending.reduce((sum,t)=>sum+Math.round((convertCurrency(t.amount,t.currency||'EUR','AED',rates)??NaN)*100),0);
 const availableAED=balanceAED===null||!Number.isFinite(reserved)?null:(Math.round(balanceAED*100)-reserved)/100;
 return {opening,transit,movements,balance,balanceAED,unresolved,reservedAED:reserved/100,availableAED,pending};
}
