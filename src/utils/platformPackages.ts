import type {ScheduledPayment} from './paymentSchedule';

export const isPackagePlatform = (origin?:string) => origin === 'instaremoveai' || origin === 'generateyourcv';
export function packageLabel(p:ScheduledPayment) {
 const text = `${p.packageName || ''} ${p.description}`;
 // Explicit product names only: never infer a plan from its discounted price.
 if (/\bpremium\b/i.test(text)) return 'Premium';
 if (/launch promotion|lanzamiento/i.test(text)) return 'Promoción de lanzamiento';
 if (/\bessential\b/i.test(text)) return 'Essential';
 if (/\bpro\b/i.test(text)) return 'Pro';
 if (/\b(basic|básico|basico)\b/i.test(text)) return 'Basic';
 if (/\b(standard|estándar)\b/i.test(text)) return 'Standard';
 if (/\bplus\b/i.test(text)) return 'Plus';
 return p.packageName?.trim() || 'Otros paquetes';
}
export function aggregatePackages(rows:ScheduledPayment[]) {
 const groups = new Map<string,{id:string;name:string;currency:string;count:number;paid:number;pending:number;processing:number;excluded:number}>();
 for(const p of rows) {
  const name=packageLabel(p),currency=p.currency.toUpperCase(),id=`${name}:${currency}`;
  const group=groups.get(id)||{id,name,currency,count:0,paid:0,pending:0,processing:0,excluded:0};
  group.count++;
  const key=p.excluded?'excluded':p.processing?'processing':p.state==='paid'?'paid':'pending';
  group[key]+=Math.round(p.amount*100);
  groups.set(id,group);
 }
 return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
export function paymentInPeriod(p:ScheduledPayment,period:string,today:string,selectedMonth:string) {
 if(period==='month')return p.date.slice(0,7)===today.slice(0,7);
 if(period==='previous'){
  const [y,m]=today.split('-').map(Number);
  const previous=`${m===1?y-1:y}-${String(m===1?12:m-1).padStart(2,'0')}`;
  return p.date.slice(0,7)===previous;
 }
 if(period==='custom')return p.date.slice(0,7)===selectedMonth;
 return period!=='future'||p.date>=today;
}
