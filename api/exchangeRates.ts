import type {Express,RequestHandler} from 'express';
import {CURRENCIES,type ExchangeRates} from '../src/utils/currency';
let cache:ExchangeRates|undefined,expires=0;
export function registerExchangeRates(app:Express,admin:RequestHandler){
 app.get('/api/finance/exchange-rates',admin,async(_req,res)=>{
  try{
   if(!cache||Date.now()>expires){
    const response=await fetch('https://open.er-api.com/v6/latest/EUR',{signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error('rates unavailable');
    const data=await response.json();
    if(data.result!=='success'||data.base_code!=='EUR'||!data.time_last_update_unix||CURRENCIES.some(c=>!Number.isFinite(data.rates?.[c])||data.rates[c]<=0))throw Error('invalid rates');
    if(Date.now()-data.time_last_update_unix*1000>3*86400000)throw Error('stale rates');
    cache={base:'EUR',date:new Date(data.time_last_update_unix*1000).toISOString(),rates:Object.fromEntries(CURRENCIES.map(c=>[c,data.rates[c]]))};expires=Date.now()+3600000;
   }
   res.json(cache);
  }catch{res.status(503).json({error:'No se pudo actualizar el cambio. Los importes originales se conservan.'});}
 });
}
