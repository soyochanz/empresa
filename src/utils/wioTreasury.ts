import type {FinanceTransaction} from '../types';
import {convertCurrency,type ExchangeRates} from './currency';
export const WIO_OPENING_ID='tx_wio_opening_balance';
export function wioTreasury(transactions:FinanceTransaction[],rates?:ExchangeRates|null){
 const opening=transactions.find(t=>t.id===WIO_OPENING_ID&&t.status==='paid');
 const movements=transactions.filter(t=>t.id!==WIO_OPENING_ID&&t.paymentAccount==='wio_uae'&&!t.isRecurring&&!t.excludedFromLedger&&(!opening||t.date.slice(0,10)>opening.date.slice(0,10)));
 const paid=movements.filter(t=>t.status==='paid');
 // A bank balance must not fluctuate with indicative report FX. Foreign-currency
 // entries need reconciliation to their actual AED settlement before consolidation.
 const unresolved=paid.filter(t=>(t.currency||'EUR')!=='AED');
 let balanceAED=opening&&(opening.currency||'AED')==='AED'&&!unresolved.length?Math.round(opening.amount*100):null;
 for(const t of paid){if(balanceAED===null)break;balanceAED+=(t.type==='income'?1:-1)*Math.round(t.amount*100);}
 balanceAED=balanceAED===null?null:balanceAED/100;
 const balance=balanceAED===null?null:convertCurrency(balanceAED,'AED','EUR',rates);
 return {opening,movements,balance,balanceAED,unresolved};
}
