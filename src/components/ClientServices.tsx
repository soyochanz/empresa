import React,{useState} from 'react';
import {Pencil,Trash2,Plus} from 'lucide-react';
import type {ClientContact} from '../types';
import {SERVICE_CATALOG} from '../utils/serviceCatalog';

export default function ClientServices({client,save}:{key?:string;client:ClientContact;save:(c:ClientContact)=>Promise<void>}){
 const services=client.requestedProducts||[];
 const [index,edit]=useState<number>(),[name,set]=useState(''),[busy,wait]=useState(false);
 async function commit(next:string[]){
  if(busy)return;
  if(new Set(next.map(x=>x.trim().toLowerCase())).size!==next.length)return alert('Ese servicio ya está asociado.');
  wait(true);
  try{await save({...client,requestedProducts:next});edit(undefined);}
  catch{alert('No se pudo guardar el servicio.');}finally{wait(false);}
 }
 return <section className="grid gap-2 py-3 text-xs">
  <div className="flex items-center justify-between"><strong>Servicios del cliente</strong>
  <button type="button" disabled={busy} className="flex items-center gap-1" onClick={()=>{edit(services.length);set('')}}><Plus size={15}/>Añadir servicio</button></div>
  {services.map((item,i)=><div className="flex items-center gap-3" key={i}><span className="flex-1">{item}</span>
   <button type="button" disabled={busy} aria-label={'Editar '+item} onClick={()=>{edit(i);set(item)}}><Pencil size={15}/></button>
   <button type="button" disabled={busy} aria-label={'Eliminar '+item} onClick={()=>{if(confirm('¿Eliminar '+item+' de la ficha? Las facturas y suscripciones se conservan.'))void commit(services.filter((_,j)=>j!==i))}}><Trash2 size={15}/></button>
  </div>)}
  {index!==undefined&&<div className="grid gap-2">
   <input className="rounded-lg bg-transparent border p-2" aria-label="Servicio" maxLength={120} list="crm-services" value={name} onChange={e=>set(e.target.value)}/>
   <datalist id="crm-services">{SERVICE_CATALOG.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</datalist>
   <p>Solo cambia la ficha. Los cobros se gestionan en Recurrencias.</p>
   <div className="flex gap-4"><button type="button" disabled={busy||!name.trim()} onClick={()=>{const next=services.slice();next[index]=name.trim();void commit(next)}}>Guardar</button><button type="button" onClick={()=>edit(undefined)}>Cancelar</button></div>
  </div>}
 </section>;
}
