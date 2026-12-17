import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeReceipt,readReceipt,settleWio,ledgerWithFees,withReceipt,manualBank,feeAED} from '../src/utils/wioReceipt';
import {wioTreasury,WIO_OPENING_ID} from '../src/utils/wioTreasury';
import type {FinanceTransaction} from '../src/types';
const sale:FinanceTransaction={type:'income',id:'manual',amount:49,currency:'EUR',date:'2026-01-01',paymentMethod:'transfer',paymentAccount:'wio_uae',status:'paid',description:'Servicio',category:'Ventas'};
const opening:FinanceTransaction={...sale,id:WIO_OPENING_ID,currency:'AED',date:'2026-01-02',amount:1000};
const r=settleWio({gross:'196',net:'191,15',date:'2026-01-03'},49,'EUR');
test('Transit and later settlement count by bank date once, even across opening',()=>{
 const transit=withReceipt(sale,{state:'transit'});
 assert.equal(wioTreasury([opening,transit]).balanceAED,1000);
 assert.equal(wioTreasury([opening,transit]).transit.length,1);
 const paid=withReceipt(transit,r);
 const rows=ledgerWithFees([opening,paid]);
 assert.equal(rows[1].amount,49);assert.equal(rows[1].currency,'EUR');
 assert.equal(rows[2].amount,4.85);assert.equal(rows[2].type,'expense');
 assert.equal(wioTreasury(rows).balanceAED,1191.15);
 assert.equal(wioTreasury(rows).movements.length,1);
 assert.equal(wioTreasury([{...opening,date:'2026-01-03'},paid]).balanceAED,1000);
});
test('No fee when full AED received, correct adjustment and stable tag',()=>{
 const exact=settleWio({net:'49'},49,'AED');
 assert.equal(feeAED(exact),0);
 assert.equal(ledgerWithFees([withReceipt({...sale,currency:'AED'},exact)]).length,1);
 for(const x of [r,exact,settleWio({transit:true},49,'EUR'),settleWio({estimated:true,gross:'196',net:'191'},49,'EUR')]){
  assert.deepEqual(readReceipt('Service'+encodeReceipt(x)),x);
 }
});
test('Invalid values fail, unrelated transactions excluded',()=>{
 for(const net of ['','0','-1','196.01','1.234','NaN'])assert.throws(()=>settleWio({net,gross:'196'},49,'EUR'));
 assert.throws(()=>settleWio({net:'191'},49,'EUR'));
 for(const paymentMethod of ['cash','stripe'] as const){
  const tx={...sale,paymentMethod,wioReceipt:r};
  assert.equal(manualBank(tx),false);assert.equal(ledgerWithFees([tx]).length,1);
 }
 assert.equal(ledgerWithFees([{...sale,wioReceipt:r,status:'pending'}]).length,1);
});

import {buildMonthlyPaymentActivity,buildPaymentMaster} from '../src/utils/paymentSchedule';
test('Cobros tracks the paid occurrence awaiting Wio independently of its recurring source',()=>{
 const tx={...sale,recurrenceSourceId:'plan',recurrenceScheduledDate:sale.date};
 const rows=(payment:FinanceTransaction)=>buildPaymentMaster([],buildMonthlyPaymentActivity([payment],[],[],[],new Date(2026,2,1),true));
 const transit=withReceipt(tx,{state:'transit'});
 assert.deepEqual(rows(transit).map(p=>[p.state,p.transitId]),[['paid',tx.id]]);
 assert.deepEqual(rows(withReceipt(transit,r)).map(p=>[p.state,p.transitId]),[['paid',undefined]]);
});
