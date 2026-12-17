import React,{useState} from 'react';
import {authenticatedFetch} from '../utils/authenticatedFetch';
import type { FinanceTransaction } from '../types';

export const initialChoice={checkoutOption:'once',monthly:''};
type Choice=typeof initialChoice;
const field='rounded-lg border border-slate-400/30 bg-transparent px-3 py-2 text-xs max-w-full';
export function CheckoutChoice({value,set,currency}:{value:Choice,set:(v:Choice)=>void,currency:string}){
 return <div className="grid gap-2 text-xs">
 <label className="grid gap-1">Modalidad de Stripe
 <select className={field} value={value.checkoutOption} onChange={e=>set({...value,checkoutOption:e.target.value})}>
 <option value="once">Pago único</option>
 <option value="save">Pago único y guardar tarjeta</option>
 <option value="monthly">Pago inicial y suscripción mensual</option>
 </select></label>
 {value.checkoutOption==='save' && <p>Para pagar con este enlace, el cliente debe marcar la casilla que autoriza guardar su tarjeta en Stripe. Los cargos futuros requieren un acuerdo aparte.</p>}
 {value.checkoutOption==='monthly' && <label className="grid gap-1">Cuota mensual en {currency} · comienza en 30 días y se renueva hasta cancelar
 <input required className={field} type="number" min="0.01" max="1000000" step="0.01" value={value.monthly} onChange={e=>set({...value,monthly:e.target.value})}/></label>}
 </div>
}

type Props={key?:string,clientId:string,tx?:FinanceTransaction,sub?:string,prepare?:()=>Promise<void>,refresh?:()=>Promise<void>};
export function ClientMethod({clientId,tx,sub,prepare,refresh}:Props){
 const [choice,set]=useState(initialChoice);
 const [method,change]=useState('stripe');
 const [busy,wait]=useState(false);
 const [result,show]=useState({url:'',text:''});
 const currency=tx?.currency||'EUR';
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
   await refresh?.();
  } catch(e:any){show({url,text:e.message});}
  finally{wait(false);}
 }
 return <details className="rounded-xl border border-indigo-400/25 p-3 text-xs">
 <summary className="cursor-pointer font-semibold">{sub?'Cambiar tarjeta de la suscripción · '+sub.slice(-6):tx?.description+' · '+tx?.amount+' '+currency+' · Cambiar método'}</summary>
 <div className="mt-3 grid gap-3">
 {sub?<p>El enlace no cobra ni cambia la cuota. Stripe puede reintentar facturas pendientes.</p>:<>
 <label className="grid gap-1">Método de este cobro
 <select className={field} value={method} onChange={e=>{change(e.target.value);show({text:'',url:''})}}>
 <option value="stripe">Stripe</option><option value="transfer">Transferencia</option><option value="cash">Efectivo</option><option value="card">Tarjeta externa</option>
 </select></label>
 {method==='stripe' && <CheckoutChoice value={choice} set={v=>{set(v);show({text:'',url:''})}} currency={currency}/>}
 {tx?.stripeCheckoutSessionId && <p>Si cambias la modalidad se cerrará la sesión anterior de Stripe.</p>}
 </>}
 <button disabled={busy} type="button" onClick={submit} className="rounded-lg bg-indigo-600 px-3 py-2 font-semibold text-white">{busy?'Comprobando…':sub?'Generar enlace de cambio de tarjeta':method==='stripe'?'Generar enlace Stripe':'Guardar sin marcar como pagado'}</button>
 <span role="status">{result.text}</span>
 {result.url && <div className="flex gap-2"><input aria-label="Enlace generado" className={field+' min-w-0 flex-1'} readOnly value={result.url} onFocus={e=>e.target.select()}/><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(result.url);show({...result,text:'Copiado'})}catch{show({...result,text:'Selecciona el enlace para copiarlo'})}}}>Copiar</button></div>}
 </div></details>
}
