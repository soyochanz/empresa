import {Landmark,X} from 'lucide-react';
import {authenticatedFetch} from '../utils/authenticatedFetch';
import WioReceiptFields from './WioReceiptFields';
import {settleWio,type ReceiptDraft} from '../utils/wioReceipt';
import { generateReceiptInvoice } from '../utils/receiptInvoice';
import React, { useRef, useState } from 'react';
import type { FinanceTransaction } from '../types';
import { isStripeManagedTransaction } from '../utils/pendingFinance';
import { db, invalidateSharedPipelineCache } from '../supabaseClient';
import { buildManualRecurringTransaction, findRecurringOccurrence, toFinanceDateKey } from '../utils/financeRecurrence';
import { buildPaymentSchedule, paymentMoney, type ScheduledPayment } from '../utils/paymentSchedule';

export default function MarkScheduledPaymentPaid({ payment, onSaved, onClose }: {
 payment: ScheduledPayment;
 onSaved: () => void;
 onClose: () => void;
}) {
 const [paidDate, setPaidDate] = useState(toFinanceDateKey(new Date()));
 const [method, setMethod] = useState<'transfer' | 'cash' | 'card'>(payment.paymentMethod === 'cash' ? 'cash' : payment.paymentMethod === 'card' ? 'card' : 'transfer');
 const [account, setAccount] = useState<NonNullable<FinanceTransaction['paymentAccount']>>('wio_uae');
 const [busy, setBusy] = useState(false);
 const [error, setError] = useState('');
 const [draft,setDraft]=useState<ReceiptDraft>({});
 const wio=method!=='cash'&&payment.direction!=='expense';
 const saving = useRef(false);

 async function save() {
  if (saving.current) return;
  saving.current = true;
  setBusy(true);
  setError('');
  try {
   const paidAt = new Date(paidDate + 'T12:00:00');
   if (!paidDate || !Number.isFinite(paidAt.getTime()) || paidDate > toFinanceDateKey(new Date())) {
    throw new Error('Selecciona la fecha en que recibiste el cobro.');
   }
   invalidateSharedPipelineCache(['finance_transactions']);
   const transactions = await db.getFinanceTransactions();
   const source = transactions.find(tx => tx.id === payment.transactionId);
   if (!source || source.paymentMethod === 'stripe') {
    throw new Error('Actualiza la agenda para revisar este cobro.');
   }
   // Legacy CRM manual templates used a local plan ID unrelated to Stripe.
   let manualSource = source.isRecurring && /^(recurring_service_|recurring_tx_)/.test(source.id)
    && !source.stripeCheckoutSessionId && !source.stripeCheckoutUrl && !source.stripeInvoiceId
    && !source.stripePlanId?.startsWith('sub_')
    ? { ...source, stripePlanId: undefined } : source;
   // Some transfer templates still reference a closed checkout. Check its status before recording a receipt.
   if(source.type==='income'&&source.isRecurring&&source.clientId&&source.paymentMethod==='transfer'
     &&source.stripeCheckoutSessionId&&!source.stripeInvoiceId&&!source.stripePlanId?.startsWith('sub_')){
    const check=await authenticatedFetch('/api/stripe/check-manual-cycle',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({sourceId:source.id,clientId:source.clientId})});
    if(!check.ok)throw Error((await check.json()).error||'No se pudo verificar la sesión anterior.');
    manualSource={...source,stripePlanId:undefined,stripeCheckoutSessionId:undefined,stripeCheckoutUrl:undefined};
   }
   if (isStripeManagedTransaction(manualSource)) throw new Error('Este cobro está vinculado a Stripe y debe confirmarse desde Stripe.');
   const paymentDetails = { paymentMethod: method, paymentAccount: method === 'cash' ? undefined : account };
   const wioReceipt=wio?settleWio(draft,payment.amount,payment.currency):undefined;
   let receiptId = source.id;
   if (source.isRecurring) {
    const contacts = await db.getContacts();
    const scheduled = buildPaymentSchedule(transactions, [], contacts, new Date(), source.type).find(row => row.transactionId === source.id && row.date === payment.date);
    if (!scheduled) throw new Error('Esta cuota ya está cobrada o su planificación ha cambiado.');
    const existing = findRecurringOccurrence(source, payment.date, transactions);
    const receipt = buildManualRecurringTransaction({ ...manualSource, ...paymentDetails }, new Date(payment.date + 'T12:00:00'), paidAt);
    if(payment.amount!==receipt.amount||(receipt.currency||'EUR')!==payment.currency)throw Error('La cuota ha cambiado. Actualiza la agenda.');
    await db.registerManualFinanceRecurrence({...receipt,wioReceipt}, existing);
    receiptId = existing?.id || receipt.id;
   } else {
    if(source.amount!==payment.amount||(source.currency||'EUR')!==payment.currency)throw Error('Actualiza el importe antes de registrar.');
    await db.registerPendingFinanceTransaction({ ...source, wioReceipt, ...paymentDetails, status: 'paid', paidAt: paidAt.toISOString() }, source);
   }
   if (source.type === 'income' && source.clientId) {
    try { await generateReceiptInvoice(receiptId); } catch { window.alert('Cobro registrado. La factura está pendiente de generar; puedes reintentarlo desde Facturas en el CRM.'); }
   }
   onSaved();
   onClose();
  } catch (cause) {
   setError(cause instanceof Error ? cause.message : 'No se pudo registrar el cobro.');
  } finally {
   saving.current = false;
   setBusy(false);
  }
 }

 const modal=useRef<HTMLDialogElement>(null);
 React.useEffect(()=>{modal.current?.showModal()},[]);
 return <dialog ref={modal} className="receipt-dialog" aria-label="Registrar movimiento" onCancel={e=>{e.preventDefault();if(!busy)onClose()}}>
  <div className="receipt-head"><span className="receipt-icon"><Landmark size={21}/></span><div><small>{payment.recurring?'Cuota recurrente':'Movimiento manual'}</small><h3>Registrar {payment.direction==='expense'?'pago':'cobro'}</h3></div><button type="button" aria-label="Cerrar" disabled={busy} onClick={onClose}><X size={18}/></button></div>
  <div className="receipt-summary"><div><strong>{payment.customer}</strong><p>{payment.description}</p></div><b>{paymentMoney(payment)}</b></div>
  <div className="pay-filters">
   <label>Método de pago <select aria-label="Método de pago" value={method} disabled={busy} onChange={event => setMethod(event.target.value as typeof method)}>
    <option value="transfer">Transferencia bancaria</option><option value="cash">Efectivo</option><option value="card">Tarjeta</option>
   </select></label>
   {method !== 'cash' && <label>{payment.direction==='expense'?'Cuenta de origen':'Cuenta receptora'} <select aria-label="Cuenta receptora" value={account} disabled={busy} onChange={event => setAccount(event.target.value as typeof account)}>
    <option value="wio_uae">Wio Emiratos</option>
   </select></label>}
  </div>
  <label>Fecha de {payment.direction==='expense'?'pago':'cobro'} <input type="date" value={paidDate} max={toFinanceDateKey(new Date())} onChange={event => setPaidDate(event.target.value)} /></label>
  {wio&&<WioReceiptFields amount={payment.amount} currency={payment.currency} draft={draft} set={setDraft}/>}
  {error && <p role="alert" className="pay-warning">{error}</p>}
  <div className="receipt-footer"><button className="receipt-primary" disabled={busy} onClick={() => void save()}>{busy ? 'Registrando…' : payment.direction==='expense'?'Confirmar pago realizado':wio&&draft.transit?'Confirmar en tránsito':'Confirmar cobro recibido'}</button></div>
 </dialog>;
}
