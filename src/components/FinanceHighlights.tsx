import React from 'react';
import {Wallet,Users,Landmark,ArrowDownLeft,Clock3,TrendingUp} from 'lucide-react';
import type {monthlyFunds} from '../utils/monthlyFunds';
import './financeHighlights.css';

type Destination='payroll'|'commercials'|'expenses'|'forecast';
type Props={
 funds:ReturnType<typeof monthlyFunds>; currency:string; month:string;
 income:string[]; open:(destination:Destination)=>void;
 accountStatus:string; teamStatus:string; expenseStatus:string;
};
export default function FinanceHighlights({funds:f,currency,month,income,open,accountStatus,teamStatus,expenseStatus}:Props){
 const fmt=new Intl.NumberFormat('es-ES',{style:'currency',currency,currencyDisplay:'code'});
 const money=(amount:number,status='')=>status||(Number.isFinite(amount)?fmt.format(amount):'Falta conversión');
 const label=new Date(month+'-01T12:00:00').toLocaleString('es-ES',{month:'long'});
 const items=[
  {title:'Cobrado',Icon:ArrowDownLeft},{title:'Por cobrar',Icon:Clock3},{title:'Previsión de ingresos',Icon:TrendingUp}
 ];
 return <section className="funds-overview" aria-label={'Resumen de '+label}>
  <div className="funds-main">
   <article>
    <h3><Wallet/>Saldo actual</h3>
    <strong>{money(f.total,accountStatus)}</strong>
    <p>Stripe disponible + Wio + efectivo</p>
   </article>
   <article>
    <h3><Users/>Equipo · {label}</h3>
    <strong>{money(f.team,teamStatus)}</strong>
    <button onClick={()=>open('payroll')}>Nóminas del mes <b>{money(f.salaries,teamStatus)}</b></button>
    <button onClick={()=>open('commercials')}>Comisiones por liquidar <b>{money(f.commissions,teamStatus)}</b></button>
   </article>
   <article className={f.remaining<0?'deficit':''}>
    <h3><Landmark/>Tras pagar lo pendiente</h3>
    <strong>{money(f.remaining,accountStatus||teamStatus||expenseStatus)}</strong>
    <button onClick={()=>open('payroll')}>Nóminas pendientes <b>{money(f.unpaid,teamStatus)}</b></button>
    <button onClick={()=>open('commercials')}>Comisiones <b>{money(f.commissions,teamStatus)}</b></button>
    <button onClick={()=>open('expenses')}>Otros pagos de {label} <b>{money(f.bills,expenseStatus)}</b></button>
   </article>
  </div>
  <div className="funds-incomes">{items.map(({title,Icon},i)=><button key={title} onClick={()=>open('forecast')}>
   <Icon/><span>{title} · {label}</span><b>{income[i]}</b>
  </button>)}</div>
 </section>;
}
