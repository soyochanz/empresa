import {updateInvoiceDetails} from '../utils/invoiceDetails';
import React,{useState} from 'react';
import type {Invoice} from '../types';
import {CURRENCIES} from '../utils/currency';
import {db} from '../supabaseClient';
export default function InvoiceDetailsEditor({invoice,onSaved,onClose}:{invoice:Invoice;onSaved:(invoice:Invoice)=>void;onClose:()=>void}){
 const [draft,setDraft]=useState({...invoice}),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const fields=[['clientName','Nombre fiscal / Razón social'],['clientTaxId','Identificación fiscal'],['clientAddress','Dirección fiscal'],['clientEmail','Email']] as const;
 return <form className="invoice-details-editor" onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{const current=(await db.getFinanceInvoices()).find(item=>item.id===invoice.id);if(!current)throw Error('Factura no encontrada');const updated=updateInvoiceDetails(current,draft);await db.updateFinanceInvoice(updated);onSaved(updated);}catch{setError('No se pudo guardar la factura. Inténtalo de nuevo.');}finally{setBusy(false);}}}>
 <h3>Editar factura {invoice.id}</h3><p>Estos datos pertenecen solo a esta factura. El cliente asociado y sus datos para futuras facturas se conservan.</p>
 <fieldset disabled={busy}>{fields.map(([key,label])=><label key={key}>{label}<input required={key==='clientName'} type={key==='clientEmail'?'email':'text'} maxLength={500} value={draft[key]||''} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>)}
 <label>Divisa de esta factura<select value={draft.currency||'EUR'} onChange={e=>setDraft({...draft,currency:e.target.value as Invoice['currency']})}>{CURRENCIES.map(c=><option key={c}>{c}</option>)}</select></label>
 {draft.currency!==invoice.currency&&<p role="status">La divisa cambia solo en este documento; los importes numéricos se mantienen. No convierte ni modifica pagos ya realizados en Stripe.</p>}
 <label>Idioma<select value={draft.language||'es'} onChange={e=>setDraft({...draft,language:e.target.value as Invoice['language']})}><option value="es">Español</option><option value="en">English</option></select></label>
 <label>Notas<textarea value={draft.notes||''} onChange={e=>setDraft({...draft,notes:e.target.value})}/></label>
 <button type="submit">{busy?'Guardando…':'Guardar esta factura'}</button><button type="button" onClick={onClose}>Cancelar</button></fieldset>{error&&<p role="alert">{error}</p>}</form>;
}
