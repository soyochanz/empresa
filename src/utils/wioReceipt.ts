import type {FinanceTransaction} from '../types';

export type WioReceipt = {state:'transit'} | {state:'received';gross:number;net:number;date:string;estimated?:boolean};
export type ReceiptDraft={gross?:string;net?:string;date?:string;transit?:boolean;estimated?:boolean};
export const dubaiToday=()=>new Date(Date.now()+14400000).toISOString().slice(0,10);
export function receiptDraft(r?:WioReceipt):ReceiptDraft{
 return r?.state==='received'?{gross:String(r.gross),net:String(r.net),date:r.date,estimated:r.estimated}:{transit:r?.state==='transit'};
}
function money(input:string){
 const value=input.trim().replace(',','.');
 if(!/^\d{1,10}(\.\d{1,2})?$/.test(value)||Number(value)<=0)throw Error('Indica un importe positivo en AED con hasta dos decimales.');
 return Number(value);
}
export function settleWio(d:ReceiptDraft,amount:number,currency:string):WioReceipt{
 if(d.transit)return {state:'transit'};
 const gross=money(currency==='AED'?String(amount):d.gross||'');
 const net=money(d.net||'');
 if(net>gross)throw Error('El neto supera al bruto. Revisa el cambio aplicado.');
 const date=d.date??dubaiToday();
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date>dubaiToday())throw Error('Revisa la fecha del abono en Wio.');
 return {state:'received',gross,net,date,...(d.estimated&&currency!=='AED'?{estimated:true}:{})};
}
export const feeAED=(r:WioReceipt)=>r.state==='received'?Math.round((r.gross-r.net)*100)/100:0;
export const receiptTag=/\s*\[WIO_RECEIPT:([^\]]+)\]/g;
export function encodeReceipt(r?:WioReceipt){
 if(!r)return '';
 return ' [WIO_RECEIPT:'+(r.state==='transit'?'transit':[r.gross,r.net,r.date,r.estimated?'estimate':'actual'].join('|'))+']';
}
export function readReceipt(raw:string):WioReceipt|undefined{
 const value=raw.match(/\[WIO_RECEIPT:([^\]]+)\]/)?.[1];
 if(!value)return;
 if(value==='transit')return {state:'transit'};
 const [gross,net,date,basis]=value.split('|');
 try{if(date)return settleWio({gross,net,date,estimated:basis==='estimate'},0,'EUR');}catch{}
 return {state:'transit'};
}
export function receiptFor(t:FinanceTransaction){
 if(t.type==='income'&&t.status==='paid'&&!t.isRecurring&&t.paymentAccount==='wio_uae'&&
 (t.paymentMethod==='transfer'||t.paymentMethod==='card')&&!t.stripeInvoiceId&&!t.stripeCheckoutSessionId)return t.wioReceipt;
}
export function manualBank(t:FinanceTransaction){
 return t.type==='income'&&!t.isRecurring&&!t.excludedFromLedger&&t.category!=='Transferencia interna'&&
 (!t.paymentAccount||t.paymentAccount==='wio_uae')&&(!t.paymentMethod||t.paymentMethod==='transfer'||t.paymentMethod==='card')&&
 !t.stripeInvoiceId&&!t.stripeCheckoutSessionId&&!t.stripeCheckoutUrl&&!t.stripePlanId?.startsWith('sub_')&&!t.id.startsWith('tx_stripe_');
}
export function withReceipt(t:FinanceTransaction,r:WioReceipt):FinanceTransaction{
 return {...t,paymentMethod:t.paymentMethod||'transfer',paymentAccount:'wio_uae',wioReceipt:r};
}
export function ledgerWithFees(rows:FinanceTransaction[]):Array<FinanceTransaction & {stripeProcessing?:boolean}>{
 return rows.flatMap(t=>{
  const r=receiptFor(t);
  if(!r||r.state==='transit'||!feeAED(r))return [t];
  const fee:FinanceTransaction={id:'wio_fee_'+t.id,type:'expense',category:'Comisiones bancarias',description:(r.estimated?'Comisión estimada y cambio · ':'Comisión Wio · ')+t.description,
   status:'paid',amount:feeAED(r),currency:'AED',date:r.date,clientId:t.clientId,isRecurring:false,commissionAssigned:false};
  return [t,fee];
 });
}
