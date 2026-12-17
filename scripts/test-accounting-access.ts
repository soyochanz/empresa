import assert from 'node:assert/strict';
import express from 'express';
import {adminAuth,stripeAccess} from '../api/security/access';
import {isAccountingStaff,accountingApiAllowed} from '../src/utils/staffAccess';
assert.equal(isAccountingStaff({app_metadata:{althera_role:'crm_accounting'}}),false);
assert.equal(isAccountingStaff({email_confirmed_at:'now',user_metadata:{althera_role:'crm_accounting'}} as any),false);
const app=express();let effects=0;
const auth=adminAuth(async token=>token==='staff'?{id:'staff',email_confirmed_at:'now',app_metadata:{althera_role:'crm_accounting'}}:token==='owner'?{id:'owner'}:token==='forged'?{id:'other',email_confirmed_at:'now',user_metadata:{althera_role:'crm_accounting'}}:null,new Set(['owner']),new Set());
app.use('/api/stripe',stripeAccess(auth));app.use('/api/finance',auth);app.use('/api/bites',auth);
app.all('*',(_req,res)=>{effects++;res.json({ok:true});});
const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
const base=`http://127.0.0.1:${(server.address() as any).port}`;
try{
 for(const [method,path] of [['POST','/api/stripe/create-checkout-session'],['POST','/api/finance/future-installments'],['POST','/api/finance/receipt-invoice'],['GET','/api/stripe/customer-overview'],['POST','/api/stripe/create-comercial-transfer'],['POST','/api/stripe/create-connect-account'],['GET','/api/bites/overview'],['POST','/api/stripe/unknown'],['DELETE','/api/finance/fiscal-profile']]){
  const expected=accountingApiAllowed(method,path)?200:403;
  const before=effects;assert.equal((await fetch(base+path,{method,headers:{Authorization:'Bearer staff'}})).status,expected,path);
  if(expected===403)assert.equal(effects,before);
  assert.equal((await fetch(base+path,{method,headers:{Authorization:'Bearer owner'}})).status,200);
  assert.equal((await fetch(base+path,{method,headers:{Authorization:'Bearer forged'}})).status,403);
 }
 console.log('PASS: accounting permissions scoped, owner access preserved, user_metadata cannot grant access, denied requests have no effects.');
}finally{server.close();}
