import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Monitor, Smartphone, RotateCw } from 'lucide-react';

/** Edge-to-edge presentation for independently generated links. */
export default function BrandedPreview({url,name}:{url:string;name:string}) {
  const [mobile,setMobile]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const [loaded,setLoaded]=useState(false);
  const [slow,setSlow]=useState(false);
  // WebKit can collapse percentage-height frames inside a fixed grid. Give the
  // browsing context an explicit viewport height, including Safari's toolbar.
  const [height,setHeight]=useState(()=>window.visualViewport?.height || window.innerHeight);
  useLayoutEffect(()=>{
    const resize=()=>setHeight(window.visualViewport?.height || window.innerHeight);
    window.addEventListener('resize',resize);
    window.visualViewport?.addEventListener('resize',resize);
    return()=>{
      window.removeEventListener('resize',resize);
      window.visualViewport?.removeEventListener('resize',resize);
    };
  },[]);
  useEffect(()=>{
    if(loaded)return;
    const timer=window.setTimeout(()=>setSlow(true),15000);
    return()=>window.clearTimeout(timer);
  },[loaded,attempt]);
  function retry(){setLoaded(false);setSlow(false);setAttempt(value=>value+1);}
  const target=new URL(url);
  const localLanding=target.origin===location.origin&&/^\/(es|en)?\/?$/.test(target.pathname)&&!target.search;
  useEffect(()=>{
    const overflow=document.body.style.overflow;
    const title=document.title;
    document.body.style.overflow='hidden';
    document.title=`${name} | Althera`;
    return()=>{document.body.style.overflow=overflow;document.title=title;};
  },[name]);
  return <main className={`wo-branded-preview${mobile?' is-mobile':''}`} aria-label={name} style={{height}}>
    <div className="wo-branded-device"><iframe key={`${url}:${attempt}`} title={name} src={url} loading="eager" onLoad={()=>setLoaded(true)} onError={()=>setSlow(true)} sandbox={`allow-scripts allow-forms${localLanding||target.origin!==location.origin?' allow-same-origin':''}`} referrerPolicy="no-referrer"/></div>
    {!loaded&&<div className="wo-branded-progress" role="status"><span>{slow?'La web está tardando en responder.':`Cargando ${name}…`}</span>{slow&&<button onClick={retry}><RotateCw size={16}/>Reintentar</button>}</div>}
    <button className="wo-branded-toggle" type="button" aria-pressed={mobile} onClick={()=>setMobile(!mobile)} aria-label={mobile?'Ver vista normal':'Ver mockup móvil'}>{mobile?<Monitor size={19}/>:<Smartphone size={19}/>}<span>{mobile?'Vista normal':'Vista móvil'}</span></button>
  </main>;
}
