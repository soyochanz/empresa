import type Stripe from 'stripe';
import {readRecurrencePrices,recurrenceAmount,validDate} from '../src/utils/futureInstallments';

export function manualSubscription(config:Stripe.Checkout.SessionCreateParams, source:any, due:string, today:string, plan:string){
 const item=config.line_items?.[0]?.price_data;
 const raw=source.description;
 const interval=({monthly:'month',yearly:'year',weekly:'week',quarterly:'month'} as const)[source.recurrencePeriod as 'monthly'|'yearly'|'weekly'|'quarterly'];
 if(!item||!interval||!validDate(due)||due>today||due<source.date.slice(0,10)||/\[RECUR_(END|COUNT):/.test(raw))
  throw Error('La suscripción requiere una cuota vencida de un plan sin fecha límite.');
 const prices=readRecurrencePrices(raw);
 const base=Number(raw.match(/\[NA:([^\]]+)/)?.[1]||source.amount);
 const next=recurrenceAmount({date:source.date,amount:base,recurrencePrices:prices},due);
 if(prices.some(p=>p.from>due)||Math.round(next*100)!==item.unit_amount)
  throw Error('Revisa los cambios de importe previstos antes de pasar el plan a Stripe.');
 config.mode='subscription';
 config.payment_method_types=['card'];
 item.recurring={interval,interval_count:source.recurrencePeriod==='quarterly'?3:1};
 config.metadata={...config.metadata,checkoutOption:'recurring',billingType:'subscription',interval,stripePlanId:plan,manualSource:source.id,manualDue:due};
 config.subscription_data={metadata:{...config.metadata,althera_billing_type:'subscription'}};
}
