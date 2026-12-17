import {WioButton} from './WioReceiptFields';
import {receiptFor,withReceipt} from '../utils/wioReceipt';
import {Clock3} from 'lucide-react';
import {ScheduleMethod} from './ClientMethods';
import {canChangeMethod} from '../utils/methodTarget';
import {db,invalidateSharedPipelineCache} from '../supabaseClient';
import type {FinanceTransaction} from '../types';
import {useExchangeRates} from '../utils/useExchangeRates';
import {indicativeAED} from '../utils/forecastAED';
import FutureInstallmentsEditor from './FutureInstallmentsEditor';
import CurrencySummary from './CurrencySummary';
import {aggregatePackages,isPackagePlatform,paymentInPeriod} from '../utils/platformPackages';
import PaymentBadges from './PaymentBadges';
import {customerRevenue} from '../utils/customerRevenue';
import {countryName} from '../utils/businessCountry';
import AgendaIcon,{useAgendaIcons} from './AgendaIcon';
import ConvertManualRecurrence from './ConvertManualRecurrence';
import {authenticatedFetch} from '../utils/authenticatedFetch';
import MarkScheduledPaymentPaid from './MarkScheduledPaymentPaid';
import CalendarMobile from './CalendarMobile';
import RenewPaymentLink from './RenewPaymentLink';
import NewScheduledPayment from './NewScheduledPayment';
import type {ClientContact} from '../types';
import React,{useState,useEffect,useRef} from 'react';
import {FileText,CalendarDays,ChevronRight,RefreshCw,X,Plus,Copy,Check,CreditCard,Landmark,Banknote,Trash2,Undo2} from 'lucide-react';
import {paymentMoney,paymentKey,paymentCanBeExcluded,groupPayments,buildPaymentMaster,type ScheduledPayment} from '../utils/paymentSchedule';
import {toFinanceDateKey} from '../utils/financeRecurrence';
import './upcomingPayments.css';
export function PaymentRows({payments,onEdit,onRenew,onMarkPaid,onExclude,onConvert,onFutureChanged}:{onFutureChanged?:()=>void;onConvert?:(p:ScheduledPayment)=>void;onExclude?:(p:ScheduledPayment)=>void;onMarkPaid?:(p:ScheduledPayment)=>void;onRenew?:(p:ScheduledPayment)=>void;payments:ScheduledPayment[];onEdit?:(p:ScheduledPayment)=>void}){
 const {rates}=useExchangeRates();
 const today=new Date();const monday=new Date(today.getFullYear(),today.getMonth(),today.getDate()-((today.getDay()+6)%7));const sunday=new Date(monday);sunday.setDate(sunday.getDate()+6);
 const thisWeek=(p:ScheduledPayment)=>!p.excluded&&p.state!=='paid'&&!p.processing&&p.date>=toFinanceDateKey(monday)&&p.date<=toFinanceDateKey(sunday);
 const [changing,setChanging]=useState<ScheduledPayment>();
 const [methodRows,setMethodRows]=useState<FinanceTransaction[]>();
 const [methodError,setMethodError]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  if(!changing)return;
  let active=true;
  dialog.current?.showModal();
  setMethodError('');setMethodRows(undefined);
  invalidateSharedPipelineCache(['finance_transactions']);
  db.getFinanceTransactions().then(rows=>{if(active)setMethodRows(rows)}).catch(()=>{if(active)setMethodError('No se pudo cargar el cobro.')});
  return ()=>{active=false};
 },[changing]);
 const [copied,setCopied]=useState('');const [copyError,setCopyError]=useState('');
 async function copyLink(p:ScheduledPayment){try{await navigator.clipboard.writeText(p.url!);setCopied(p.id);setCopyError('');}catch{setCopyError('No se pudo copiar. Mantén pulsado el enlace para copiarlo.');}}
 return <>{changing && <dialog ref={dialog} onClose={()=>setChanging(undefined)} className="receipt-dialog" aria-label="Cambiar método">
  <div className="receipt-head"><span className="receipt-icon"><CreditCard size={21}/></span><div><small>Forma de cobro</small><h3>Cambiar método</h3></div>
  <button type="button" aria-label="Cerrar método de pago" onClick={()=>dialog.current?.close()}><X size={18}/></button></div>
  <div className="receipt-summary"><div><strong>{changing.customer}</strong><p>{changing.description} · {changing.date}</p></div><b>{paymentMoney(changing)}</b></div>
  {methodRows?<ScheduleMethod expanded rows={methodRows} payment={changing} refresh={async()=>{onFutureChanged?.()}}/>:methodError||'Comprobando cuota…'}
 </dialog>}<div className="pay-rows">{copyError&&<p role="alert">{copyError}</p>}{payments.map(p=><article key={p.id} className={`pay-row state-${p.excluded?'excluded':p.processing?'processing':p.state|| (p.overdue?'overdue':'scheduled')} ${p.transitId?'is-in-transit':''} ${p.overdue?'pay-overdue':''} ${thisWeek(p)?'pay-this-week':''}`}>
  <time dateTime={p.date}>{thisWeek(p)&&<span className="pay-week-label">ESTA SEMANA</span>}{new Date(`${p.date}T12:00:00`).toLocaleDateString('es-ES',{day:'2-digit',month:'short',year:'numeric'})}<small className={`pay-state ${p.state||''}`}>{p.excluded?'Eliminado de previsión':p.processing?'Pago iniciado · pendiente de confirmación':p.transitId?'En tránsito · Wio':p.state==='paid'?'Pagado':p.state==='failed'?'Pendiente · intento fallido / caducado':p.stripeScheduled?'Cobro programado en Stripe':p.awaitingActivation?'Pendiente de activar':p.overdue?'Vencido · pendiente':p.state==='pending'?'Pendiente':p.date===toFinanceDateKey(new Date())?'Hoy':'Programado'}</small></time>
  <div className="pay-business"><span className="pay-logo"><span>{p.customer.split(/\s+/).slice(0,2).map(w=>w[0]).join('')}</span>{p.logo&&<img src={p.logo} alt={`Logo de ${p.customer}`} onError={e=>{e.currentTarget.style.display='none';}}/>}</span><div><strong>{p.customer}</strong>{p.person&&p.person!==p.customer&&<small className="pay-person">{p.person}</small>}<p>{p.description}</p><PaymentBadges payment={p}/>{p.estimated&&<small>Previsión estimada</small>}</div></div>
  <b>{indicativeAED(p,rates)}{p.currency!=='AED'&&<small className="block">{paymentMoney(p)}</small>}</b>{p.recurring&&!p.historical&&p.state!=='paid'&&!p.excluded&&((p.source==='stripe'&&p.subscriptionId)||(p.source==='manual'&&p.transactionId))&&<FutureInstallmentsEditor target={{source:p.source,id:p.subscriptionId||p.transactionId!,clientId:p.clientId,name:`${p.customer} · ${p.description}`}} onSaved={onFutureChanged}/>}{onMarkPaid && canChangeMethod(p) && <button type="button" onClick={()=>setChanging(p)}>Cambiar método</button>}{onConvert&&!p.excluded&&p.source==='manual'&&!p.recurring&&p.transactionId&&<button type="button" onClick={()=>onConvert(p)}>↻ Hacer recurrente</button>}{!p.excluded&&onMarkPaid&&p.source==='manual'&&p.state!=='paid'&&p.transactionId&&<button type="button" onClick={()=>onMarkPaid(p)}>Marcar como pagado</button>}{!p.excluded&&onRenew&&p.renewable&&<button type="button" onClick={()=>onRenew(p)}>Renovar enlace</button>}{!p.excluded&&onEdit&&!p.historical&&<button type="button" onClick={()=>onEdit(p)}>Editar</button>}{p.url&&p.awaitingActivation&&<button type="button" aria-label={`Copiar enlace de pago de ${p.customer}`} onClick={()=>void copyLink(p)}>{copied===p.id?<Check size={15}/>:<Copy size={15}/>} {copied===p.id?'Copiado':'Copiar enlace'}</button>}{onExclude&&paymentCanBeExcluded(p)&&<button className="pay-remove" type="button" onClick={()=>onExclude(p)}>{p.excluded?<Undo2 size={14}/>:<Trash2 size={14}/>} {p.excluded?'Restaurar':'Eliminar de previsión'}</button>}{p.url&&<a href={p.url} target="_blank" rel="noreferrer">{p.awaitingActivation?'Enlace ↗':'Stripe ↗'}</a>}
 </article>)}{!payments.length&&<p className="pay-empty">No hay cobros en esta vista.</p>}</div></>;
}
export default function UpcomingPayments({transactions=[],inline=false,payments,activity=[],master,error,loading,updated,onRefresh,onCalendar,contacts}:{transactions?:FinanceTransaction[];inline?:boolean;master?:ScheduledPayment[];activity?:ScheduledPayment[];contacts:ClientContact[];payments:ScheduledPayment[];error:string;loading:boolean;updated:string;onRefresh:()=>void;onCalendar:()=>void}){
 const {icons,setIcons}=useAgendaIcons();
 const [converting,setConverting]=useState<ScheduledPayment>();
 const [markingPaid,setMarkingPaid]=useState<ScheduledPayment>();
 const [renewing,setRenewing]=useState<ScheduledPayment>();
 const [open,setOpen]=useState(new URLSearchParams(window.location.search).get('cobros')==='1');
 const [creating,setCreating]=useState(false),[editing,setEditing]=useState<ScheduledPayment>();
 const [filter,setFilter]=useState('all'),[search,setSearch]=useState(''),[period,setPeriod]=useState('month');
 const [removing,setRemoving]=useState<ScheduledPayment>(),[busy,setBusy]=useState(false),[saveError,setSaveError]=useState('');
 const confirmationRef=useRef<HTMLElement>(null);
 useEffect(()=>{if(removing){confirmationRef.current?.scrollIntoView({block:'center',behavior:'smooth'});confirmationRef.current?.focus({preventScroll:true});}},[removing]);
 const today=toFinanceDateKey(new Date());
 const [selectedMonth,setSelectedMonth]=useState(today.slice(0,7));
 const rows=master||buildPaymentMaster(payments,activity);
 const {rates}=useExchangeRates();
 const next=rows.find(p=>p.state!=='failed'&&!p.excluded&&p.state!=='paid'&&!p.awaitingActivation&&p.date>=today);
 const visible=rows.filter(p=>{
  if(filter==='excluded'?!p.excluded:p.excluded)return false;
  if(filter==='paid'&&p.state!=='paid'||filter==='failed'&&p.state!=='failed'||filter==='pending'&&(p.state==='paid')||filter==='stripe'&&p.source!=='stripe'||filter==='manual'&&p.source!=='manual')return false;
  if(filter==='transit'&&!p.transitId)return false;
  if(!paymentInPeriod(p,period,today,selectedMonth))return false;
  if(filter==='transfer'&&!/transfer/i.test(p.method)||filter==='cash'&&p.method!=='Efectivo'||filter==='card'&&!/tarjeta|apple pay|google pay/i.test(p.method)||filter==='sepa'&&!/sepa|domiciliaci/i.test(p.method))return false;
  return `${p.customer} ${p.person||''} ${p.description} ${p.origin||''}`.toLowerCase().includes(search.toLowerCase());
 });
 const groups=groupPayments(visible);
 const revenue=customerRevenue(rows);
 const transit=rows.filter(p=>p.transitId&&!p.excluded);

 async function exclude(){if(!removing||busy)return;setBusy(true);setSaveError('');try{
  const response=await authenticatedFetch('/api/finance/forecast-exclusions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:paymentKey(removing),excluded:!removing.excluded})});
  const data=await response.json();if(!response.ok)throw Error(data.error||'No se pudo guardar.');
  window.dispatchEvent(new Event('althera:forecast-changed'));
  onRefresh();setRemoving(undefined);
 }catch(e){setSaveError(e instanceof Error?e.message:'No se pudo guardar.');}finally{setBusy(false);}}
 return <>
 {!inline&&<button className="pay-bar" onClick={()=>setOpen(true)}><CalendarDays size={19}/><strong>Próximos cobros</strong><span>{next?`${next.date} · ${next.origin||next.customer} · ${indicativeAED(next,rates)}`:loading?'Actualizando…':'Ver agenda de cobros'}</span><ChevronRight size={18}/></button>}
 {(open||inline)&&<div className={inline?'pay-inline':'pay-backdrop'} onClick={()=>!inline&&setOpen(false)}><section className="pay-panel" role={inline?'region':'dialog'} aria-modal={inline?undefined:true} aria-label="Próximos cobros" onClick={e=>e.stopPropagation()}>
 <header><div><span className="pay-eyebrow">FINANZAS / AGENDA</span><h2>Todos tus cobros. Un solo lugar.</h2><p>Historial y previsión de los próximos 12 meses, por empresa.</p></div>{!inline&&<button aria-label="Cerrar próximos cobros" onClick={()=>setOpen(false)}><X/></button>}</header>
 {transit.length>0&&<section className="transit-hub" aria-label="En tránsito a Wio">
  <div className="transit-heading"><Clock3 size={19}/><strong>En tránsito a Wio · {transit.length}</strong>
  <button type="button" onClick={()=>{setSearch('');setPeriod('all');setFilter(filter==='transit'?'all':'transit')}}>{filter==='transit'?'Ver todos':'Filtrar lista'}</button></div>
  <p>El cliente ya pagó. Estos importes quedan fuera del saldo de Wio hasta que confirmes el abono.</p>
  <div className="transit-list">{transit.map(p=>{
   const tx=transactions.find(t=>t.id===p.transitId);
   return <div key={p.transitId} className="transit-item"><div><strong>{p.customer}</strong><small>{p.description} · {p.date}</small></div><b>{paymentMoney(p)}</b>
    {tx&&<WioButton tx={tx} label="Registrar abono" save={async r=>{
      invalidateSharedPipelineCache(['finance_transactions']);
      const latest=(await db.getFinanceTransactions()).find(t=>t.id===tx.id);
      if(!latest||receiptFor(latest)?.state!=='transit'||latest.amount!==tx.amount||latest.currency!==tx.currency)throw Error('El cobro ha cambiado. Actualiza la lista.');
      await db.updateFinanceTransaction(withReceipt(latest,r));onRefresh();
    }}/>}</div>
  })}</div>
 </section>}
 <CalendarMobile mode="payments"/>
 <div className="pay-toolbar"><button onClick={()=>{setEditing(undefined);setCreating(true);}}><Plus size={17}/> Nuevo cobro</button><button disabled={loading} onClick={onRefresh}><RefreshCw size={16}/>{loading?'Actualizando…':'Actualizar'}</button><button onClick={()=>{setOpen(false);onCalendar();}}>Ver calendario</button><small>{updated&&`Actualizado ${updated}`}</small></div>
 {error&&<p role="alert" className="pay-warning">{error}</p>}
 {removing&&<section ref={confirmationRef} tabIndex={-1} className="pay-month-history" role="alertdialog" aria-label="Eliminar de previsión"><h3>{removing.excluded?'Restaurar cobro':'Eliminar de previsión'}</h3><p>{removing.customer} · {paymentMoney(removing)} · {removing.date}</p><p>Se retira solo esta cuota de la agenda y del cálculo de previsión. Podrás recuperarla en «Eliminados». No borra movimientos ni cancela suscripciones o enlaces de Stripe.</p>{saveError&&<p role="alert">{saveError}</p>}<div className="pay-toolbar"><button disabled={busy} onClick={()=>void exclude()}>{busy?'Guardando…':removing.excluded?'Restaurar':'Confirmar eliminación'}</button><button disabled={busy} onClick={()=>setRemoving(undefined)}>Cancelar</button></div></section>}
 {converting?<ConvertManualRecurrence payment={converting} onSaved={onRefresh} onClose={()=>setConverting(undefined)}/>:markingPaid?<MarkScheduledPaymentPaid payment={markingPaid} onSaved={onRefresh} onClose={()=>setMarkingPaid(undefined)}/>:renewing?<RenewPaymentLink payment={renewing} contacts={contacts} onSaved={onRefresh} onClose={()=>setRenewing(undefined)}/>:creating?<NewScheduledPayment key={editing?.id||'new'} editing={editing} contacts={contacts} onSaved={onRefresh} onClose={()=>setCreating(false)}/>:<>
 <div className="pay-filters"><input placeholder="Buscar empresa, cliente o servicio" aria-label="Buscar cobros" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filtrar cobros" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todos los estados</option><option value="transit">En tránsito a Wio</option><option value="pending">Pendientes y próximos</option><option value="paid">Pagados</option><option value="failed">Fallidos / caducados</option><option value="stripe">Stripe</option><option value="manual">Fuera de Stripe</option><option value="transfer">Transferencia</option><option value="cash">Efectivo</option><option value="card">Tarjeta</option><option value="sepa">Domiciliación SEPA</option><option value="excluded">Eliminados</option></select><select aria-label="Periodo de cobros" value={period} onChange={e=>setPeriod(e.target.value)}><option value="all">Todo el historial y previsión</option><option value="month">Este mes</option><option value="previous">Mes pasado</option><option value="custom">Elegir mes</option><option value="future">Desde hoy</option></select>{period==='custom'&&<input type="month" aria-label="Mes de cobros" value={selectedMonth} onChange={e=>setSelectedMonth(e.target.value)}/>}</div>
 <CurrencySummary payments={visible}/>
 <div className="pay-groups">{groups.map(group=><details key={group.id} className="pay-group" open><summary><div className="pay-group-brand">{icons[group.id]?<img className="pay-company-logo" src={icons[group.id]} alt=""/>:group.origin==='instaremoveai'?<img className="pay-product-logo insta" src="/instaremove-logo-transparent.png" alt="InstaremoveAI"/>:group.origin==='bites'?<img className="pay-product-logo bites" src="/bites-logo.png" alt="Bites"/>:group.origin==='generateyourcv'?<span className="pay-logo"><FileText size={28}/></span>:group.logo?<img className="pay-company-logo" src={group.logo} alt=""/>:null}<strong>{group.name}</strong>{contacts.filter(c=>c.id===group.id).map(c=><span key={c.id} className="pay-company-place">{countryName(c.countryCode)&&<img src={`/flags/${c.countryCode!.toLowerCase()}.svg`} alt={countryName(c.countryCode)} title={countryName(c.countryCode)}/>}<span>{[c.businessCity,countryName(c.countryCode)].filter(Boolean).join(' · ')}</span></span>)}<span className="pay-lifetime" title="Cobros confirmados del historial registrado, antes de comisiones; no incluye previsiones."><small>Cobrado histórico</small><b>{(revenue.get(group.id)||[]).map(p=>paymentMoney(p)).join(' · ')||'Sin cobros'}</b></span></div><span>{group.payments.length} cobros <ChevronRight size={16}/></span></summary><AgendaIcon groupKey={group.id} onSaved={(key,icon)=>setIcons(v=>({...v,[key]:icon}))}/>{isPackagePlatform(group.origin)?<div className="pay-package-grid">{aggregatePackages(group.payments).map(pack=><article className="pay-package-card" key={pack.id}><span className="pay-eyebrow">{group.name}</span><h3>{pack.name}</h3><small>{pack.count} cobros · {pack.currency}</small><dl><div><dt>Cobrado</dt><dd>{paymentMoney({amount:pack.paid/100,currency:pack.currency})}</dd></div><div><dt>Pendiente / previsto</dt><dd>{paymentMoney({amount:pack.pending/100,currency:pack.currency})}</dd></div>{pack.processing>0&&<div><dt>En proceso</dt><dd>{paymentMoney({amount:pack.processing/100,currency:pack.currency})}</dd></div>}{pack.excluded>0&&<div><dt>Excluido</dt><dd>{paymentMoney({amount:pack.excluded/100,currency:pack.currency})}</dd></div>}</dl></article>)}</div>:<PaymentRows onFutureChanged={onRefresh} payments={group.payments.map(p=>({...p,logo:icons[group.id]||p.logo}))} onConvert={setConverting} onMarkPaid={setMarkingPaid} onRenew={setRenewing} onExclude={p=>{setSaveError('');setRemoving(p);}} onEdit={p=>{setEditing(p);setCreating(true);}}/>}</details>)}{!groups.length&&<p className="pay-empty">No hay cobros con estos filtros.</p>}</div>
 </>}
 <footer>Los importes futuros son previsiones. Las divisas se muestran separadas. Los pagos por domiciliación no se consideran cobrados hasta su confirmación.</footer>
 </section></div>}
 </>;
}
