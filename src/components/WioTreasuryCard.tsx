import {WioButton} from './WioReceiptFields';
import {manualBank,withReceipt} from '../utils/wioReceipt';
import {formatAED,totalAED} from '../utils/forecastAED';
import {ArrowDownLeft,ArrowUpRight,ChevronDown,Clock3} from 'lucide-react';
import type {FinanceTransaction} from '../types';
import {wioTreasury} from '../utils/wioTreasury';
import {type ExchangeRates} from '../utils/currency';
import './wioTreasury.css';

const shortDate = new Intl.DateTimeFormat('es-ES', {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

function renderMovement(tx: FinanceTransaction) {
 const income = tx.type === 'income';
 const paid = tx.status === 'paid';
 const failed = tx.status === 'failed';
 const status = paid ? (income ? 'Entrada' : 'Salida') : failed ? 'Fallido o cancelado' : income ? 'En tránsito' : 'Por pagar';
 const Icon = income ? ArrowDownLeft : ArrowUpRight;
 const day = tx.date.slice(0,10);
 const amount = new Intl.NumberFormat('es-ES',{style:'currency',currency:tx.currency||'EUR'}).format(tx.amount);
 return <li key={tx.id} className="wio-row" data-flow={failed ? 'failed' : income ? 'in' : 'out'}>
   <span className="wio-icon"><Icon aria-hidden="true" size={18} strokeWidth={2.4}/></span>
   <div className="wio-info">
    <span className="wio-concept">{tx.description}</span>
    <div className="wio-meta">
     <span className={!paid && !failed ? 'wio-wait' : 'wio-label'}>{status}</span>
     <time dateTime={day}>{Number.isFinite(Date.parse(day)) ? shortDate.format(new Date(day)) : day}</time>
    </div>
   </div>
   <strong className="wio-value">{paid ? income ? '+' : '−' : ''}{amount}</strong>
 </li>;
}

export default function WioTreasuryCard({transactions,rates,monthIncome,onSave}:{monthIncome:{label:string; pending:number; loading:boolean; partial:boolean};transactions:FinanceTransaction[];rates?:ExchangeRates|null;onSave:(t:FinanceTransaction)=>Promise<void>}){
 const state=wioTreasury(transactions,rates);
 const projected = state.balanceAED === null ? null : totalAED([{amount:state.balanceAED},{amount:monthIncome.pending}]);
 return <section className="wio-treasury relative flex min-w-0 flex-col rounded-3xl border border-violet-300/20 bg-violet-400/5 p-5"><div className="flex items-start justify-between gap-5"><div><p className="text-xs font-bold uppercase tracking-widest text-violet-400">Tesorería · Wio Emiratos</p><h3 className="mt-1 text-sm font-bold">Saldo registrado</h3></div><span className="flex h-14 w-24 shrink-0 items-center justify-center rounded-2xl bg-[#ddccfe]"><img src="/wio-logo.svg" alt="Wio Bank" width="64" height="26" className="h-auto w-16" /></span></div><strong className="mt-5 text-3xl font-black">{state.balanceAED===null?(state.opening?'Pendiente de conciliar en AED':'Saldo inicial pendiente'):new Intl.NumberFormat('es-ES',{style:'currency',currency:'AED'}).format(state.balanceAED)}</strong>
 <div className="wio-projection">
  <div>Cierre estimado de {monthIncome.label}
   <strong>{monthIncome.loading ? 'Cargando…' : projected===null ? 'Por conciliar' : formatAED(projected)}</strong>
  </div>
  <p>{!monthIncome.loading && Number.isFinite(monthIncome.pending) && <span>+{formatAED(monthIncome.pending)} por cobrar · </span>}Sin descontar gastos pendientes</p>
  {monthIncome.partial && <p className="wio-warning">Previsión parcial. Algunos cobros no se han podido actualizar.</p>}
 </div>
 {!!state.transit.length&&<details className="mb-3 rounded-xl border border-violet-400/30 p-3 text-xs">
  <summary className="cursor-pointer font-semibold">En tránsito · {state.transit.length}</summary>
  {state.transit.map(t=><div key={t.id} className="mt-3 flex flex-wrap items-center justify-between gap-2">
   <span>{t.description} · {t.amount} {t.currency||'EUR'}</span>
   {manualBank(t)&&<WioButton tx={t} label="Registrar abono" save={r=>onSave(withReceipt(t,r))}/>}
  </div>)}
 </details>}
 {!!state.pending.length && <div className="wio-reserve">
  <details>
   <summary>
    <Clock3 size={17} aria-hidden="true"/>
    <span>Pagos pendientes ({state.pending.length})</span>
    <strong>{formatAED(state.reservedAED)}</strong>
    <ChevronDown className="wio-chevron" size={16} aria-hidden="true"/>
   </summary>
   <ul>{state.pending.map(renderMovement)}</ul>
  </details>
  <div className="wio-available">Disponible tras pagarlos <strong>{state.availableAED===null?'Por conciliar':formatAED(state.availableAED)}</strong></div>
  <p>Solo incluye gastos únicos pendientes de pago. Excluye cuotas futuras y nóminas recurrentes.</p>
 </div>}
 <div className="wio-history">
  <h4>Últimos movimientos</h4>
  {state.movements.length ? <ul>
    {[...state.movements].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4).map(renderMovement)}
  </ul> : <p className="text-sm text-slate-500">Todavía no hay movimientos registrados.</p>}
 </div>
 </section>;
}
