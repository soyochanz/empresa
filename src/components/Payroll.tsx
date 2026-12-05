import {useState} from 'react';
import {CheckCircle2,Users,Plus,Wallet,Clock} from 'lucide-react';
import {db} from '../supabaseClient';
import type {FinanceTransaction} from '../types';
import {PAYROLL_PREFIX,payrollSources,payrollDate,payrollEntry} from '../utils/payroll';
import {findRecurringOccurrence} from '../utils/financeRecurrence';
import {CURRENCIES,type Currency} from '../utils/currency';
import './payroll.css';
const money=(n:number,c:string)=>new Intl.NumberFormat('es-ES',{style:'currency',currency:c}).format(n);
export default function Payroll({transactions,onRefresh}:{transactions:FinanceTransaction[];onRefresh:()=>Promise<void>}){
 const [month,setMonth]=useState(payrollDate().slice(0,7)),[adding,setAdding]=useState(false),[name,setName]=useState(''),[base,setBase]=useState(''),[currency,setCurrency]=useState<Currency>('AED'),[busy,setBusy]=useState(''),[error,setError]=useState('');
 const [amounts,setAmounts]=useState<Record<string,string>>({}),[confirmation,setConfirmation]=useState<FinanceTransaction|null>(null);
 const sources=payrollSources(transactions).filter(t=>t.date.slice(0,7)<=month);
 async function add(){
  const amount=Number(base);if(!name.trim()||!Number.isFinite(amount)||amount<=0){setError('Indica el nombre y el importe mensual.');return;}
  if(payrollSources(transactions).some(t=>t.description.toLocaleLowerCase()===('Nómina · '+name.trim()).toLocaleLowerCase())){setError('Este empleado ya tiene una nómina. Modifica su importe en la lista.');return;}
  setBusy('new');setError('');try{await db.insertFinanceTransaction({id:PAYROLL_PREFIX+crypto.randomUUID(),type:'expense',category:'Salarios',description:'Nómina · '+name.trim(),amount,currency,date:month+'-01',isRecurring:true,recurrencePeriod:'monthly',status:'pending',paymentMethod:'transfer',paymentAccount:'wio_uae',commissionAssigned:false});await onRefresh();setAdding(false);setName('');setBase('');}catch(e){setError(e instanceof Error?e.message:'No se pudo guardar.');}finally{setBusy('');}
 }
 async function save(source:FinanceTransaction,paid=false){
  setBusy(source.id);setError('');try{
   const fresh=await db.getFinanceTransactions();const existing=findRecurringOccurrence(source,month+'-01',fresh);
   if(existing?.status==='paid')throw new Error('Esta nómina ya está pagada. No se ha creado otro pago.');
   const amount=Number(amounts[source.id+'|'+month]??existing?.amount??source.amount);
   const entry=payrollEntry(source,month,amount,paid);
   // Reuse the same monthly occurrence as the Payments agenda. The DB primary key
   // prevents duplicate inserts even from two open tabs.
   await db.savePayrollMonth(existing?{...entry,id:existing.id}:entry,existing);
   setConfirmation(null);await onRefresh();
  }catch(e){setError(e instanceof Error?e.message:'No se pudo registrar la nómina.');await onRefresh();}finally{setBusy('');}
 }
 return <section className="payroll-panel"><div className="payroll-heading"><div><span className="payroll-eyebrow">EQUIPO · RETRIBUCIONES</span><h3>Nóminas, mes a mes.</h3><p>Configura el importe habitual y ajusta cada mes cuando lo necesites.</p></div><button onClick={()=>setAdding(!adding)}><Plus size={16}/> Añadir empleado</button></div>
 <div className="payroll-toolbar"><label>Mes de nómina<input aria-label="Mes de nómina" type="month" value={month} onChange={e=>{if(e.target.value){setMonth(e.target.value);setConfirmation(null);}}}/></label><span><Users size={16}/>{sources.length} empleados</span><span><CheckCircle2 size={16}/>{sources.filter(s=>findRecurringOccurrence(s,month+'-01',transactions)?.status==='paid').length} pagados</span></div>
 {error&&<p role="alert" className="payroll-error">{error}</p>}
 {adding&&<form className="payroll-form" onSubmit={e=>{e.preventDefault();void add();}}><label>Empleado<input required aria-label="Nombre del empleado" value={name} onChange={e=>setName(e.target.value)} placeholder="Nombre y apellidos"/></label><label>Importe mensual habitual<input required aria-label="Importe mensual habitual" type="number" step="0.01" min="0.01" value={base} onChange={e=>setBase(e.target.value)}/></label><label>Divisa<select value={currency} onChange={e=>setCurrency(e.target.value as Currency)}>{CURRENCIES.map(c=><option key={c}>{c}</option>)}</select></label><p>Empieza en {month}. Crea una previsión mensual; no registra pagos hasta que los confirmes.</p><button disabled={!!busy} type="submit">Guardar empleado</button><button type="button" onClick={()=>setAdding(false)}>Cancelar</button></form>}
 <div className="payroll-list">{sources.map(source=>{const row=findRecurringOccurrence(source,month+'-01',transactions);const paid=row?.status==='paid';const key=source.id+'|'+month;return <article key={source.id} className="payroll-person"><span className="payroll-avatar"><Wallet size={22}/></span><div className="payroll-person-name"><h4>{source.description.replace(/^Nómina · /,'')}</h4><p>Habitual: {money(source.amount,source.currency||'AED')} / mes</p>{paid&&<small>Registrado el {row.date}</small>}</div><label>Este mes · {source.currency||'AED'}<input aria-label={'Nómina de '+source.description.replace(/^Nómina · /,'')} disabled={paid||!!busy} type="number" min="0.01" step="0.01" value={paid?row.amount:(amounts[key]??row?.amount??source.amount)} onChange={e=>setAmounts(v=>({...v,[key]:e.target.value}))}/></label><span className={'payroll-status '+(paid?'paid':'pending')}>{paid?<CheckCircle2 size={15}/>:<Clock size={15}/>} {paid?'Pagado':'Pendiente'}</span>{!paid&&<div className="payroll-actions"><button disabled={!!busy} onClick={()=>void save(source)}>Guardar mes</button><button disabled={!!busy||month>payrollDate().slice(0,7)} onClick={()=>{setError('');setConfirmation(source);}}>Registrar pago</button></div>}</article>;})}</div>
 {!sources.length&&<div className="payroll-empty"><Users size={32}/><h4>Tu equipo, en un solo lugar</h4><p>Añade el primer empleado y su importe mensual. Las nóminas anteriores no se importan automáticamente.</p></div>}
 {confirmation&&<div className="payroll-confirm" role="dialog" aria-label="Registrar nómina pagada"><h4>Confirmar pago realizado</h4><p>{confirmation.description} · {month} · {money(Number(amounts[confirmation.id+'|'+month]??findRecurringOccurrence(confirmation,month+'-01',transactions)?.amount??confirmation.amount),confirmation.currency||'AED')}</p><p>Se registrará como gasto pagado de Wio en la bitácora con fecha de hoy. Esta acción no envía dinero ni hace una transferencia bancaria.</p><button disabled={!!busy} onClick={()=>void save(confirmation,true)}>Sí, ya está pagada</button><button disabled={!!busy} onClick={()=>setConfirmation(null)}>Cancelar</button></div>}
 </section>;
}
