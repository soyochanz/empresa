import {convertCurrency,type ExchangeRates} from './currency';
import type {ScheduledPayment} from './paymentSchedule';

export function forecastAED(payments:ScheduledPayment[],rates?:ExchangeRates|null){
 return payments.filter(p=>!p.excluded && (p.state!=='failed'||p.processing)).map(p=>{
  const amount=convertCurrency(p.amount,p.currency.toUpperCase(),'AED',rates);
  return {...p,originalAmount:p.amount,originalCurrency:p.currency,currency:'AED' as const,
   amount:amount??NaN,state:p.processing?'pending' as const:p.state};
 });
}
export function totalAED(rows:{amount:number}[]){
 return rows.reduce((n,p)=>n+Math.round(p.amount*100),0)/100;
}
export const formatAED=(n:number)=>Number.isFinite(n)?n.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' AED':'Cambio pendiente';

export function indicativeAED(p:Pick<ScheduledPayment,'amount'|'currency'>,rates?:ExchangeRates|null){
 return formatAED(convertCurrency(p.amount,p.currency.toUpperCase(),'AED',rates)??NaN);
}
