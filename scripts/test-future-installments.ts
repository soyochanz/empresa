import assert from 'node:assert/strict';
import {readRecurrencePrices,writeRecurrencePrices,recurrenceAmount,validPrice,validDate} from '../src/utils/futureInstallments';
import {buildPaymentSchedule,buildMonthlyPaymentActivity} from '../src/utils/paymentSchedule';
import {buildManualRecurringTransaction} from '../src/utils/financeRecurrence';
import {registerFutureInstallments} from '../api/futureInstallments';
const prices=[{from:'2027-01-01',amount:150},{from:'2027-03-01',amount:160}];
assert.deepEqual(readRecurrencePrices(writeRecurrencePrices('SEO [PM:transfer] [CLIENT:test]',prices)),prices);
assert.equal(writeRecurrencePrices(writeRecurrencePrices('SEO',prices),prices).match(/RECUR_PRICES/g)?.length,1);
for(const bad of [0,-1,NaN,Infinity,1.001,1000001,'150'])assert.equal(validPrice(bad),false);
assert.equal(validDate('2027-02-30'),false);
const source:any={id:'manual',clientId:'test',date:'2026-12-01',description:'SEO',category:'SEO',amount:181.5,type:'income',status:'paid',isRecurring:true,recurrencePeriod:'monthly',paymentMethod:'transfer',recurrencePrices:prices};
assert.equal(recurrenceAmount(source,'2026-12-01'),181.5);
assert.equal(recurrenceAmount(source,'2027-01-01'),150);
assert.equal(recurrenceAmount(source,'2027-04-01'),160);
assert.equal(recurrenceAmount(source,'2027-04-01',{amount:181.5,status:'paid'}),181.5);
for(const method of ['cash','transfer','card']){
 const src={...source,paymentMethod:method};const rows=buildPaymentSchedule([src],[],[],new Date(2026,11,3));
 assert.equal(rows.find(r=>r.date==='2027-01-01')?.amount,150);
 assert.equal(rows.find(r=>r.date==='2027-03-01')?.amount,160);
 assert.equal(buildManualRecurringTransaction(src,new Date(2027,0,1,12)).amount,150);
}
const receipt={...source,id:'receipt',isRecurring:false,status:'paid',date:'2027-01-01',recurrenceSourceId:'manual',amount:181.5};
assert.equal(buildMonthlyPaymentActivity([receipt],[],[],[],new Date(2027,0,3))[0].amount,181.5);
// Exercise actual route handlers with isolated fake providers: never production writes.
const routes=new Map<string,any>();const app:any={post:(url:string,...handlers:any[])=>routes.set(url,handlers.at(-1))};
let updates:any[]=[];let sub:any={id:'sub_test',status:'active',currency:'eur',metadata:{clientId:'test'},discounts:['discount_keep'],items:{data:[{id:'si_test',quantity:1,current_period_end:Math.floor(Date.now()/1000)+86400*30,price:{id:'price_old',unit_amount:18150,product:'prod_test',billing_scheme:'per_unit',tax_behavior:'unspecified',recurring:{interval:'month',interval_count:1,usage_type:'licensed'}}}]}};
const stripe:any={subscriptions:{retrieve:async()=>sub,update:async(id:string,args:any,options:any)=>{updates.push({id,args,options});return {...sub,items:{data:[{...sub.items.data[0],price:{...sub.items.data[0].price,unit_amount:15000}}]}}}},invoices:{createPreview:async()=>({amount_due:11850})}};
let row:any={id:'manual',description:'SEO [PM:transfer] [CLIENT:test]',date:'2026-01-01',amount:181.5,isRecurring:true,recurrencePeriod:'monthly'};let changed:any;
const chain:any={select:()=>chain,eq:()=>chain,maybeSingle:async()=>({data:changed?{id:row.id}:row}),update:(patch:any)=>{changed=patch;return chain;}};
registerFutureInstallments(app, {from:()=>chain} as any, (_q:any,_s:any,n:any)=>n(),async()=>({client:stripe}),async()=>{});
async function request(path:string,body:any){let status=200,result:any;await routes.get(path)({body},{setHeader(){},status(v:number){status=v;return this;},json(v:any){result=v;return this;}});return {status,result};}
const base={source:'stripe',id:'sub_test',clientId:'test',amount:150,revision:'price_old',requestId:'00000000-0000-0000-0000-000000000001'};
assert.equal((await request('/api/finance/future-installments',{...base,clientId:'wrong'})).status,409);
assert.equal((await request('/api/finance/future-installments',{...base,revision:'stale'})).status,409);
assert.equal((await request('/api/finance/future-installments',{...base,amount:0})).status,400);
assert.equal(updates.length,0);
const saved=await request('/api/finance/future-installments',base);assert.equal(saved.result.nextAmount,118.5);
assert.equal(updates[0].args.proration_behavior,'none');assert.equal(updates[0].args.items[0].id,'si_test');assert.equal(updates[0].args.items[0].price_data.unit_amount,15000);
assert.equal(updates[0].args.discounts,undefined);assert.equal(updates[0].args.billing_cycle_anchor,undefined);assert.ok(updates[0].options.idempotencyKey);
sub={...sub,cancel_at_period_end:true};assert.equal((await request('/api/finance/future-installments',base)).status,400);assert.equal(updates.length,1);
const inspected=await request('/api/finance/future-installments/inspect',{source:'manual',id:'manual',clientId:'test'});
const manual={source:'manual',id:'manual',clientId:'test',amount:150,from:inspected.result.from,revision:inspected.result.revision,requestId:base.requestId};
assert.equal((await request('/api/finance/future-installments',{...manual,from:'2020-01-01'})).status,400);
assert.equal((await request('/api/finance/future-installments',manual)).status,200);
assert.equal(changed.amount,undefined);assert.equal(changed.status,undefined);assert.equal(readRecurrencePrices(changed.description)[0].amount,150);assert.ok(changed.description.includes('[CLIENT:test]'));
console.log('Future instalments: ownership, stale writes, no prorations, discounts, manual price history and cash/transfer/card passed.');
