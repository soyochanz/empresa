import type {ClientContact,ComercialAccount,FinanceTransaction} from '../types';
import {convertCurrency,type ExchangeRates} from './currency';
import {minor,commercialLedger} from './commercialLedger';
import {isCommercialCashout} from './commercialCashout';
import {payrollSources} from './payroll';
import {findRecurringOccurrence} from './financeRecurrence';
import {buildExpenseMaster,paymentsForMonth} from './paymentSchedule';

export function monthlyFunds(month:string,transactions:FinanceTransaction[],contacts:ClientContact[],accounts:ComercialAccount[],
 excluded:string[],rates:ExchangeRates|null|undefined,currency:string,balances:{amount:number;currency:string}[]){
 const cents=(amount:number,from:string)=>amount===0?0:minor(convertCurrency(amount,from.toUpperCase(),currency,rates)??NaN);
 const total=balances.reduce((sum,b)=>sum+cents(b.amount,b.currency),0);
 const payrollIds=new Set<string>();
 let salaries=0,unpaid=0;
 for(const source of payrollSources(transactions)){
  payrollIds.add(source.id);
  if(source.date.slice(0,7)>month) continue;
  const entry=findRecurringOccurrence(source,month+'-01',transactions);
  if(entry) payrollIds.add(entry.id);
  const amount=cents(entry?.amount??source.amount,entry?.currency||source.currency||'AED');
  salaries+=amount;
  if(entry?.status!=='paid') unpaid+=amount;
 }
 const commissions=accounts.flatMap(a=>commercialLedger(a,transactions,contacts))
  .reduce((sum,b)=>sum+cents(b.available,b.currency),0);
 // Pagos already resolves recurring schedules and their recorded occurrences.
 const expenses=transactions.filter(t=>t.type==='expense'&&!t.excludedFromLedger&&!payrollIds.has(t.id)
  &&!isCommercialCashout(t)&&!t.id.startsWith('tx_stripe_payout_')&&t.category.trim().toLowerCase()!=='transferencia interna');
 const agenda=buildExpenseMaster(expenses,contacts,excluded,new Date(month+'-01T12:00:00'));
 const bills=paymentsForMonth(agenda,month).filter(p=>p.state!=='paid'&&p.state!=='failed')
  .reduce((sum,p)=>sum+cents(p.amount,p.currency),0);
 return {total:total/100,salaries:salaries/100,unpaid:unpaid/100,commissions:commissions/100,
  team:(salaries+commissions)/100,bills:bills/100,remaining:(total-unpaid-commissions-bills)/100};
}
