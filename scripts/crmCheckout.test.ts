import {test} from 'node:test';
import assert from 'node:assert/strict';
import {configureCheckout,applyCard,setupLink,assertReplaceable,assertPendingSignup} from '../api/crmCheckout';
const base=():any=>({mode:'payment',metadata:{pendingTxId:'x'},line_items:[{quantity:1,price_data:{currency:'eur',unit_amount:9640}}]});
test('pago único intacto y guardado con consentimiento',()=>{
 const c=base();configureCheckout(c);assert.deepEqual(c,base());
 configureCheckout(c,'save');assert.equal(c.mode,'payment');assert.equal(c.customer_creation,'always');
 assert.equal(c.custom_fields,undefined);
 assert.equal(c.consent_collection.terms_of_service,'required');
 assert.match(c.custom_text.terms_of_service_acceptance.message,/guardar mi tarjeta en Stripe/);
 assert.match(c.custom_text.submit.message,/sin suscripción/);
 assert.equal(c.payment_intent_data.setup_future_usage,'off_session');
 assert.equal(c.line_items.length,1);assert.equal(c.subscription_data,undefined);
});
test('mensualidad independiente y sin cargo recurrente hoy',()=>{
 const c=base();configureCheckout(c,'monthly',250);
 assert.equal(c.subscription_data.trial_period_days,30);
 assert.equal(c.line_items[0].price_data.unit_amount,9640);
 assert.equal(c.line_items[1].price_data.unit_amount,25000);
 assert.equal(c.subscription_data.metadata.pendingTxId,'x');
 for(const v of [0,NaN,-1,1.555])assert.throws(()=>configureCheckout(base(),'monthly',v));
 assert.throws(()=>configureCheckout(c,'save'));
});
test('impide sustituir un pago en curso, pagado, ajeno o de distinto importe',()=>{
 const old:any={mode:'payment',metadata:{clientId:'a',pendingTxId:'x'},currency:'eur',amount_total:9640,status:'open',payment_status:'unpaid'};
 const verify=(extra:any)=>assertReplaceable({...old,...extra},'a','x',9640,'eur');
 verify({});verify({status:'expired'});
 for(const extra of [{status:'complete'},{payment_status:'paid'},{payment_intent:{status:'processing'}},{metadata:{}},{amount_total:9700},{currency:'aed'},{mode:'subscription'}])assert.throws(()=>verify(extra));
});
test('cambio de tarjeta vinculado a la misma suscripción, sin reintento manual',async()=>{
 const sub:any={id:'sub_a',customer:'cus_a',currency:'eur',status:'active',default_payment_method:'old'};
 const s:any={...setupLink(sub,'https://example.com'),id:'cs_a',status:'complete',setup_intent:'si_a'};
 const intent:any={metadata:s.metadata,status:'succeeded',customer:'cus_b',payment_method:'new'};
 const writes:any[]=[];
 const stripe:any={setupIntents:{retrieve:async()=>intent},subscriptions:{retrieve:async()=>sub,update:async(id:string,params:any)=>{writes.push(id);Object.assign(sub,params)}}};
 await applyCard(stripe,s);assert.deepEqual(writes,[]);
 intent.customer='cus_a';await applyCard(stripe,s);await applyCard(stripe,s);
 assert.deepEqual(writes,['sub_a']);assert.equal(sub.default_payment_method,'new');
});

test('cambiar alta pendiente a transferencia solo con sesión impagada del mismo vencimiento',()=>{
 const session:any={mode:'subscription',status:'open',payment_status:'unpaid',currency:'eur',amount_total:4900,client_reference_id:'tx',
  metadata:{checkoutOption:'recurring',clientId:'c',pendingTxId:'tx',manualSource:'s',manualDue:'2026-12-05'}};
 const check=(changes:any)=>assertPendingSignup({...session,...changes},'c','tx','s','2026-12-05',4900,'eur');
 check({});check({status:'expired'});
 for(const delta of [{status:'complete'},{payment_status:'paid'},{subscription:'sub'},{invoice:'in'},{payment_intent:'pi'},
   {amount_total:5000},{currency:'aed'},{client_reference_id:'different'},{metadata:{...session.metadata,manualDue:'2026-11-05'}}])assert.throws(()=>check(delta));
});
