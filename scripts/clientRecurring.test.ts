import test from 'node:test';
import assert from 'node:assert/strict';
import {manualSubscription} from '../api/manualSubscription';
import {storedRecurrences} from '../src/utils/methodTarget';
import {buildExpenseMaster} from '../src/utils/paymentSchedule';
import {wioTreasury,WIO_OPENING_ID} from '../src/utils/wioTreasury';

const source:any={id:'manual',date:'2026-11-05',description:'Web [NA:49]',amount:49,recurrencePeriod:'monthly',stripePlanId:'plan1',clientId:'test',paymentMethod:'transfer'};
test('one card for a shared plan, separate services with identical amounts',()=>{
 const stripe={...source,id:'original',paymentMethod:'stripe'};
 const other={...source,id:'other',stripePlanId:'plan2'};
 assert.deepEqual(storedRecurrences([stripe,other,source],[]),[other,source]);
 assert.deepEqual(storedRecurrences([stripe,other,source],[{id:'sub',stripePlanId:'plan1'}]),[other]);
});
test('single recurring price, no second initial item, no trial; reject finite and variable terms',()=>{
 const config:any={mode:'payment',line_items:[{price_data:{unit_amount:4900}}],metadata:{pendingTxId:'test'}};
 const run=(s:any)=>manualSubscription(config,s,'2026-12-05','2026-12-17','plan1');
 assert.throws(()=>run({...source,description:'[RECUR_COUNT:3]'}));
 assert.throws(()=>run({...source,description:'[NA:59]'}));
 run(source);
 assert.equal(config.mode,'subscription');
 assert.equal(config.line_items.length,1);
 assert.equal(config.line_items[0].price_data.recurring.interval,'month');
 assert.equal(config.subscription_data.metadata.manualSource,source.id);
 assert.equal(config.subscription_data.trial_period_days,undefined);
});
test('client expense reduces Wio once and retains supplier',()=>{
 const tx:any={id:'test',type:'expense',description:'Ads',category:'Meta',clientId:'test',amount:345.4,currency:'AED',paymentAccount:'wio_uae',status:'paid',date:'2026-12-17',isRecurring:false};
 const opening={...tx,id:WIO_OPENING_ID,date:'2026-12-01',amount:1000};
 assert.equal(wioTreasury([opening,tx]).balanceAED,654.6);
 const [row]=buildExpenseMaster([tx],[{id:'test',company:'Example'} as any],[],new Date(2026,11,17));
 assert.equal(row.customer,'Meta');assert.match(row.description,/Example/);
});
