import {useEffect, useState} from 'react';
import {ArrowDown, ArrowUp, BookOpen, ChevronLeft, ChevronRight, Pencil, Plus, Trash2} from 'lucide-react';
import type {ClientContact} from '../types';
import {addDays,bookToday,moveItem,occurrence,tick,tones,type Book,type BookItem} from '../utils/devBook';
import './devBook.css';

const stages = {backlog:'Por empezar',design:'Diseño',development:'Desarrollo',testing:'Pruebas',deployed:'Publicada',completed:'Entregada',maintenance:'Mantenimiento',blocked:'Bloqueada'};
const dayLabel = (date:string,weekday=false) => new Date(date+'T12:00:00Z').toLocaleDateString('es-ES',{
 timeZone:'UTC',weekday:weekday?'long':undefined,day:'numeric',month:'short',year:'numeric'
});
function schedule(item:BookItem){
 if(item.repeat==='once')return dayLabel(item.date);
 if(item.repeat==='daily')return 'Cada día';
 return 'Cada '+new Date(item.date+'T12:00:00Z').toLocaleDateString('es-ES',{weekday:'long',timeZone:'UTC'});
}

export default function DevBook({client,onSave}:{client:ClientContact;onSave?:(id:string,book:Book)=>Promise<void>}) {
 const book:Book=client.devBook??{items:[],summary:'',stage:client.devStatus||'backlog'};
 const [today,setToday]=useState(bookToday);
 const [selected,select]=useState('');
 const day=selected||today;
 const [editor,edit]=useState<BookItem|null>(null);
 const [info,setInfo]=useState<{summary:string;stage:string}|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [remove,setRemove]=useState('');
 useEffect(()=>{
  const refresh=()=>setToday(bookToday());
  const timer=window.setInterval(refresh,30000);
  window.addEventListener('focus',refresh);
  return ()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);};
 },[]);
 const due=book.items.filter(item=>occurrence(item,day));
 const done=due.filter(item=>item.completed.includes(occurrence(item,day)!)).length;
 const locked=busy||!onSave;
 async function save(next:Book){
  if(!onSave||busy)return;
  setBusy(true);setError('');
  try{
   await onSave(client.id,next);
   edit(null);setInfo(null);setRemove('');
  }catch{setError('No se pudo guardar el cambio. Inténtalo de nuevo.');}
  finally{setBusy(false);}
 }
 function start(kind:BookItem['kind']){
  edit({kind,id:crypto.randomUUID(),text:'',tone:kind==='note'?'Ámbar':'Violeta',emoji:kind==='note'?'💡':'🎯',date:day,repeat:'once',completed:[]});
  setRemove('');
 }
 const put=(item:BookItem)=>{
  const exists=book.items.some(i=>i.id===item.id);
  const next={...item,text:item.text.trim()};
  void save({...book,items:exists?book.items.map(i=>i.id===item.id?next:i):[...book.items,next]});
 };
 const actionDisabled=locked||!!editor||!!info;
 return <div className="dev-book" aria-label="Dev Book" role="region">
  <header>
   <BookOpen size={20}/><h4>Dev Book</h4>
   <span className="db-stage" data-stage={book.stage}>{stages[book.stage as keyof typeof stages]}</span>
   <button type="button" disabled={actionDisabled} onClick={()=>setInfo({stage:book.stage,summary:book.summary})} aria-label="Editar estado y descripción de la web"><Pencil size={15}/></button>
  </header>
  <div className="db-site">
   <b>{client.customWebsiteUrl||client.website||client.company||client.name}</b>
   {client.devAssignedTo&&<span>Responsable · {client.devAssignedTo}</span>}
   {client.devDeadline&&<span>Entrega · {client.devDeadline.slice(0,10)}</span>}
   {client.devTechStack?.map(tech=><span key={tech}>{tech}</span>)}
  </div>
  {info ? <div className="db-editor">
   <label>Fase del proyecto<select value={info.stage} onChange={e=>setInfo({...info,stage:e.target.value})}>{Object.entries(stages).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
   <label>Descripción interna de la web<textarea rows={3} value={info.summary} onChange={e=>setInfo({...info,summary:e.target.value})}/></label>
   <div className="db-actions"><button type="button" disabled={busy} onClick={()=>setInfo(null)}>Cancelar</button><button type="button" className="db-primary" disabled={locked} onClick={()=>save({...book,...info})}>Guardar</button></div>
  </div> : book.summary && <p className="db-copy">{book.summary}</p>}
  <div className="db-date">
   <button type="button" aria-label="Día anterior" onClick={()=>select(addDays(day,-1))}><ChevronLeft size={16}/></button>
   <label>{dayLabel(day,true)}<input type="date" aria-label="Fecha de las tareas" value={day} onChange={e=>select(e.target.value)}/></label>
   <button type="button" aria-label="Día siguiente" onClick={()=>select(addDays(day,1))}><ChevronRight size={16}/></button>
   <button type="button" onClick={()=>select('')}>Hoy</button>
  </div>
  <div className="db-progress"><span>{done} de {due.length} tareas hechas</span><progress value={done} max={due.length||1}/></div>
  <div className="db-actions">
   <button type="button" className="db-primary" disabled={actionDisabled} onClick={()=>start('task')}><Plus size={15}/> Tarea</button>
   <button type="button" disabled={actionDisabled} onClick={()=>start('note')}><Plus size={15}/> Nota interna</button>
   {busy&&<span role="status">Guardando…</span>}
  </div>
  {error&&<p role="alert">{error}</p>}
  {editor&&<div className="db-editor">
   <label>{editor.kind==='task'?'Tarea':'Nota interna'}<textarea autoFocus rows={2} placeholder={editor.kind==='task'?'Revisar datos de Search Console':'Decisiones, bloqueos y próximos pasos…'} value={editor.text} onChange={e=>edit({...editor,text:e.target.value})}/></label>
   <div className="db-fields">
    {editor.kind==='task'&&<>
     <label>Fecha de inicio<input type="date" value={editor.date} onChange={e=>edit({...editor,date:e.target.value})}/></label>
     <label>Repetición<select value={editor.repeat} onChange={e=>edit({...editor,repeat:e.target.value as BookItem['repeat']})}>
      <option value="once">Una vez</option><option value="daily">Cada día</option>
      <option value="weekly">{editor.date?schedule({...editor,repeat:'weekly'}):'Cada semana'}</option>
     </select></label>
    </>}
    <label>Emoji<input className="db-emoji" maxLength={12} value={editor.emoji} onChange={e=>edit({...editor,emoji:e.target.value})}/></label>
    <label>Color<select value={editor.tone} onChange={e=>edit({...editor,tone:e.target.value as BookItem['tone']})}>{tones.map(t=><option key={t}>{t}</option>)}</select></label>
   </div>
   <div className="db-actions">
    <button type="button" disabled={busy} onClick={()=>edit(null)}>Cancelar</button>
    <button type="button" className="db-primary" disabled={locked||!editor.text.trim()||!editor.date} onClick={()=>put(editor)}>Guardar</button>
   </div>
  </div>}
  {!book.items.length&&!editor&&<p className="db-empty">Añade una tarea con fecha o deja una nota para el equipo.</p>}
  {book.items.map((item,index)=>{
   const key=occurrence(item,day);
   const checked=!!key&&item.completed.includes(key);
   const isTask=item.kind==='task';
   return <div key={item.id} className="db-item" data-tone={item.tone}>
    {isTask&&<input type="checkbox" aria-label={item.text} disabled={actionDisabled||!key||day>today} checked={checked} onChange={()=>put(tick(item,day))}/>}
    <div className="db-content">
     <small>{isTask?schedule(item)+' · '+(checked?'Hecha':!key||day>today?'Programada':key<today?'Atrasada':'Pendiente'):'Nota interna'}</small>
     <p className="db-copy" style={{textDecoration:checked?'line-through':undefined}}>{item.emoji} {item.text}</p>
    </div>
    <div className="db-tools">
     {([-1,1] as const).map(step=><button key={step} type="button" title={step<0?'Subir':'Bajar'} disabled={actionDisabled||!book.items[index+step]} onClick={()=>save({...book,items:moveItem(book.items,item.id,step)})}>{step<0?<ArrowUp size={15}/>:<ArrowDown size={15}/>}</button>)}
     <button type="button" title="Editar" disabled={actionDisabled} onClick={()=>{setRemove('');edit(item);}}><Pencil size={14}/></button>
     <button type="button" title="Eliminar" disabled={actionDisabled} onClick={()=>setRemove(item.id)}><Trash2 size={14}/></button>
    </div>
    {remove===item.id&&<div className="db-actions db-confirm">
     <span>{isTask&&item.repeat!=='once'?'¿Eliminar toda la serie y su historial?':'¿Eliminar este elemento?'}</span>
     <button type="button" disabled={busy} onClick={()=>setRemove('')}>Cancelar</button>
     <button type="button" disabled={actionDisabled} onClick={()=>save({...book,items:book.items.filter(i=>i.id!==item.id)})}>Eliminar</button>
    </div>}
   </div>;
  })}
 </div>;
}
