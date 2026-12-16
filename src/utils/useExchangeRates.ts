import {useEffect,useState} from 'react';
import {authenticatedFetch} from './authenticatedFetch';
import type {ExchangeRates} from './currency';

let request:Promise<ExchangeRates>|undefined;
let expires=0;
function loadRates(){
 if(!request||Date.now()>expires){
  expires=Date.now()+3600000;
  request=authenticatedFetch('/api/finance/exchange-rates').then(async r=>{
   if(!r.ok)throw Error('exchange');
   return r.json();
  }).catch(e=>{request=undefined;throw e;});
 }
 return request;
}
export function useExchangeRates(){
 const [rates,setRates]=useState<ExchangeRates|null>(null),[error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  const refresh=()=>void loadRates().then(data=>{
   if(active){setRates(data);setError('');}
  }).catch(()=>{if(active){setRates(null);setError('Cambio no disponible. No se pueden sumar distintas divisas.');}});
  refresh();
  const timer=setInterval(refresh,3600000);
  return()=>{active=false;clearInterval(timer);};
 },[]);
 return {rates,error};
}
