import React,{useEffect,useState} from 'react';
import type {ComercialAccount,FinanceTransaction,ClientContact} from '../types';
import {db} from '../supabaseClient';
export default function CommercialAssignment({value,onChange,client}:{value:Partial<FinanceTransaction>;onChange:(patch:Partial<FinanceTransaction>)=>void;client?:ClientContact}){
 const [accounts,setAccounts]=useState<ComercialAccount[]>([]),[error,setError]=useState('');
 useEffect(()=>{db.getComercialesAccounts().then(setAccounts).catch(()=>setError('No se pudo cargar el equipo.'));},[]);
 const selected=value.commissionAssigned===false?'none':value.comercialId||'inherit';
 return <label>Comercial<select aria-label="Comercial del pago" value={selected} onChange={e=>{const a=accounts.find(a=>a.id===e.target.value);onChange({comercialId:a?.id,comercialEmail:a?.email,commissionAssigned:e.target.value==='none'?false:a?true:undefined});}}><option value="inherit">{client?.commissionCommercialId?'Usar comercial del cliente':'Sin asignación · usar la del cliente si existe'}</option><option value="none">Sin comisión en este pago</option>{accounts.map(a=><option value={a.id} key={a.id}>{a.name} · {a.commissionPercentage??10}%</option>)}</select>{error&&<small role="alert">{error}</small>}</label>;
}
