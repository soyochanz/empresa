import type {ClientContact, ComercialAccount, FinanceTransaction, PayoutTransaction, CommercialCommissionEntry} from '../types';
import {getSalesCommission, isAutomaticCommissionEligible} from './commission';
import {findRecurringOccurrence, getFinanceRecurrenceDate, isManualFinanceRecurrence, toFinanceDateKey} from './financeRecurrence';

export const minor = (value:number) => Math.round((Number(value) + Number.EPSILON) * 100);
export const commercialMoney = (value:number,currency='EUR') => new Intl.NumberFormat('es-ES',{style:'currency',currency}).format(value);
export function assignClientCommercial(tx:FinanceTransaction,client?:ClientContact):FinanceTransaction {
 if(tx.comercialId || tx.comercialEmail || tx.commissionAssigned === false || !client?.commissionCommercialId) return tx;
 return {...tx,comercialId:client.commissionCommercialId,commissionAssigned:true};
}
export function referralEntries(client:ClientContact,now=new Date()):CommercialCommissionEntry[] {
 return (client.referralAgreements||[]).flatMap(a=>{
  if(!client.commissionCommercialId)return [];
  const anchor=new Date(a.startDate+'T12:00:00');if(!Number.isFinite(anchor.getTime()))return [];
  const count=a.frequency==='once'?1:Math.min(a.installments||120,120);
  const total=minor(a.amount);const rows:CommercialCommissionEntry[]=[];
  for(let i=0;i<count;i++){
   const date=toFinanceDateKey(getFinanceRecurrenceDate(anchor,a.frequency==='yearly'?'yearly':'monthly',i));
   if(date>toFinanceDateKey(now)||a.endDate&&date>a.endDate)break;
   const base=a.frequency==='installments'?Math.floor(total/count)+(i<total%count?1:0):total;
   rows.push({id:`referral:${client.id}:${a.id}:${i}`,clientId:client.id,description:`${client.company||client.name} · ${a.concept}`,date,currency:a.currency,amount:Math.round(base*a.commercialPercentage/100)/100,baseAmount:base/100,percentage:a.commercialPercentage,kind:'referral',status:a.paidDates?.includes(date)?'earned':'awaiting_client'});
  }return rows;
 });
}
export function commercialLedger(account:ComercialAccount,transactions:FinanceTransaction[],clients:ClientContact[],now=new Date()){
 const explicit=account.commissionEntries||[];
 const replaced=new Set(explicit.flatMap(e=>e.linkedTransactionIds||[]));
 const extraIds=new Set(explicit.flatMap(e=>e.replacesExtraIds||[]));
 const belongs=(t:FinanceTransaction)=>t.comercialId===account.id||!!(t.comercialEmail&&t.comercialEmail.toLowerCase()===account.email.toLowerCase());
 // A paid manual source can represent its first actual receipt; Stripe sources are only schedules.
 const candidates=transactions.map(t=>t.commissionAssigned&&t.status==='paid'&&isManualFinanceRecurrence(t)&&!findRecurringOccurrence(t,t.date.slice(0,10),transactions)?{...t,isRecurring:false,recurrenceSourceId:t.id}:t);
 const rows:CommercialCommissionEntry[]=candidates.filter(t=>belongs(t)&&isAutomaticCommissionEligible(t)&&!replaced.has(t.id)&&t.status!=='failed').map(t=>({
  id:'tx:'+t.id,clientId:t.clientId,description:t.description,date:t.date,currency:t.currency||'EUR',amount:getSalesCommission(t,account.commissionPercentage??10),baseAmount:t.amount,percentage:account.commissionPercentage??10,kind:t.recurrenceSourceId?'recurring':'sale',status:t.status==='paid'?'earned':'awaiting_client',linkedTransactionIds:[t.id],
 }));
 for(const extra of account.extraCommissions||[]){
  if(extraIds.has(extra.id)||extra.linkedTransactionId&&rows.some(r=>r.linkedTransactionIds?.includes(extra.linkedTransactionId!)))continue;
  rows.push({id:'extra:'+extra.id,description:extra.reason,date:extra.date,amount:extra.amount,currency:extra.currency||'EUR',kind:'adjustment',status:extra.status==='pending'?'awaiting_client':'earned'});
 }
 rows.push(...explicit);
 for(const client of clients.filter(c=>c.commissionCommercialId===account.id&&c.isReferred)){
  for(const row of referralEntries(client,now))if(!rows.some(e=>e.id===row.id))rows.push(row);
 }
 const currencies=[...new Set([...rows.map(r=>r.currency),...(account.payouts||[]).map(p=>p.currency||'EUR')])];
 return currencies.map(currency=>{
  const entries=rows.filter(r=>r.currency===currency).sort((a,b)=>b.date.localeCompare(a.date));
  const earned=entries.filter(r=>r.status==='earned').reduce((s,r)=>s+minor(r.amount),0);
  const pending=entries.filter(r=>r.status==='awaiting_client').reduce((s,r)=>s+minor(r.amount),0);
  const paid=(account.payouts||[]).filter(p=>p.status==='completed'&&(p.currency||'EUR')===currency).reduce((s,p)=>s+minor(p.amount),0);
  return {currency,entries,earned:earned/100,pending:pending/100,paid:paid/100,available:Math.max(0,earned-paid)/100,overpaid:Math.max(0,paid-earned)/100};
 });
}
export function prepareCommercialWithdrawal(account:ComercialAccount,transactions:FinanceTransaction[],clients:ClientContact[],input:{id:string;amount:number;currency:'EUR'|'USD';method:'cash'|'transfer';date:string;note?:string}):PayoutTransaction{
 const existing=account.payouts?.find(p=>p.id===input.id);
 if(existing){if(minor(existing.amount)!==minor(input.amount)||(existing.currency||'EUR')!==input.currency)throw Error('Este identificador ya pertenece a otra liquidación.');return existing;}
 const balance=commercialLedger(account,transactions,clients).find(b=>b.currency===input.currency);
 if(!Number.isFinite(input.amount)||minor(input.amount)<=0||Math.abs(input.amount*100-minor(input.amount))>0.00001||!balance||minor(input.amount)>minor(balance.available))throw Error('El importe debe ser positivo y no superar el saldo disponible.');
 if(!['cash','transfer'].includes(input.method)||!/^\d{4}-\d{2}-\d{2}$/.test(input.date)||(!Number.isFinite(Date.parse(input.date))||new Date(input.date).toISOString().slice(0,10)!==input.date))throw Error('Revisa la fecha y el método de pago.');
 // Allocate oldest earned commissions first; referred amounts remain outside the company ledger.
 let consumed=minor(balance.paid),remaining=minor(input.amount),financeAmount=0;
 for(const entry of [...balance.entries].filter(e=>e.status==='earned').sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))){
  const amount=minor(entry.amount),used=Math.min(consumed,amount);consumed-=used;
  const taken=Math.min(remaining,amount-used);remaining-=taken;
  if(entry.kind!=='referral')financeAmount+=taken;
  if(!remaining)break;
 }
 return {id:input.id,comercialId:account.id,financeAmount:financeAmount/100,amount:minor(input.amount)/100,currency:input.currency,date:input.date,status:'completed',bankAccount:input.method==='cash'?'Efectivo':account.iban||'',paymentMethod:input.method,note:input.note?.trim()};
}
