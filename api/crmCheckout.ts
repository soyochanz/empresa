import type Stripe from 'stripe';

export function configureCheckout(config: Stripe.Checkout.SessionCreateParams, option = 'once', monthly?: number) {
  if (option === 'once') return;
  const item = config.line_items?.[0]?.price_data;
  if (!item || config.mode !== 'payment' || item.recurring || Number(config.metadata?.installments || 1) > 1)
    throw Error('Selecciona un pago inicial único para esta modalidad.');
  config.metadata = {...config.metadata, checkoutOption: option};
  config.payment_method_types = ['card'];
  if (option === 'save') {
    if (!config.customer) config.customer_creation = 'always';
    config.payment_intent_data = {setup_future_usage:'off_session'};
    config.consent_collection = {terms_of_service:'required'};
    config.custom_text = {
      terms_of_service_acceptance:{message:'Autorizo a Althera a guardar mi tarjeta en Stripe para futuros pagos acordados y acepto las [condiciones](https://altherasolutions.com/terms).'},
      submit:{message:'Pago único, sin suscripción. Los nuevos cargos requieren un acuerdo previo. Para pagar sin guardar la tarjeta, pide otro enlace.'}
    };
    return;
  }
  const cents = Math.round(Number(monthly)*100);
  if (option !== 'monthly' || !Number.isSafeInteger(cents) || cents < 1 || cents > 100000000 || Math.abs(cents-Number(monthly)*100)>0.000001)
    throw Error('Indica una mensualidad válida con hasta dos decimales.');
  config.mode = 'subscription';
  config.metadata = {...config.metadata, monthly:String(monthly), billingType:'subscription',interval:'month', installments:'',recurrenceCount:''};
  config.subscription_data = {trial_period_days:30,metadata:config.metadata};
  config.line_items!.push({quantity:1,price_data:{currency:item.currency,unit_amount:cents,recurring:{interval:'month'},product_data:{name:'Cuota mensual · '+String(config.metadata.concept || 'Servicio')}}});
  config.custom_text = {submit:{message:'Hoy se cobra el importe inicial. La primera cuota mensual se cobrará dentro de 30 días. Renovación automática mensual hasta la cancelación.'}};
}

const objectId = (x:any) => typeof x === 'string' ? x : x?.id || '';
export function setupLink(sub:Stripe.Subscription, origin:string):Stripe.Checkout.SessionCreateParams {
  const metadata={purpose:'crm_card_change',subscriptionId:sub.id,previous:objectId(sub.default_payment_method) || 'none'};
  return {mode:'setup',customer:objectId(sub.customer),payment_method_types:['card'],currency:sub.currency,
    metadata, setup_intent_data:{metadata},success_url:origin+'/tarjeta-recibida',
    custom_text:{submit:{message:'Esta tarjeta sustituirá a la anterior para los cobros de esta suscripción, incluidos posibles reintentos pendientes. No se crea otra suscripción.'}}};
}

export async function applyCard(stripe:Stripe,session:Stripe.Checkout.Session) {
  const meta=session.metadata;
  if (session.mode!=='setup'||meta?.purpose!=='crm_card_change'||session.status!=='complete') return;
  const intent=await stripe.setupIntents.retrieve(objectId(session.setup_intent));
  const sub=await stripe.subscriptions.retrieve(meta.subscriptionId);
  const customer=objectId(sub.customer);
  const method=objectId(intent.payment_method);
  if(!method || !customer || intent.status!=='succeeded' || intent.metadata?.subscriptionId!==sub.id ||
    customer!==objectId(intent.customer) || customer!==objectId(session.customer) ||
    !['active','trialing','past_due','unpaid'].includes(sub.status) ||
    (objectId(sub.default_payment_method)||'none')!==meta.previous || sub.metadata?.crm_card_session===session.id) return;
  await stripe.subscriptions.update(sub.id,{default_payment_method:method,metadata:{crm_card_session:session.id}},
    {idempotencyKey:'card-change:'+session.id});
}

export function assertReplaceable(session:Stripe.Checkout.Session,client:string,tx:string,cents:number,currency:string) {
  const intent=session.payment_intent;
  if(session.mode!=='payment'||session.metadata?.clientId!==client||session.metadata?.pendingTxId!==tx||
    session.amount_total!==cents ||session.currency!==currency||session.payment_status!=='unpaid'||
    !['open','expired'].includes(session.status||'')||session.metadata.althera_replaced||session.metadata.althera_deleted||
    (intent && (typeof intent==='string'||!['canceled','requires_payment_method'].includes(intent.status))))
    throw Error('El enlace no es un pago único pendiente verificable. Sincroniza Stripe antes de continuar.');
}

// An unpaid signup link is not an active subscription. Only retire our own exact cycle.
export function assertPendingSignup(s:Stripe.Checkout.Session,client:string,tx:string,source:string|undefined,due:string,cents:number,currency:string){
 const m=s.metadata;
 if(!source||!due||s.mode!=='subscription'||m?.checkoutOption!=='recurring'||m.manualSource!==source||
    m.manualDue!==due||m.pendingTxId!==tx||m.clientId!==client||s.client_reference_id!==tx||
    s.amount_total!==cents||s.currency!==currency||s.payment_status!=='unpaid'||s.subscription||s.invoice||
    s.payment_intent||!['open','expired'].includes(s.status||'')||m.althera_deleted==='true')
  throw Error('No se puede cerrar el enlace. Comprueba si Stripe ya ha iniciado un pago o una suscripción.');
}
