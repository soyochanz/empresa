import {CreditCard as MethodIcon} from 'lucide-react';
import {db,invalidateSharedPipelineCache} from '../supabaseClient';
import {methodTarget} from '../utils/methodTarget';
import type {ScheduledPayment} from '../utils/paymentSchedule';
import React,{useState} from 'react';
import {authenticatedFetch} from '../utils/authenticatedFetch';
import type { FinanceTransaction } from '../types';

export const initialChoice={checkoutOption:'once',monthly:''};
type Choice=typeof initialChoice;
const field='rounded-lg border border-slate-400/30 bg-transparent px-3 py-2 text-xs max-w-full';
export function CheckoutChoice({value,set,currency,singleCycle}:{singleCycle?:boolean,value:Choice,set:(v:Choice)=>void,currency:string}){
 return <div className="grid gap-2 text-xs">
 <label className="grid gap-1">Modalidad de Stripe
 <select className={field} value={value.checkoutOption} onChange={e=>set({...value,checkoutOption:e.target.value})}>
 <option value="once">Pago único</option>
 <option value="save">Pago único y guardar tarjeta</option>
 {singleCycle && <option value="recurring">Stripe recurrente · suscripción</option>}
 {!singleCycle && <option value="monthly">Pago inicial y suscripción mensual</option>}
 </select></label>
 {value.checkoutOption==='recurring' && <p>El cliente paga esta cuota al aceptar el enlace. Stripe renovará el mismo importe con la frecuencia del servicio desde ese día. La previsión manual termina al confirmar el pago.</p>}
 {value.checkoutOption==='save' && <p>Para pagar con este enlace, el cliente debe marcar la casilla que autoriza guardar su tarjeta en Stripe. Los cargos futuros requieren un acuerdo aparte.</p>}
 {value.checkoutOption==='monthly' && <label className="grid gap-1">Cuota mensual en {currency} · comienza en 30 días y se renueva hasta cancelar
 <input required className={field} type="number" min="0.01" max="1000000" step="0.01" value={value.monthly} onChange={e=>set({...value,monthly:e.target.value})}/></label>}
 </div>
}

