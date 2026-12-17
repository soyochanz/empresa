import {test} from 'node:test';
import assert from 'node:assert/strict';
import {methodTarget} from '../src/utils/methodTarget';
import {buildPaymentSchedule,buildPaymentMaster,buildMonthlyPaymentActivity} from '../src/utils/paymentSchedule';
import type {FinanceTransaction} from '../src/types';
const source:FinanceTransaction={id:'tx_recurring_test',type:'income',category:'Web',description:'Test',date:'2026-11-05',amount:49,status:'paid',paymentMethod:'transfer',isRecurring:true,recurrencePeriod:'monthly',clientId:'test',stripeCheckoutSessionId:'cs_old',stripeCheckoutUrl:'https://example.com',stripePlanId:'plan_test'};
const now=new Date(2026,11,17,12);
function agenda(rows:FinanceTransaction[]){
 return buildPaymentMaster(buildPaymentSchedule(rows,[],[],now),buildMonthlyPaymentActivity(rows,[],[],[],now,true));
}
test('transferencia con checkout histórico: solo se prepara la cuota seleccionada',()=>{
 const [dec]=agenda([source]).filter(p=>p.date==='2026-12-05');
 const target=methodTarget(dec,[source])!;
 assert.ok(target.create);
 const tx=target.tx;
 assert.equal(tx.amount,49);assert.equal(tx.status,'pending');assert.equal(tx.date,'2026-12-05');
 assert.equal(tx.stripeCheckoutSessionId,undefined);assert.equal(tx.stripePlanId,undefined);assert.equal(tx.paidAt,undefined);
 const pending={...tx,paymentMethod:'stripe' as const,stripeCheckoutSessionId:'cs_new',stripeCheckoutUrl:'https://example.com/new'};
 const after=agenda([source,pending]);
 const cycle=after.filter(p=>p.date===tx.date);
 assert.equal(cycle.length,1);assert.equal(cycle[0].source,'stripe');
 assert.equal(methodTarget(cycle[0],[source,pending])?.create,false);
 assert.equal(after.find(p=>p.date==='2027-01-05')?.source,'manual');
 assert.equal(methodTarget(dec,[source,{...tx,status:'paid'}]),undefined);
 for (const patch of [{clientId:'other'},{amount:60},{processing:true},{excluded:true},{subscriptionId:'sub_1'}])
  assert.equal(methodTarget({...dec,...patch},[source]),undefined);
});
