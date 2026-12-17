import {useState} from 'react';
import {forecastAED,totalAED,formatAED} from '../utils/forecastAED';

export default function ForecastCalendar({month,rows}:{month:string;rows:ReturnType<typeof forecastAED>}){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Dubai'}).format(new Date());
 const first=new Date(month+'-01T12:00:00');
 const count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
 const [day,setDay]=useState(()=>today.startsWith(month)?today:rows[0]?.date.slice(0,10)||month+'-01');
 const selected=rows.filter(p=>p.date.slice(0,10)===day);
 return <section className="rounded-3xl border p-3 sm:p-5" aria-label="Calendario diario de cobros">
  <h3 className="font-bold">Cobros diarios · AED</h3>
  <p className="mb-4 mt-1 text-xs opacity-75">Importe bruto en la fecha prevista del cliente. La transferencia de Stripe a Wio puede llegar más tarde.</p>
  <div className="grid grid-cols-7 gap-1 sm:gap-2">
   {['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(d=><span className="text-center text-xs opacity-70" key={d}>{d}</span>)}
   {Array.from({length:count},(_,i)=>{
    const date=month+'-'+String(i+1).padStart(2,'0');
    const list=rows.filter(p=>p.date.slice(0,10)===date);
    const due=list.filter(p=>p.state!=='paid'),paid=list.filter(p=>p.state==='paid');
    const label=(n:number)=>formatAED(n).replace(' AED','');
    return <button key={date} type="button" aria-pressed={day===date} aria-current={date===today?'date':undefined}
     aria-label={date+' · por cobrar '+formatAED(totalAED(due))+' · cobrado '+formatAED(totalAED(paid))}
     style={{gridColumnStart:i===0?(first.getDay()+6)%7+1:undefined,overflowWrap:'anywhere',...(date===day?{outline:'2px solid #6366f1',outlineOffset:'-2px'}:{})}}
     onClick={()=>setDay(date)} className="flex min-h-20 min-w-0 flex-col items-center gap-1 rounded-xl border p-1 text-[10px] tabular-nums sm:items-start sm:p-3 sm:text-sm">
     <span className={date===today?'rounded-full bg-indigo-600 px-1.5 text-white':'opacity-75'}>{i+1}</span>
     {!!due.length&&<strong className="text-indigo-600 dark:text-indigo-300">{label(totalAED(due))}</strong>}
     {!!paid.length&&<span className="text-emerald-700 dark:text-emerald-300">✓ {label(totalAED(paid))}</span>}
    </button>;
   })}
  </div>
  <div aria-live="polite" className="mt-4 space-y-2 text-sm">
   <strong>{new Date(day+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'long'})} · Por cobrar {formatAED(totalAED(selected.filter(p=>p.state!=='paid')))}</strong>
   {!selected.length&&<p>Sin cobros previstos para este día.</p>}
   {selected.map(p=><div key={p.id} className="flex items-center justify-between gap-3 border-t pt-2">
    <div className="min-w-0 break-words">{p.customer}<small className="block opacity-75">{p.description} · {p.state==='paid'?'✓ Cobrado':p.processing?'Iniciado':p.stripeScheduled?'Programado en Stripe':p.overdue?'Vencido':'Previsto'}</small></div>
    <div className="shrink-0 text-right"><strong>{formatAED(p.amount)}</strong>{p.originalCurrency!=='AED'&&<small className="block">{p.originalAmount} {p.originalCurrency}</small>}</div>
   </div>)}
  </div>
 </section>;
}
