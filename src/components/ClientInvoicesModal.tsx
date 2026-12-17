import InvoiceDetailsEditor from './InvoiceDetailsEditor';
import {CURRENCIES} from '../utils/currency';
import {invoiceStripeMethods} from '../utils/invoiceStripeMethods';
import { generateReceiptInvoice } from '../utils/receiptInvoice';
import { db } from '../supabaseClient';
import React,{useEffect,useRef,useState} from 'react';
import {X,Printer,Download,Receipt,Check,Save} from 'lucide-react';
import type {ClientContact,Invoice,FinanceTransaction} from '../types';
import {buildInvoiceHtml,printInvoiceHtml,downloadInvoicePdf} from '../utils/invoiceHtml';
import './clientInvoices.css';
export default function ClientInvoicesModal({contact,invoices,transactions,onClose,onSave}:{key?:string;contact:ClientContact;invoices:Invoice[];transactions:FinanceTransaction[];onClose:()=>void;onSave?:(contact:ClientContact)=>void|Promise<void>}){
 const [editingInvoice,setEditingInvoice]=useState<Invoice|null>(null);
 const [freshInvoices,setFreshInvoices]=useState<Invoice[]|null>(null);
 const visibleInvoices=freshInvoices||invoices;
 const month=new Date().toLocaleDateString('sv-SE').slice(0,7);
 const missing=transactions.filter(tx=>tx.clientId===contact.id&&tx.type==='income'&&tx.status==='paid'&&!tx.isRecurring&&!tx.excludedFromLedger&&['cash','transfer','card'].includes(tx.paymentMethod||'')&&(tx.paidAt||tx.date).startsWith(month)&&!visibleInvoices.some(inv=>inv.id===tx.invoiceId||inv.items.some(item=>item.pendingTxId===tx.id||item.id===tx.id)));
 async function recover(){setBusy('recover');setError('');try{for(const tx of missing)await generateReceiptInvoice(tx.id);const all=await db.getFinanceInvoices();setFreshInvoices(all.filter(inv=>inv.clientId===contact.id||invoices.some(old=>old.id===inv.id)));}catch(e){setError(e instanceof Error?e.message:'No se pudo generar la factura.');}finally{setBusy('');}}
 const [tab,setTab]=useState<'invoices'|'details'>('invoices');
 const [draft,setDraft]=useState({fiscalName:contact.fiscalName||contact.company||contact.name,taxId:contact.taxId||'',fiscalAddress:contact.fiscalAddress||contact.location||'',currency:contact.currency||'EUR',language:contact.language||'es'});
 const [busy,setBusy]=useState(''),[error,setError]=useState(''),[saved,setSaved]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{let active=true;void db.getFinanceInvoices().then(all=>{if(active)setFreshInvoices(all.filter(inv=>inv.clientId===contact.id||invoices.some(old=>old.id===inv.id)));}).catch(()=>{});return()=>{active=false;};},[contact.id]);
 useEffect(()=>{dialog.current?.showModal();return()=>dialog.current?.close();},[]);
 async function download(inv:Invoice, print=false){
  setBusy(inv.id);setError('');
  try {
   const html=buildInvoiceHtml(inv,{transactions,paymentDetails:await invoiceStripeMethods(inv,transactions)});
   if(print) await printInvoiceHtml(html);
   else await downloadInvoicePdf(html,`Factura_${inv.id}.pdf`);
  } catch(error){setError(error instanceof Error?error.message:'No se pudo preparar la factura.');}
  finally{setBusy('');}
 }
 return <dialog ref={dialog} className="client-invoices-dialog" onCancel={e=>{e.preventDefault();if(!busy)onClose();}} aria-labelledby="client-invoices-title">
 <header><div><span className="invoice-eyebrow">FACTURACIÓN</span><h2 id="client-invoices-title">{contact.company||contact.name}</h2></div><button type="button" disabled={!!busy} onClick={onClose} aria-label="Cerrar facturas"><X size={20}/></button></header>
 <nav aria-label="Facturación del cliente"><button aria-pressed={tab==='invoices'} onClick={()=>setTab('invoices')}><Receipt size={16}/>Facturas <span>{visibleInvoices.length}</span></button><button aria-pressed={tab==='details'} onClick={()=>setTab('details')}>Datos para próximas facturas</button></nav>
 <div className="client-invoices-body">{error&&<p role="alert" className="invoice-error">{error}</p>}{editingInvoice?<InvoiceDetailsEditor invoice={editingInvoice} onClose={()=>setEditingInvoice(null)} onSaved={updated=>{setFreshInvoices(visibleInvoices.map(inv=>inv.id===updated.id?updated:inv));setEditingInvoice(null);}}/>:tab==='invoices'?<>{missing.length>0&&<div className="invoice-recovery"><p>{missing.length} cobros confirmados de este mes sin factura</p><button disabled={!!busy} onClick={()=>void recover()}><Receipt size={16}/>{busy==='recover'?'Generando…':'Generar facturas pendientes'}</button></div>}{visibleInvoices.length===0?<div className="invoice-empty"><Receipt size={32}/><h3>Aún no hay facturas</h3><p>Las facturas emitidas en Althera aparecerán aquí.</p></div>:[...visibleInvoices].sort((a,b)=>b.date.localeCompare(a.date)).map(inv=><article key={inv.id}><div><strong>{inv.id}</strong><small>{inv.date} · {inv.status==='paid'?'Cobrada':inv.status==='draft'?'Borrador':'Pendiente'}</small></div><b>{new Intl.NumberFormat('es-ES',{style:'currency',currency:inv.currency||'EUR'}).format(inv.total)}</b><button disabled={!!busy} onClick={()=>setEditingInvoice(inv)}>Editar</button><button disabled={!!busy} onClick={()=>void download(inv,true)}><Printer size={16}/>Imprimir</button><button disabled={!!busy} onClick={()=>void download(inv)} aria-label={`Descargar factura ${inv.id}`}><Download size={16}/>{busy===inv.id?'Preparando…':'PDF'}</button></article>)}</>:<form onSubmit={async e=>{e.preventDefault();if(busy||!onSave)return;setBusy('save');setError('');setSaved(false);try{await onSave({...contact,fiscalName:draft.fiscalName.trim(),taxId:draft.taxId.trim(),fiscalAddress:draft.fiscalAddress.trim(),currency:draft.currency as ClientContact['currency'],language:draft.language as ClientContact['language']});setSaved(true);}catch{setError('No se guardaron los datos. Inténtalo de nuevo.');}finally{setBusy('');}}}><p>Se usarán en las próximas facturas de Althera. Las facturas ya emitidas se conservan.</p>{([{key:'fiscalName',label:'Nombre fiscal / Razón social'},{key:'taxId',label:'NIF / CIF / Identificación fiscal'},{key:'fiscalAddress',label:'Dirección fiscal'}] as const).map(f=><label key={f.key}>{f.label}<input required={f.key==='fiscalName'} maxLength={300} value={draft[f.key]} onChange={e=>{setDraft({...draft,[f.key]:e.target.value});setSaved(false);}}/></label>)}<label>Divisa del cliente<select value={draft.currency} onChange={e=>setDraft({...draft,currency:e.target.value})}>{CURRENCIES.map(c=><option key={c}>{c}</option>)}</select></label><label>Idioma<select value={draft.language} onChange={e=>setDraft({...draft,language:e.target.value})}><option value="es">Español</option><option value="en">English</option></select></label><button className="invoice-save" disabled={!!busy||!onSave}><Save size={16}/>{busy==='save'?'Guardando…':'Guardar datos'}</button>{saved&&<p role="status"><Check size={16}/>Datos guardados para futuras facturas.</p>}</form>}</div>
 </dialog>;
}
