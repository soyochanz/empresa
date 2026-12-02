import React,{useState} from 'react';
import {CURRENCIES,convertCurrency} from '../utils/currency';
import {useExchangeRates} from '../utils/useExchangeRates';
import type {ScheduledPayment} from '../utils/paymentSchedule';
export default function CurrencySummary({payments}:{payments:ScheduledPayment[]}){
 const [currency,setCurrency]=useState('EUR');const {rates,error}=useExchangeRates();
 let paid=0,pending=0,missing=false;
 for(const p of payments){if(p.excluded)continue;const amount=convertCurrency(p.amount,p.currency,currency,rates);if(amount===null){missing=true;continue;}if(p.state==='paid'&&!p.processing)paid+=Math.round(amount*100);else pending+=Math.round(amount*100);}
 const money=(n:number)=>missing?'Cambio no disponible':new Intl.NumberFormat('es-ES',{style:'currency',currency}).format(n/100);
 return <section className="pay-create"><label>Total convertido a<select value={currency} onChange={e=>setCurrency(e.target.value)}>{CURRENCIES.map(c=><option key={c}>{c}</option>)}</select></label><div className="pay-summary"><div><small>Cobrado</small><strong>{money(paid)}</strong></div><div><small>Pendiente / previsto</small><strong>{money(pending)}</strong></div></div><small>Conversión orientativa{rates?` · cambio del ${rates.date.slice(0,10)}`:''}. Importes originales debajo. <a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">ExchangeRate-API</a></small>{missing&&error&&<p role="alert">{error}</p>}</section>;
}
