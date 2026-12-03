import assert from 'node:assert/strict';
import { getStripeForecastOccurrences, ForecastSubscription } from '../src/utils/stripeForecast';
const today=new Date('2026-09-09T12:00:00');
const plan:ForecastSubscription={id:'sub_test',customerName:'Cliente',status:'active',amount:181.5,currency:'eur',interval:'month',intervalCount:1,nextPaymentAt:'2026-10-01T12:00:00',lastPaidAt:'2026-09-01T12:00:00',endsAt:null,paymentLimit:null,paymentCount:1};
const count=(p:ForecastSubscription,month='2026-11')=>getStripeForecastOccurrences(p,month,today).length;
assert.equal(count(plan),1);
assert.equal(count({...plan,amount:97}),1);
assert.equal(170+plan.amount+97,448.5);
assert.equal(count({...plan,endsAt:'2026-10-14'}),0);
assert.equal(count({...plan,cancelAt:'2026-11-01T00:00:00Z'}),0);
for (const time of ['02:47:45', '16:28:34', '18:52:37']) {
 const renewal = `2026-12-21T${time}Z`;
 assert.equal(count({...plan,nextPaymentAt:renewal,cancelAt:renewal},'2026-12'),0,'Cancellation at renewal must never project another charge');
 assert.equal(getStripeForecastOccurrences({...plan,nextPaymentAt:renewal},'2026-12',today)[0].toISOString(),renewal.replace('Z','.000Z'));
}
assert.equal(count({...plan,paymentLimit:2}),0);
assert.equal(count({...plan,status:'canceled'}),0);
assert.equal(count({...plan,intervalCount:2}),0);
assert.equal(count({...plan,intervalCount:2},'2026-12'),1);
assert.equal(count({...plan,nextPaymentAt:null}),1);
assert.equal(count({...plan,nextPaymentAt:'2026-10-31T12:00:00'}),1);
assert.equal(count(plan,'2026-09'),0);
console.log('Previsión Stripe: suscripciones, intervalos, fin de mes, límite de cuotas y cancelación verificados.');
// Finite split plans must project exactly their remaining installments.
const split = {...plan, amount:320, paymentLimit:3, paymentCount:1};
assert.equal(['2026-10','2026-11','2026-12'].reduce((sum,month)=>sum+getStripeForecastOccurrences(split,month,today).length*split.amount,0),640);
assert.equal(count({...split,paymentCount:3}),0);
assert.equal(count({...split,currency:'usd'}),0, 'Never add USD installments to EUR totals');
console.log('Splits: cuotas restantes, fin del plan y separación de divisas verificados.');
