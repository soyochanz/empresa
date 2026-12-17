import {accountingScreens} from '../utils/staffAccess';
import { useEffect, useRef, useState } from 'react';
import { LayoutDashboard, UsersRound, CalendarDays, Receipt, FolderKanban, BriefcaseBusiness, ChevronDown, Building2, PhoneCall, Megaphone, Code2, Utensils, ScrollText, Mail, NotebookPen, ExternalLink, Home, LogOut, Grid2X2 } from 'lucide-react';
import type { Screen } from '../types';

const primary = [
 {screen:'dashboard',label:'Resumen',icon:LayoutDashboard},
 {screen:'crm',label:'Clientes',icon:UsersRound},
 {screen:'calendar',label:'Agenda',icon:CalendarDays},
 {screen:'finanzas',label:'Finanzas',icon:Receipt},
 {screen:'projects',label:'Proyectos',icon:FolderKanban},
 {screen:'comerciales_admin',label:'Equipo comercial',icon:BriefcaseBusiness},
] as const;
const secondary = [
 {screen:'departamentos',label:'Departamentos',icon:Building2},
 {screen:'cold_calling',label:'Cold Calling',icon:PhoneCall},
 {screen:'marketing',label:'Marketing',icon:Megaphone},
 {screen:'developer_hub',label:'Dev Section',icon:Code2},
 {screen:'bites',label:'Bites',icon:Utensils},
 {screen:'activity_log',label:'Registro de actividad',icon:ScrollText},
 {screen:'contactos',label:'Contactos web',icon:Mail},
 {screen:'notes',label:'Notas internas',icon:NotebookPen},
] as const;
const tools = [
 ['InstaRemoveAI','https://instaremoveai.com/','/instaremove-logo-transparent.png'],
 ['Meta Ads','https://adsmanager.facebook.com/','/tools/meta.svg'],
 ['Google Ads','https://ads.google.com/home/','/tools/googleads.svg'],
 ['Search Console','https://search.google.com/search-console/','/tools/googlesearchconsole.svg'],
 ['Analytics','https://analytics.google.com/','/tools/googleanalytics.svg'],
 ['Make','https://www.make.com/en/login','/tools/make.svg'],
 ['Render','https://dashboard.render.com/','/tools/render.svg'],
];
export default function WorkspaceNavigation({currentScreen,onNavigate,onLogout,accountingStaff=false}:{accountingStaff?:boolean;currentScreen:Screen;onNavigate:(screen:Screen,transition:'none')=>void;onLogout:()=>void}) {
 const [open,setOpen]=useState<'more'|'tools'|null>(null);
 const root=useRef<HTMLElement>(null);
 useEffect(()=>{setOpen(null);},[currentScreen]);
 useEffect(()=>{
  const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(null);};
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&open){root.current?.querySelector<HTMLButtonElement>(`[aria-controls="workspace-${open}"]`)?.focus();setOpen(null);}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
 },[open]);
 const go=(screen:Screen)=>{onNavigate(screen,'none');setOpen(null);};
 return <nav ref={root} className="workspace-navigation" aria-label="Navegación del espacio de trabajo">
  <div className="workspace-primary">{primary.filter(item=>!accountingStaff||accountingScreens.has(item.screen)).map(({screen,label,icon:Icon})=><button key={screen} onClick={()=>go(screen)} aria-current={currentScreen===screen?'page':undefined}><Icon size={16}/>{label}</button>)}
  <div className="workspace-menu-anchor"><button aria-expanded={open==='more'} aria-controls="workspace-more" onClick={()=>setOpen(open==='more'?null:'more')} data-active={secondary.some(item=>item.screen===currentScreen)}><Grid2X2 size={16}/>Más<ChevronDown size={13}/></button>
   {open==='more'&&<div id="workspace-more" className="workspace-dropdown"><p>Todo tu espacio</p>{secondary.filter(item=>!accountingStaff||accountingScreens.has(item.screen)).map(({screen,label,icon:Icon})=><button key={screen} onClick={()=>go(screen)} aria-current={currentScreen===screen?'page':undefined}><Icon size={16}/>{label}</button>)}<div className="workspace-menu-divider"/><button onClick={()=>go('landing')}><Home size={16}/>Abrir web</button><button onClick={onLogout}><LogOut size={16}/>Cerrar sesión</button></div>}
  </div></div>
  {!accountingStaff && <div className="workspace-menu-anchor"><button aria-expanded={open==='tools'} aria-controls="workspace-tools" onClick={()=>setOpen(open==='tools'?null:'tools')}><Grid2X2 size={16}/>Herramientas<ChevronDown size={13}/></button>
  {open==='tools'&&<div id="workspace-tools" className="workspace-dropdown workspace-tools"><p>Herramientas conectadas</p>{tools.map(([name,href,logo])=><a key={name} href={href} target="_blank" rel="noopener noreferrer"><img src={logo} alt=""/>{name}<ExternalLink size={12}/></a>)}<button onClick={()=>go('bites')}><Utensils size={16}/>Bites</button><button onClick={()=>go('marketing')}><Megaphone size={16}/>Growth</button></div>}
  </div>}
 </nav>;
}
