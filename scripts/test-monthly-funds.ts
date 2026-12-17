import assert from 'node:assert/strict';
import {monthlyFunds} from '../src/utils/monthlyFunds';
import {payrollEntry} from '../src/utils/payroll';
import type {FinanceTransaction,ComercialAccount} from '../src/types';
const emp:FinanceTransaction={id:'payroll_employee_1',type:'expense',category:'Salarios',description:'Nómina',amount:500,currency:'AED',date:'2026-12-01',status:'pending',isRecurring:true,paymentMethod:'transfer',paymentAccount:'wio_uae'};
const bill={...emp,id:'one',isRecurring:false,amount:100,category:'Oficina',description:'Alquiler'};
const account={id:'a',email:'a@example.invalid',name:'A',commissionPercentage:10,createdAt:'2026-01-01',extraCommissions:[{id:'a',amount:25,date:bill.date,reason:'Extra'}],payouts:[{id:'p',amount:10,status:'completed'}]} as ComercialAccount;
const rates={base:'EUR' as const,date:emp.date,rates:{EUR:1,AED:4}};
const run=(paid:boolean)=>monthlyFunds('2026-12',[emp,payrollEntry(emp,'2026-12',600,paid,new Date('2026-12-12')),bill,
 {...bill,id:'rec',isRecurring:true,recurrencePeriod:'monthly',amount:40},
 {...bill,id:'later',date:'2027-01-01'},{...bill,id:'old',status:'paid'},{...bill,id:'transfer',category:'Transferencia interna'}],
 [],[account],[],rates,'AED',[{amount:1200,currency:'AED'},{amount:200,currency:'EUR'}]);
assert.deepEqual(run(false),{total:2000,salaries:600,unpaid:600,commissions:60,team:660,bills:140,remaining:1200});
assert.equal(run(true).remaining,1800);
assert.equal(run(true).team,660);
assert.ok(Number.isNaN(monthlyFunds('2026-12',[],[],[account],[],null,'AED',[]).remaining));
console.log('Resumen mensual verificado');
