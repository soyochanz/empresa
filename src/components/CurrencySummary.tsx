import {forecastAED,formatAED,totalAED} from '../utils/forecastAED';
import {useExchangeRates} from '../utils/useExchangeRates';
import type {ScheduledPayment} from '../utils/paymentSchedule';
export default function CurrencySummary({payments,expenses=false}:{payments:ScheduledPayment[];expenses?:boolean}){
 const {rates,error}=useExchangeRates();
 const rows=forecastAED(payments,rates);
 return <section className="pay-create">
  <div className="pay-summary">
   <div><small>{expenses?'Pagado':'Cobrado'}</small><strong>{formatAED(totalAED(rows.filter(p=>p.state==='paid')))}</strong></div>
   <div><small>{expenses?'Por pagar':'Pendiente / previsto'}</small><strong>{formatAED(totalAED(rows.filter(p=>p.state!=='paid')))}</strong></div>
  </div>
  <small>Conversión orientativa a AED{rates?' · '+rates.date.slice(0,10):''}. Importes originales debajo. <a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">ExchangeRate-API</a></small>
  {error&&<p role="alert">{error}</p>}
 </section>;
}
