export const CURRENCIES = ['EUR','USD','AED','GBP','MXN','CHF'] as const;
export type Currency = typeof CURRENCIES[number];
export function currencyCode(value:unknown,fallback:Currency='EUR'):Currency {
 const code=String(value||fallback).toUpperCase();
 if(!CURRENCIES.includes(code as Currency))throw new Error('Divisa no admitida.');
 return code as Currency;
}
export interface ExchangeRates {base:'EUR';date:string;rates:Record<string,number>}
export function convertCurrency(amount:number,from:string,to:string,rates?:ExchangeRates|null):number|null {
 if(from===to)return amount;
 const source=rates?.rates[from],target=rates?.rates[to];
 if(!source||!target||!Number.isFinite(source)||!Number.isFinite(target))return null;
 return Math.round(amount/source*target*100)/100;
}
