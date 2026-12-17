import './wioReceipt.css';
import {Clock3,CheckCircle2,Landmark} from 'lucide-react';
import React from 'react';
import {useExchangeRates} from '../utils/useExchangeRates';
import {convertCurrency} from '../utils/currency';
import {settleWio,dubaiToday,feeAED,type ReceiptDraft} from '../utils/wioReceipt';

export default function WioReceiptFields({amount,currency='EUR',draft,set}:{amount:number;currency?:string;draft:ReceiptDraft;set:(d:ReceiptDraft)=>void}){
 const {rates}=useExchangeRates();
 const estimate=convertCurrency(amount,currency,'AED',rates);
 const field='mt-1 block w-full min-w-0 rounded-lg border border-slate-400/30 bg-transparent px-3 py-2 text-sm';
 let summary='';
 try{
  const r=settleWio(draft,amount,currency);
  if(r.state==='received')summary=(r.estimated?'Comisiones estimadas · ':'Comisiones · ')+feeAED(r).toLocaleString('es-ES',{minimumFractionDigits:2})+' AED';
 }catch(e){if(draft.net)summary=(e as Error).message;}
 return <div className="wio-choice grid gap-3">
  <strong>Estado del abono en Wio</strong>
  <div role="group" aria-label="Estado del abono" className="wio-options">
   <button type="button" aria-pressed={!draft.transit} onClick={()=>set({...draft,transit:false})}><CheckCircle2 size={17}/>Recibido en Wio</button>
   <button type="button" aria-pressed={!!draft.transit} onClick={()=>set({...draft,transit:true})}><Clock3 size={17}/>En tránsito</button>
  </div>
  {draft.transit?<p>El cliente queda al día. Cuando el dinero llegue a Wio, pulsa «Registrar abono» en Cobros.</p>:<>
   <div className="grid gap-2 sm:grid-cols-2">
    <label>Bruto en AED<input className={field} inputMode="decimal" readOnly={currency==='AED'} value={currency==='AED'?amount||'':draft.gross||''} placeholder="Antes de comisiones" onChange={e=>set({...draft,gross:e.target.value,estimated:false})}/></label>
    <label>Recibido en Wio (AED)<input className={field} inputMode="decimal" placeholder="Neto del extracto" value={draft.net||''} onChange={e=>set({...draft,net:e.target.value})}/></label>
   </div>
   {currency!=='AED'&&estimate!=null&&estimate>0&&<button type="button" className="text-left font-semibold underline" onClick={()=>set({...draft,gross:String(estimate),estimated:true})}>Usar bruto estimado · {estimate} AED ({rates?.date.slice(0,10)})</button>}
   <p>Usa el bruto del cambio real. Si usas la estimación, la comisión puede incluir diferencias de cambio.</p>
   <label>Fecha de abono<input type="date" max={dubaiToday()} className={field} value={draft.date??dubaiToday()} onChange={e=>set({...draft,date:e.target.value})}/></label>
   <strong aria-live="polite">{summary||'La diferencia se registrará como comisiones.'}</strong>
  </>}
 </div>;
}

import {createPortal} from 'react-dom';
import {receiptDraft,receiptFor,type WioReceipt} from '../utils/wioReceipt';
import type {FinanceTransaction} from '../types';

export function WioButton({tx,save,label='Conciliar Wio',showIcon=false}:{showIcon?:boolean;tx:FinanceTransaction;save:(r:WioReceipt)=>Promise<void>;label?:string}){
 const [open,toggle]=React.useState(false),[draft,set]=React.useState<ReceiptDraft>({}),[busy,wait]=React.useState(false),[error,warn]=React.useState('');
 async function confirm(){
  if(busy)return;
  wait(true);
  try{await save(settleWio(draft,tx.amount,tx.currency||'EUR'));toggle(false);}
  catch(e){warn(e instanceof Error?e.message:'No se pudo guardar el abono.');}
  finally{wait(false);}
 }
 return <><button type="button" className="rounded-lg border border-violet-400/40 px-2 py-1 text-xs font-semibold" onClick={()=>{warn('');set({...receiptDraft(receiptFor(tx)),transit:false});toggle(true)}}>{showIcon&&<Landmark aria-hidden="true" size={15}/>}{label}</button>
 {open&&createPortal(<div className="fixed inset-0 z-[99999] grid place-items-center bg-black/60 p-4" onClick={e=>e.stopPropagation()}>
  <section role="dialog" aria-modal="true" aria-label="Conciliar Wio" className="receipt-dialog">
   <h3 className="font-semibold">{tx.description}</h3><p>{tx.amount.toLocaleString('es-ES',{style:'currency',currency:tx.currency||'EUR'})}</p>
   <WioReceiptFields draft={draft} set={set} amount={tx.amount} currency={tx.currency}/>
   {error&&<p role="alert" className="my-2 text-sm text-rose-500">{error}</p>}
   <div className="flex justify-end gap-4 text-sm"><button type="button" disabled={busy} onClick={()=>toggle(false)}>Cancelar</button><button type="button" className="receipt-primary" disabled={busy} onClick={confirm}>Guardar</button></div>
  </section>
 </div>,document.body)}
 </>;
}
