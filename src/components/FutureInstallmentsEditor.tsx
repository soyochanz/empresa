import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight,CalendarClock,RefreshCw,X} from 'lucide-react';
import {authenticatedFetch} from '../utils/authenticatedFetch';
import {invalidateSharedPipelineCache} from '../supabaseClient';
import {validPrice} from '../utils/futureInstallments';
import './futureInstallments.css';

export interface FutureInstallmentTarget {source:'stripe'|'manual';id:string;clientId?:string;name:string}
export default function FutureInstallmentsEditor({target,onSaved}:{target:FutureInstallmentTarget;onSaved?:()=>void}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [current,setCurrent]=useState<any>(),[amount,setAmount]=useState(''),[from,setFrom]=useState(''),[result,setResult]=useState<any>();
 const requestId=useRef(''),saving=useRef(false),input=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(!open)return;let active=true;setCurrent(undefined);setResult(undefined);setError('');requestId.current=crypto.randomUUID();
  void authenticatedFetch('/api/finance/future-installments/inspect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(target)}).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error);if(active){setCurrent(data);setAmount(String(data.amount));setFrom(data.from);}}).catch(e=>{if(active)setError(e.message||'No se pudo cargar la cuota.');});return()=>{active=false;};
 },[open,target.id]);
 useEffect(()=>{if(current)input.current?.focus();},[current]);
 const money=(value:number)=>new Intl.NumberFormat('es-ES',{style:'currency',currency:current?.currency||'EUR'}).format(value);
 async function save(e:React.FormEvent){e.preventDefault();if(saving.current||!current)return;const value=Number(amount);if(!validPrice(value)){setError('Introduce un importe positivo con un máximo de dos decimales.');return;}
  saving.current=true;setBusy(true);setError('');try{
   const response=await authenticatedFetch('/api/finance/future-installments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...target,amount:value,from,revision:current.revision,requestId:requestId.current})});
   const data=await response.json();if(!response.ok)throw Error(data.error||'No se pudo guardar.');
   invalidateSharedPipelineCache(['finance_transactions','contacts']);window.dispatchEvent(new Event('althera:forecast-changed'));onSaved?.();setResult(data);
  }catch(e){setError(e instanceof Error?e.message:'No se pudo guardar.');}finally{setBusy(false);saving.current=false;}
 }
 return <><button type="button" className="future-quota-trigger" onClick={()=>setOpen(true)}><CalendarClock size={15}/> Cambiar futuras cuotas</button>{open&&createPortal(<div className="future-quota-backdrop"><section className="future-quota-panel" role="dialog" aria-modal="true" aria-label="Cambiar futuras cuotas">
 <header><span className="future-quota-icon"><CalendarClock/></span><div><small>CUOTAS DEL SERVICIO</small><h3>{target.name}</h3></div><button type="button" disabled={busy} aria-label="Cerrar editor de cuotas" onClick={()=>setOpen(false)}><X/></button></header>
 {result?<div role="status"><h4>Cuota actualizada</h4><p>Nuevo importe: <strong>{money(result.amount)}</strong> por periodo.</p>{result.nextAmount!=null&&<p>Próximo pago confirmado por Stripe: <strong>{money(result.nextAmount)}</strong>.</p>}<button type="button" className="future-quota-primary" onClick={()=>setOpen(false)}>Listo</button></div>:<form onSubmit={save}>
 {!current&&!error&&<p><RefreshCw size={16}/> Consultando la cuota actual…</p>}
 {current&&<><p className="future-quota-description">{target.source==='stripe'?'Se actualizará la suscripción de Stripe desde su próxima renovación. Se conservan las fechas, los descuentos y el método de pago.':'El nuevo importe se aplicará a las cuotas desde la fecha indicada. Los pagos ya registrados y las facturas emitidas conservan sus importes.'}</p>
 <div className="future-quota-amounts"><div><small>Cuota actual</small><strong>{money(current.amount)}</strong></div><ArrowRight/><label>Nuevo importe · {current.currency}<input ref={input} aria-label="Nuevo importe de futuras cuotas" type="number" min="0.01" max="1000000" step="0.01" required disabled={busy} value={amount} onChange={e=>setAmount(e.target.value)}/></label></div>
 <label className="future-quota-date">{target.source==='stripe'?'Próxima renovación':'Aplicar desde'}<input aria-label="Aplicar nueva cuota desde" type="date" min={current.from} required readOnly={target.source==='stripe'} disabled={busy} value={from} onChange={e=>setFrom(e.target.value)}/></label>
 {target.source==='stripe'&&current.nextAmount!==current.amount&&<p className="future-quota-note">La próxima factura tiene descuentos o ajustes. Se conservarán y Stripe recalculará su total con la nueva cuota.</p>}
 <p className="future-quota-note">No se realiza ningún cobro ahora ni se modifican pagos anteriores.</p></>}
 {error&&<p role="alert" className="future-quota-error">{error}</p>}<footer><button type="button" disabled={busy} onClick={()=>setOpen(false)}>Cancelar</button><button type="submit" className="future-quota-primary" disabled={busy||!current||!validPrice(Number(amount))}>{busy?'Guardando…':'Guardar futuras cuotas'}</button></footer>
 </form>}</section></div>,document.body)}</>;
}
