import type {Express,RequestHandler} from 'express';
import type {SupabaseClient} from '@supabase/supabase-js';
import type Stripe from 'stripe';
import {createHash} from 'node:crypto';
import {readRecurrencePrices,writeRecurrencePrices,recurrenceAmount,validDate,validPrice} from '../src/utils/futureInstallments';
import {getNextFinanceRecurrenceDate} from '../src/utils/financeRecurrence';

const fail=(message:string,status=400)=>Object.assign(Error(message),{status});
const tag=(raw:string,key:string)=>raw.match(new RegExp(`\\[${key}:([^\\]]+)\\]`))?.[1];
const revision=(raw:string)=>createHash('sha256').update(raw).digest('hex');
export function editableSubscription(sub:Stripe.Subscription) {
 if(!['active','trialing'].includes(sub.status))throw fail('Solo se pueden editar suscripciones activas o en prueba.');
 if(sub.schedule || sub.pending_update)throw fail('Esta suscripción tiene cambios programados. Revísala en Stripe antes de editarla.');
 const item=sub.items.data[0];
 if(sub.items.data.length!==1 || !item.price.recurring || item.price.recurring.usage_type==='metered' || item.price.billing_scheme!=='per_unit' || item.price.transform_quantity || item.price.unit_amount==null || item.quantity!==1)throw fail('Este plan tiene una tarifa compuesta. Edítalo directamente en Stripe.');
 const end=(item as any).current_period_end;
 if(!end || end<=Date.now()/1000 || sub.cancel_at_period_end || sub.cancel_at && sub.cancel_at<=end)throw fail('Esta suscripción no tiene una próxima renovación editable.');
 return {item,end};
}
export function registerFutureInstallments(app:Express,db:SupabaseClient,admin:RequestHandler,owner:(id:string)=>Promise<{client:Stripe}>,sync:(sub:Stripe.Subscription)=>Promise<unknown>){
 const route=(fn:any)=>async(req:any,res:any)=>{try{res.setHeader('Cache-Control','private, no-store');await fn(req,res);}catch(e:any){res.status(e.status||400).json({error:e.message||'No se pudo actualizar la cuota.'});}};
 async function load(body:any){
  if(body.source==='stripe'){
   if(typeof body.id!=='string'||!/^sub_[a-zA-Z0-9]+$/.test(body.id))throw fail('Suscripción no válida.');
   const {client:stripe}=await owner(body.id);const sub=await stripe.subscriptions.retrieve(body.id);const {item,end}=editableSubscription(sub);
   if(body.clientId && sub.metadata.clientId!==body.clientId)throw fail('La suscripción no pertenece a este cliente.',409);
   return {stripe,sub,item,end};
  }
  if(body.source!=='manual'||typeof body.id!=='string'||body.id.length>200)throw fail('Recurrencia no válida.');
  const {data:row,error}=await db.from('finance_transactions').select('*').eq('id',body.id).maybeSingle();
  if(error)throw error;if(!row||!row.isRecurring)throw fail('La recurrencia ya no existe.',404);
  const raw=String(row.description||'');const method=tag(raw,'PM');
  if(method==='stripe'||tag(raw,'STRIPESESSION')||tag(raw,'STRIPEINVOICE')||tag(raw,'STRIPEURL')||tag(raw,'STRIPEPLAN')?.startsWith('sub_'))throw fail('Esta cuota se gestiona desde Stripe.');
  if(body.clientId&&tag(raw,'CLIENT')!==body.clientId)throw fail('La recurrencia no pertenece a este cliente.',409);
  const source={...row,amount:Number(row.amount),firstAmount:tag(raw,'FA')?Number(tag(raw,'FA')):undefined,nextAmount:tag(raw,'NA')?Number(tag(raw,'NA')):undefined,recurrencePrices:readRecurrencePrices(raw),recurrenceEndDate:tag(raw,'RECUR_END'),recurrenceOccurrenceCount:tag(raw,'RECUR_COUNT')?Number(tag(raw,'RECUR_COUNT')):undefined};
  const next=getNextFinanceRecurrenceDate(source,new Date());if(!next)throw fail('No quedan cuotas futuras en esta recurrencia.');
  const date=`${next.getFullYear()}-${String(next.getMonth()+1).padStart(2,'0')}-${String(next.getDate()).padStart(2,'0')}`;
  return {row,raw,source,date};
 }
 app.post('/api/finance/future-installments/inspect',admin,route(async(req:any,res:any)=>{
  const data=await load(req.body||{});
  if('sub' in data){const {stripe,sub,item,end}=data;const preview=await stripe.invoices.createPreview({subscription:sub.id});res.json({amount:item.price.unit_amount!/100,currency:sub.currency.toUpperCase(),from:new Date(end*1000).toISOString().slice(0,10),nextAmount:preview.amount_due/100,revision:item.price.id,interval:item.price.recurring?.interval});}
  else res.json({amount:recurrenceAmount(data.source,data.date),currency:tag(data.raw,'CURRENCY')||'EUR',from:data.date,revision:revision(data.raw),interval:data.row.recurrencePeriod});
 }));
 app.post('/api/finance/future-installments',admin,route(async(req:any,res:any)=>{
  const body=req.body||{};if(!validPrice(body.amount)||typeof body.requestId!=='string'||!/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId))throw fail('Introduce un importe positivo con un máximo de dos decimales.');
  const data=await load(body);
  if('sub' in data){const {stripe,sub,item}=data;
   const repeated=sub.metadata.althera_last_price_edit===body.requestId;
   if(!repeated&&item.price.id!==body.revision)throw fail('La cuota ha cambiado. Cierra el editor y vuelve a abrirlo.',409);
   const updated=repeated?sub:await stripe.subscriptions.update(sub.id,{items:[{id:item.id,quantity:1,price_data:{currency:sub.currency,product:typeof item.price.product==='string'?item.price.product:item.price.product.id,unit_amount:Math.round(body.amount*100),recurring:{interval:item.price.recurring!.interval,interval_count:item.price.recurring!.interval_count},tax_behavior:item.price.tax_behavior||'unspecified'}}],proration_behavior:'none',metadata:{althera_last_price_edit:body.requestId}},{idempotencyKey:`crm-future-price-${sub.id}-${body.requestId}`});
   await sync(updated);const preview=await stripe.invoices.createPreview({subscription:sub.id});
   res.json({ok:true,amount:updated.items.data[0].price.unit_amount!/100,nextAmount:preview.amount_due/100,currency:sub.currency.toUpperCase()});
  }else{
   if(!validDate(body.from)||body.from<data.date)throw fail('La fecha debe ser igual o posterior a la próxima cuota futura.');
   if(body.revision!==revision(data.raw))throw fail('La recurrencia ha cambiado. Cierra el editor y vuelve a abrirlo.',409);
   const prices=[...data.source.recurrencePrices.filter(p=>p.from<body.from),{from:body.from,amount:body.amount}];
   const description=writeRecurrencePrices(data.raw,prices);
   const {data:changed,error}=await db.from('finance_transactions').update({description}).eq('id',data.row.id).eq('description',data.raw).select('id').maybeSingle();
   if(error)throw error;if(!changed)throw fail('Otro usuario ha modificado la cuota. Actualiza y vuelve a intentarlo.',409);
   res.json({ok:true,amount:body.amount,currency:tag(data.raw,'CURRENCY')||'EUR',from:body.from});
  }
 }));
}
