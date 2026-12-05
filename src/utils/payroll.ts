import type {FinanceTransaction} from '../types';
import {getRecurringOccurrenceId} from './financeRecurrence';
export const PAYROLL_PREFIX='payroll_employee_';
export function payrollDate(date=new Date()){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dubai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);return ['year','month','day'].map(k=>parts.find(p=>p.type===k)?.value).join('-');}
export const payrollSources=(rows:FinanceTransaction[])=>rows.filter(t=>t.id.startsWith(PAYROLL_PREFIX)&&t.isRecurring);
export function payrollEntry(source:FinanceTransaction,month:string,amount:number,paid:boolean,now=new Date()):FinanceTransaction {
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||month<source.date.slice(0,7))throw new Error('Mes de nómina no válido.');
 if(!Number.isFinite(amount)||amount<=0)throw new Error('Indica un importe mayor que cero.');
 if(paid&&month>payrollDate(now).slice(0,7))throw new Error('No se puede marcar una nómina futura como pagada.');
 const scheduled=month+'-01';
 return {...source,id:getRecurringOccurrenceId(source.id,scheduled),amount:Math.round(amount*100)/100,date:paid?payrollDate(now):scheduled,status:paid?'paid':'pending',description:source.description+' · '+month,isRecurring:false,recurrencePeriod:undefined,recurrenceSourceId:source.id,recurrenceScheduledDate:scheduled,paidAt:paid?now.toISOString():undefined};
}