type Props={key?:string,check?:()=>Promise<void>,expanded?:boolean,clientId:string,tx?:FinanceTransaction,sub?:string,prepare?:()=>Promise<void>,refresh?:()=>Promise<void>};
export function ClientMethod({check,expanded,clientId,tx,sub,prepare,refresh}:Props){
 const [choice,set]=useState(initialChoice);
 const [method,change]=useState<string>(tx?.paymentMethod||'stripe');
 const [busy,wait]=useState(false);
 const [result,show]=useState({url:'',text:''});
 const currency=tx?.currency||'EUR';
 const [verification,setVerification]=useState('');
 async function verify(){
  if(!check || busy)return;
  setVerification('Comprobando cuota…');
  try{await check();setVerification('Cuota verificada. Elige pago único o suscripción.');}
  catch(e:any){setVerification(e.message);}
 }
 async function submit(){
  if(busy)return;
  wait(true);show({url:'',text:''});
  let url='';
  try{
   if(!sub && method==='stripe' && choice.checkoutOption==='monthly' && !(Number(choice.monthly)>0))throw Error('Indica la mensualidad.');
   await prepare?.();
   const response=await authenticatedFetch('/api/stripe/'+(sub?'subscription-card':'pending-method'),{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({clientId,subscriptionId:sub,txId:tx?.id,expectedSession:tx?.stripeCheckoutSessionId||'',amount:Number(tx?.amount),currency,method,option:choice.checkoutOption,monthly:choice.monthly})
   });
   const data=await response.json();
   if(!response.ok)throw Error(data.error||'No se pudo completar el cambio.');
   url=data.url||'';
   show({url,text:sub?'Enlace privado para cambiar tarjeta. Comparte solo con el titular.':url?'Enlace de pago listo':'Método actualizado · sigue pendiente'});
   invalidateSharedPipelineCache(['finance_transactions','finance_invoices']);
   if(!url&&method!=='stripe')window.dispatchEvent(new Event('althera:forecast-changed'));
   await refresh?.();
  } catch(e:any){show({url,text:e.message});}
  finally{wait(false);}
 }
 return <details onToggle={e=>{if(e.currentTarget.open)void verify()}} open={expanded} className="rounded-xl border border-indigo-400/25 p-3 text-xs">
 <summary className="flex flex-wrap items-center gap-2 cursor-pointer font-semibold list-none">{sub?'Cambiar tarjeta de la suscripción · '+sub.slice(-6):<><span className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2" style={{color:"white"}}><MethodIcon size={16}/>Cambiar método</span> {tx?.description} · {tx?.date} · {Number(tx?.amount).toLocaleString('es-ES',{style:'currency',currency})}</>}</summary>
 <div className="mt-3 grid gap-3">
 {verification && <p role="status">{verification}</p>}
 {sub?<p>El enlace no cobra ni cambia la cuota. Stripe puede reintentar facturas pendientes.</p>:<>
 <label className="grid gap-1">Método de este cobro
 <select className={field} value={method} onChange={e=>{change(e.target.value);show({text:'',url:''})}}>
 <option value="stripe">Stripe</option><option value="transfer">Transferencia</option><option value="cash">Efectivo</option><option value="card">Tarjeta externa</option>
 </select></label>
 {method==='stripe' && <CheckoutChoice singleCycle={!!tx?.recurrenceSourceId} value={choice} set={v=>{set(v);show({text:'',url:''})}} currency={currency}/>}
 {tx?.stripeCheckoutSessionId && <p>Si cambias a un método manual, se cerrará el enlace pendiente de Stripe. El cobro seguirá pendiente.</p>}
 </>}
 <button disabled={busy} type="button" onClick={submit} className="receipt-primary rounded-lg bg-indigo-600 px-3 py-2 font-semibold text-white">{busy?'Comprobando…':sub?'Generar enlace de cambio de tarjeta':method==='stripe'?(choice.checkoutOption==='recurring'?'Generar enlace de suscripción':'Generar enlace Stripe'):method==='transfer'?'Guardar transferencia · dejar pendiente':'Guardar sin marcar como pagado'}</button>
 <span role="status">{result.text}</span>
 {result.url && <div className="flex gap-2"><input aria-label="Enlace generado" className={field+' min-w-0 flex-1'} readOnly value={result.url} onFocus={e=>e.target.select()}/><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(result.url);show({...result,text:'Copiado'})}catch{show({...result,text:'Selecciona el enlace para copiarlo'})}}}>Copiar</button></div>}
 </div></details>
}

export function ScheduleMethod({payment,rows,refresh,expanded}:{key?:string,payment:ScheduledPayment,rows:FinanceTransaction[],refresh:()=>Promise<void>,expanded?:boolean}){
 const target=methodTarget(payment,rows);
 if(!target)return <p role="status">Actualiza los cobros para comprobar el estado de esta cuota.</p>;
 const {tx,create}=target;
 const check=async()=>{
  const response=await authenticatedFetch('/api/stripe/check-manual-cycle',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({sourceId:tx.recurrenceSourceId,clientId:tx.clientId})});
  if(!response.ok)throw Error((await response.json()).error||'No se pudo verificar el plan anterior.');
 };
 const prepare=async()=>{
  invalidateSharedPipelineCache(['finance_transactions']);
  const fresh=methodTarget(payment,await db.getFinanceTransactions());
  if(!fresh || fresh.tx.id!==tx.id || fresh.create!==create || fresh.tx.stripeCheckoutSessionId!==tx.stripeCheckoutSessionId)
    throw Error('Esta cuota ha cambiado. Actualiza los cobros.');
  if(!create)return;
  await check();
  await db.insertFinanceTransaction(fresh.tx,fresh.tx.ownerUserId);
 };
 return <ClientMethod check={create?check:undefined} expanded={expanded} clientId={payment.clientId!} tx={tx} prepare={prepare} refresh={refresh}/>;
}
