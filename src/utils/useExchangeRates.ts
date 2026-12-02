import {useEffect,useState} from 'react';
import {authenticatedFetch} from './authenticatedFetch';
import type {ExchangeRates} from './currency';
export function useExchangeRates(){
 const [rates,setRates]=useState<ExchangeRates|null>(null),[error,setError]=useState('');
 useEffect(()=>{let active=true;void authenticatedFetch('/api/finance/exchange-rates').then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error);if(active)setRates(data);}).catch(()=>{if(active)setError('Cambio no disponible: no se pueden sumar distintas divisas.');});return()=>{active=false;};},[]);
 return {rates,error};
}
