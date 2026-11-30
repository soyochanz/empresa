import test from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
import {createServer} from 'node:http';
import {createStripeAccounts, stripeObjectAccount} from './stripeAccounts';

function fixture() {
  const writes: string[] = [];
  const make = (account: string, ids: string[]) => {
    const rows = ids.map((id,i)=>({id,created:i+1,customer:'cus_shared'}));
    const retrieve = async (id:string) => {
      const row=rows.find(row=>row.id===id);
      if(!row) throw Object.assign(new Error('missing'),{code:'resource_missing',statusCode:404});
      return {...row};
    };
    const resource = {
      retrieve,
      list: () => Object.assign(Promise.resolve({data:rows.map(r=>({...r})),has_more:false}),{autoPagingToArray:async()=>rows.map(r=>({...r}))}),
      update:async(id:string)=>{writes.push(`${account}:update:${id}`);return retrieve(id)},
      cancel:async(id:string)=>{writes.push(`${account}:cancel:${id}`);return retrieve(id)},
      create:async()=>{writes.push(`${account}:create`);return {id:'new'}},
    };
    return {id:account, client:{subscriptions:resource,customers:resource,checkout:{sessions:resource},invoices:{...resource,createPreview:async(p:any)=>({id:p.subscription,account})}} as unknown as Stripe};
  };
  return {writes, ua:make('ua',['sub_new']), es:make('es',['sub_old'])};
}
test('new sessions use UAE, existing subscription mutations resolve Spain before writing',async()=>{
  const {ua,es,writes}=fixture();const r=createStripeAccounts([ua,es]);
  await r.client.checkout.sessions.create({mode:'payment'});
  await r.client.subscriptions.cancel('sub_old');
  assert.deepEqual(writes,['ua:create','es:cancel:sub_old']);
});
test('combined history includes both accounts with provenance; preview stays with subscription',async()=>{
  const {ua,es}=fixture();const r=createStripeAccounts([ua,es]);
  const rows=await r.client.subscriptions.list().autoPagingToArray({limit:100});
  assert.equal(rows.length,2);assert.deepEqual(rows.map(stripeObjectAccount),['ua','es']);
  assert.equal((await r.client.invoices.createPreview({subscription:'sub_old'}) as any).account,'es');
});
test('parallel webhook contexts do not leak their account to other requests',async()=>{
  const {ua,es,writes}=fixture();const r=createStripeAccounts([ua,es]);
  await Promise.all([r.run(es,async()=>{await new Promise(resolve=>setTimeout(resolve,15));await r.client.checkout.sessions.create({});}),r.run(ua,async()=>{await r.client.checkout.sessions.create({});})]);
  await r.client.checkout.sessions.create({});
  assert.deepEqual(writes,['ua:create','es:create','ua:create']);
});
test('permission errors are surfaced, never retried as cross-account writes or zero history',async()=>{
  const {ua,es,writes}=fixture();const denied=Object.assign(new Error('denied'),{statusCode:403});
  ua.client.subscriptions.retrieve=async()=>{throw denied};
  const r=createStripeAccounts([ua,es]);
  await assert.rejects(r.client.subscriptions.cancel('sub_old'),/denied/);assert.deepEqual(writes,[]);
  ua.client.subscriptions.list=(()=>{throw denied}) as any;
  await assert.rejects(r.client.subscriptions.list().autoPagingToArray({limit:100}),/denied/);
});
test('a failed write is never retried against another account',async()=>{
  const {ua,es}=fixture();let oldWrites=0;
  ua.client.subscriptions.cancel=async()=>{throw new Error('network after request')};
  es.client.subscriptions.cancel=async()=>{oldWrites++;return {} as any};
  const r=createStripeAccounts([ua,es]);
  await assert.rejects(r.client.subscriptions.cancel('sub_new'),/network/);assert.equal(oldWrites,0);
});
test('both webhook signatures accepted and foreign/modified payload rejected',()=>{
  const client=new Stripe('sk_test_synthetic');
  const r=createStripeAccounts([{id:'ua',client,webhookSecret:'whsec_synthetic_ua'},{id:'es',client,webhookSecret:'whsec_synthetic_es'}]);
  const payload=JSON.stringify({id:'evt_synthetic',type:'invoice.paid',data:{object:{}}});
  for(const id of ['ua','es']) {
    const signature=client.webhooks.generateTestHeaderString({payload,secret:`whsec_synthetic_${id}`});
    assert.equal(r.verify(Buffer.from(payload),signature).account.id,id);
    assert.throws(()=>r.verify(Buffer.from(payload+' '),signature),/Firma/);
  }
  const foreign=client.webhooks.generateTestHeaderString({payload,secret:'whsec_other'});
  assert.throws(()=>r.verify(Buffer.from(payload),foreign),/Firma/);
});

test('real SDK routes credentials and paginated responses to the owning account',async()=>{
  const requests: Array<{account:string;method:string;url:string}> = [];
  const server=createServer((req,res)=>{
    const account=req.headers.authorization?.endsWith('sk_test_ua')?'ua':'es';
    requests.push({account,method:req.method!,url:req.url!});
    res.setHeader('Content-Type','application/json');
    if(req.url==='/v1/subscriptions/sub_old'&&account==='ua'){
      res.statusCode=404;res.end(JSON.stringify({error:{type:'invalid_request_error',code:'resource_missing',message:'No such subscription'}}));return;
    }
    if(req.url?.startsWith('/v1/subscriptions?')){
      res.end(JSON.stringify({object:'list',url:'/v1/subscriptions',has_more:false,data:[{id:`sub_${account}`,object:'subscription',created:1,status:'active'}]}));return;
    }
    res.end(JSON.stringify({id:req.url?.includes('sub_old')?'sub_old':'cs_new',object:'subscription',status:'active'}));
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=(server.address() as any).port;
  try {
    const client=(name:string)=>new Stripe(`sk_test_${name}`,{host:'127.0.0.1',port,protocol:'http',maxNetworkRetries:0});
    const ua={id:'ua',client:client('ua')},es={id:'es',client:client('es')};
    const r=createStripeAccounts([ua,es]);
    const rows=await r.client.subscriptions.list({limit:100}).autoPagingToArray({limit:100});
    assert.equal(rows.length,2);
    await r.client.subscriptions.update('sub_old',{metadata:{verified:'yes'}});
    await r.run(es,()=>r.client.checkout.sessions.create({mode:'payment'}));
    await r.client.checkout.sessions.create({mode:'payment'});
    assert.deepEqual(requests.filter(r=>r.method==='POST').map(r=>r.account),['es','es','ua']);
  } finally {await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
});
