import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { saveLanguagePreference } from './usePublicLanguage';

function Flag({ language }: { language: 'es' | 'en' }) {
  return language === 'es' ? <svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#aa151b"/><path d="M0 5h30v10H0z" fill="#f1bf00"/><path d="M8 8h4v4c0 2-4 2-4 0z" fill="#aa151b"/><path d="M8 8h2v2H8zm2 2h2v2h-2z" fill="#eee4cc"/><path d="M7 8v6m6-6v6" stroke="#eee4cc" strokeWidth="1"/><path d="M8 7h4" stroke="#bd8c2c" strokeWidth="2"/></svg> : <svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#012169"/><path d="m0 0 30 20m0-20L0 20" stroke="white" strokeWidth="4"/><path d="m0 0 30 20m0-20L0 20" stroke="#c8102e" strokeWidth="1.5"/><path d="M15 0v20M0 10h30" stroke="white" strokeWidth="7"/><path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="4"/></svg>;
}
export default function LanguageSelector({language, legalPage}: {language:'es'|'en';legalPage:string|null}) {
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&open){setOpen(false);trigger.current?.focus();}};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
  },[open]);
  return <div className="lp-locale" ref={root}>
    <button type="button" ref={trigger} className="lp-locale-trigger" aria-label={language==='es'?'Seleccionar idioma':'Select language'} aria-expanded={open} aria-controls="lp-locale-options" onClick={()=>setOpen(!open)}><Flag language={language}/><span>{language==='es'?'Español':'English'}</span><ChevronDown size={13}/></button>
    {open&&<nav id="lp-locale-options" className="lp-locale-options" aria-label={language==='es'?'Idioma':'Language'}>{(['es','en'] as const).map(lang=><a key={lang} href={`/${lang}${legalPage?`/${legalPage}`:''}`} lang={lang} aria-current={lang===language?'true':undefined} onClick={()=>{saveLanguagePreference(lang);setOpen(false);}}><Flag language={lang}/><span>{lang==='es'?'Español':'English'}</span>{lang===language&&<Check size={14}/>}</a>)}</nav>}
  </div>;
}
