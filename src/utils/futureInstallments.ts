import type {FinanceTransaction} from '../types';

export interface RecurrencePrice {from: string; amount: number}
export const priceScheduleTag = /\s*\[RECUR_PRICES:([^\]]+)\]/g;
export function readRecurrencePrices(description: string): RecurrencePrice[] {
 const match = description.match(/\[RECUR_PRICES:([^\]]+)\]/);
 if (!match) return [];
 const rows = JSON.parse(decodeURIComponent(match[1]));
 if (!Array.isArray(rows) || rows.some(row => !validPrice(row.amount) || !validDate(row.from))) throw Error('La programación de importes no es válida.');
 return rows.sort((a,b) => a.from.localeCompare(b.from));
}
export function validDate(date: unknown): date is string {
 return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0,10) === date;
}
export function validPrice(amount: unknown): amount is number {
 return typeof amount === 'number' && Number.isFinite(amount) && amount > 0 && amount <= 1000000 && Math.abs(amount*100-Math.round(amount*100)) < 0.000001;
}
export function writeRecurrencePrices(description: string, rows: RecurrencePrice[]): string {
 return description.replace(priceScheduleTag,'').trim() + (rows.length ? ` [RECUR_PRICES:${encodeURIComponent(JSON.stringify(rows))}]` : '');
}
export function recurrenceAmount(source: Pick<FinanceTransaction,'date'|'amount'|'firstAmount'|'nextAmount'|'recurrencePrices'>, date: string, existing?: Pick<FinanceTransaction,'amount'|'status'|'invoiceId'>): number {
 // Existing ledger rows are concrete instalments, not template projections.
 if (existing) return existing.amount;
 const price = [...(source.recurrencePrices || [])].sort((a,b)=>b.from.localeCompare(a.from)).find(row=>row.from<=date.slice(0,10));
 return price?.amount ?? existing?.amount ?? (date.slice(0,10)===source.date.slice(0,10) ? source.firstAmount ?? source.amount : source.nextAmount ?? source.amount);
}
