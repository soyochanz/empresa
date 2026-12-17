import assert from 'node:assert/strict';
import type Stripe from 'stripe';
import {agendaInvoices,agendaTiming} from '../api/stripeAgenda';
import {buildPaymentMaster,buildPaymentSchedule,buildMonthlyPaymentActivity,paymentsForMonth,type AgendaInvoice} from '../src/utils/paymentSchedule';
import {forecastAED,totalAED} from '../src/utils/forecastAED';
const today=new Date('2026-12-17T12:00:00');
const created=today.getTime()/1000;
const draft={id:'in_cycle',status:'draft',collection_method:'charge_automatically',auto_advance:true,
 amount_remaining:15000,created,automatically_finalizes_at:created+3600} as Stripe.Invoice;
const open={...draft,status:'open'} as Stripe.Invoice;
const paid={...draft,status:'paid',status_transitions:{paid_at:created+3610}} as Stripe.Invoice;
assert.deepEqual(agendaInvoices([],[],[draft,{...draft,id:'manual',auto_advance:false},{...draft,id:'send',collection_method:'send_invoice'},{...draft,id:'zero',amount_remaining:0}]),[draft]);
assert.deepEqual(agendaInvoices([paid],[open],[draft]),[paid]);
assert.equal(agendaTiming(draft).date,new Date((created+3600)*1000).toISOString());
assert.equal(agendaTiming({...open,next_payment_attempt:created+7200},'failed').stripeScheduled,true);
assert.equal(agendaTiming(open,'failed').status,'failed');
assert.equal(agendaTiming(open,'pending').processing,true);
const plan={id:'sub_1',customerName:'Test',status:'active',amount:150,currency:'eur',interval:'month',intervalCount:1,
 lastPaidAt:null,endsAt:null,paymentLimit:null,paymentCount:0,nextPaymentAt:'2027-01-17T12:00:00'};
const tx={type:'income',category:'SEO',id:'crm',paymentMethod:'stripe',status:'pending',stripeInvoiceId:draft.id,
 date:'2026-12-17',amount:150,currency:'EUR',description:'SEO'} as const;
function check(invoice:Stripe.Invoice,paidInCRM=false,overlap=false){
 const plans=[overlap?{...plan,nextPaymentAt:'2026-12-17T12:00:00'}:plan];
 const transactions=[paidInCRM?{...tx,status:'paid' as const}:tx];
 const row={id:invoice.id,subscriptionId:plan.id,cycleStart:created,customerName:'Test',description:'SEO',
  amount:150,currency:'eur',...agendaTiming(invoice)} as AgendaInvoice;
 const activity=buildMonthlyPaymentActivity(transactions,[row],[],plans,today,true);
 const master=buildPaymentMaster(buildPaymentSchedule(transactions,plans,[],today),activity);
 const month=forecastAED(paymentsForMonth(master,'2026-12'),{base:'EUR',date:'2026-12-17',rates:{EUR:1,AED:4}});
 assert.equal(month.length,1);
 const confirmed=invoice.status==='paid'||paidInCRM;
 assert.equal(totalAED(month.filter(p=>p.state!=='paid')),confirmed?0:600);
 assert.equal(totalAED(month.filter(p=>p.state==='paid')),confirmed?600:0);
 assert.equal(paymentsForMonth(master,'2027-01').length,1);
}
check(draft);check(draft,false,true);check(open);check(paid);check(draft,true);
console.log('Stripe agenda lifecycle OK');
check({...open,next_payment_attempt:created+3600});
const distinct=agendaInvoices([],[],[draft,{...draft,id:'in_other'}]);
assert.equal(distinct.length,2);
const later={...draft,automatically_finalizes_at:created+86400};
assert.equal(agendaTiming(later).date,new Date((created+86400)*1000).toISOString());
