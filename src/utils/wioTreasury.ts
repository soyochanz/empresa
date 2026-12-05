import type {FinanceTransaction} from '../types';
import {convertCurrency,type ExchangeRates} from './currency';
export const WIO_OPENING_ID='tx_wio_opening_balance';
export function wioTreasury(transactions:FinanceTransaction[],rates?:ExchangeRates|null){
 const opening=transactions.find(t=>t.id===WIO_OPENING_ID&&t.status==='paid');
 const movements=transactions.filter(t=>t.id!==WIO_OPENING_ID&&t.paymentAccount==='wio_uae'&&!t.isRecurring&&!t.excludedFromLedger&&(!opening||t.date.slice(0,10)>opening.date.slice(0,10)));
 const paid=movements.filter(t=>t.status==='paid');
 let balance=opening?convertCurrency(opening.amount,opening.currency||'AED','EUR',rates):null;
 for(const t of paid){const amount=convertCurrency(t.amount,t.currency||'EUR','EUR',rates);if(amount===null||balance===null){balance=null;break;}balance+=t.type==='income'?amount:-amount;}
 return {opening,movements,balance};
}
