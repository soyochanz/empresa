import React from 'react';
import type { ClientContact } from '../types';

export default function ExpenseClientField({contacts,value,onChange}:{
 contacts:ClientContact[];value?:string;onChange:(id:string)=>void
}){
 const clients=contacts.filter(c=>c.status==='Client'||c.isReferred||c.id===value)
  .sort((a,b)=>(a.company||a.name||'').localeCompare(b.company||b.name||'','es'));
 return <label className="grid gap-1 text-xs">Cliente asociado al gasto (opcional)
  <select className="w-full rounded-xl border border-slate-400/30 bg-transparent px-3 py-2" value={value||''} onChange={e=>onChange(e.target.value)}>
   <option value="">Gasto general</option>
   {value&&!clients.some(c=>c.id===value)&&<option value={value}>Cliente archivado</option>}
   {clients.map(c=><option key={c.id} value={c.id}>{c.company||c.name}</option>)}
  </select>
 </label>;
}
