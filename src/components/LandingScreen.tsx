import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, useMotionValue, useSpring } from 'motion/react';
import { ArrowUpRight, ArrowRight, Check, Globe2, Menu, X, Search, Target, Code2, Sparkles, Instagram } from 'lucide-react';
import { InquiryMessage, PartnerCompany, Screen } from '../types';
import { trackWebsiteEvent } from '../utils/webAnalytics';
import { CONSENT_EVENT, getWebsiteConsent } from '../utils/websiteConsent';
import { landingCopy } from './landing/content';
import { company, legalContent, legalPageIds, LegalPageId } from './landing/legalContent';
import { usePublicLanguage } from './landing/usePublicLanguage';
import CookiePreferences, { OPEN_COOKIE_PREFERENCES } from './landing/CookiePreferences';
import './LandingScreen.css';
import './landing/LandingReference.css';
import GrowthChart from './landing/GrowthChart';
import SearchStory from './landing/SearchStory';
import LanguageSelector from './landing/LanguageSelector';
import { featuredProjects } from './landing/featuredProjects';

interface LandingScreenProps {
  onNavigate: (target: Screen, transition: 'none' | 'push' | 'push_back') => void;
  projects?: any[];
  partners?: PartnerCompany[];
}
const serviceIcons = [Globe2, Search, Target, Instagram, Code2, Sparkles];
function safeUrl(value?: string) {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value.startsWith('/') || /^https?:\/\//i.test(value) ? value : `https://${value}`, window.location.origin);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined;
  } catch { return undefined; }
}
function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number; key?: string }) {
  const reduced = useReducedMotion();
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 64, scale: .96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: false, amount: .25, margin: '0px 0px -40px 0px' }} transition={{ duration: .8, delay, ease: [.22, 1, .36, 1] }}>{children}</motion.div>;
}
function BrowserProject({ title, url, image, caption }: { title: string; url?: string; image?: string; caption?: string }) {
  const href = safeUrl(url);
  const address = href ? new URL(href).host + (new URL(href).pathname === '/' ? '' : new URL(href).pathname) : 'Althera Solutions';
  return <article className="lp-browser-project"><h3>{title}</h3><div className="lp-browser-frame"><div className="lp-browser-bar"><span className="lp-browser-dots" aria-hidden="true"><i /><i /><i /></span>{href ? <a href={href} target="_blank" rel="noopener noreferrer">{address}<ArrowUpRight size={14} /></a> : <span>{address}</span>}</div>{href ? <a className="lp-browser-screen" href={href} target="_blank" rel="noopener noreferrer" aria-label={title}>{image ? <img src={image} alt={title} loading="lazy" width="1200" height="800" /> : <span>{title}</span>}</a> : <div className="lp-browser-screen">{image ? <img src={image} alt={title} loading="lazy" width="1200" height="800" /> : <span>{title}</span>}</div>}</div>{caption && <small className="lp-image-caption">{caption}</small>}</article>;
}
function Brand() {
  return <><img src="/althera-logo-transparent.png" width="44" height="48" alt="" /><span>althera<small>SOLUTIONS</small></span></>;
}
export default function LandingScreen({ onNavigate, projects = [], partners = [] }: LandingScreenProps) {
  const language = usePublicLanguage();
  const t = landingCopy[language];
  const lastSegment = window.location.pathname.replace(/\/$/, '').split('/').pop() as LegalPageId;
  const legalPage = legalPageIds.includes(lastSegment) ? lastSegment : null;
  const home = `/${language}`;
  const section = (id: string) => legalPage ? `${home}#${id}` : `#${id}`;
  const [menuOpen, setMenuOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [interest, setInterest] = useState(0);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const hero = useRef<HTMLElement>(null);
  // The page scroll source also exists on legal routes, where there is no hero.
  const { scrollY } = useScroll();
  const reduced = useReducedMotion();
  const heroY = useTransform(scrollY, [0, 900], [0, 140]);
  const heroRotate = useTransform(scrollY, [0, 900], [0, -9]);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const tiltX = useSpring(pointerY, { stiffness: 65, damping: 22 });
  const tiltY = useSpring(pointerX, { stiffness: 65, damping: 22 });
  const [headerCompact, setHeaderCompact] = useState(() => window.scrollY > 40);
  useMotionValueEvent(scrollY, 'change', value => setHeaderCompact(value > 40));
  const pageTracked = useRef(false);
  useEffect(() => {
    const track = () => {
      if (!getWebsiteConsent()?.analytics) { pageTracked.current = false; trackWebsiteEvent('page_view'); return; }
      if (!pageTracked.current) { trackWebsiteEvent('page_view'); pageTracked.current = true; }
    };
    track(); window.addEventListener(CONSENT_EVENT, track);
    return () => window.removeEventListener(CONSENT_EVENT, track);
  }, []);
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);
  useEffect(() => {
    if (legalPage) document.title = `${t.legal[legalPageIds.indexOf(legalPage)]} — Althera Solutions`;
  }, [legalPage, language, t]);
  const submitInquiry = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim() || !privacyAccepted || sending) return;
    setSending(true); setError(false);
    const timestamp = new Date().toISOString();
    const inquiry: InquiryMessage = {
      id: `inq_${crypto.randomUUID()}`, name: name.trim(), email: email.trim(),
      message: `[${t.interests[interest]}] ${message.trim()}\n\n[Privacy consent: 2026-10-12; accepted: ${timestamp}; language: ${language}]`,
      archived: false, created_at: timestamp,
    };
    try {
      const { db } = await import('../supabaseClient');
      await db.insertInquiry(inquiry);
      trackWebsiteEvent('contact_intent');
      setSent(true); setName(''); setEmail(''); setMessage(''); setPrivacyAccepted(false);
    } catch { setError(true); }
    finally { setSending(false); }
  };
  const openPreferences = () => window.dispatchEvent(new Event(OPEN_COOKIE_PREFERENCES));
  return <div className="althera-landing landing-v3 landing-reference">
    <div className="lp-ambient" aria-hidden="true"><div className="lp-ambient-glow" />{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 7) % 100}%`, top: `${(i * 23 + 11) % 100}%`, animationDelay: `${-i * 1.7}s`, animationDuration: `${18 + i % 7 * 3}s` }} />)}</div>
    <a className="lp-skip" href="#contenido">{t.skip}</a>
    <header className={`lp-header${headerCompact ? ' is-compact' : ' is-expanded'}`}><div className="lp-container lp-header-inner">
      <a className="lp-brand" href={legalPage ? home : '#inicio'} aria-label="Althera Solutions"><Brand /></a>
      <nav className="lp-nav" aria-label={language === 'es' ? 'Navegación principal' : 'Main navigation'}>
        {['servicios', 'proyectos', 'nosotros'].map((id, index) => <a key={id} href={section(id)}>{t.nav[index]}</a>)}
      </nav>
      <LanguageSelector language={language} legalPage={legalPage} />
      <a className="lp-button lp-header-cta" href={section('contacto')}>{t.talk}<ArrowUpRight size={16} /></a>
      <button className="lp-menu-toggle" aria-label={menuOpen ? t.close : t.menu} aria-expanded={menuOpen} aria-controls="lp-mobile-nav" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
    </div>{menuOpen && <nav id="lp-mobile-nav" className="lp-mobile-nav" aria-label={t.menu}>{['servicios', 'proyectos', 'nosotros', 'contacto'].map((id, index) => <a key={id} href={section(id)} onClick={() => setMenuOpen(false)}>{[...t.nav, t.talk][index]}<ArrowUpRight size={18} /></a>)}</nav>}</header>

    {legalPage ? <main id="contenido" className="lp-legal lp-container">
      <a className="lp-text-link" href={home}>← {t.back}</a>
      <p className="lp-eyebrow">ALTHERA SOLUTIONS - F.Z.C</p>
      <h1>{t.legal[legalPageIds.indexOf(legalPage)]}</h1><p className="lp-muted">{t.updated}</p>
      <nav className="lp-legal-nav" aria-label={language === 'es' ? 'Páginas legales' : 'Legal pages'}>{legalPageIds.map((id, index) => <a key={id} href={`/${language}/${id}`} aria-current={id === legalPage ? 'page' : undefined}>{t.legal[index]}</a>)}</nav>
      {legalContent[language][legalPage].map(item => <section key={item.title}><h2>{item.title}</h2><p>{item.text}</p></section>)}
      {legalPage === 'cookies' && <button className="lp-button" onClick={openPreferences}>{t.preferences}</button>}
    </main> : <main id="contenido">
      <section id="inicio" ref={hero} className="lp-hero lp-container" onPointerMove={event => { if (reduced || event.pointerType !== "mouse") return; const bounds = event.currentTarget.getBoundingClientRect(); pointerX.set(((event.clientX - bounds.left) / bounds.width - .5) * 16); pointerY.set(-((event.clientY - bounds.top) / bounds.height - .5) * 12); }} onPointerLeave={() => {pointerX.set(0);pointerY.set(0);}}>
        <div className="lp-hero-depth" aria-hidden="true"><i /><i /><i /></div>
        <Reveal className="lp-hero-copy"><h1>{t.hero[0]}<br />{t.hero[1]}<br /><em>{t.hero[2]}</em></h1><p className="lp-intro">{t.intro}</p><div className="lp-actions"><a className="lp-button" href="#contacto">{t.cta}<ArrowUpRight size={18} /></a><a className="lp-text-link" href="#proyectos">{t.explore}<ArrowRight size={16} /></a></div></Reveal>
        <motion.div className="lp-hero-visual" aria-hidden="true" style={{ y: reduced ? 0 : heroY, rotate: reduced ? 0 : heroRotate }}><div className="lp-hero-orbit lp-hero-orbit-one" /><div className="lp-hero-orbit lp-hero-orbit-two" /><div className="lp-mark-grid" /><motion.div className="lp-hero-monogram" style={{ rotateX: reduced ? 0 : tiltX, rotateY: reduced ? 0 : tiltY }}><div className="lp-digital-mark" /><img className="lp-monogram-metal" src="/althera-logo-transparent.png" width="1280" height="1280" alt="" /></motion.div><div className="lp-mark-caption"><span>ALTHERA / DIGITAL STUDIO</span><span>DESIGN · BUILD · GROW ↗</span></div></motion.div>
      </section>
      <section className="lp-ecosystem"><div className="lp-container"><div className="lp-brand-strip"><a href="#bites"><img src="/bites-logo.png" alt="Bites" width="100" height="64" /></a><a href="https://instaremoveai.com/" target="_blank" rel="noopener noreferrer"><img className="lp-instaremove-logo" src="/instaremove-logo-transparent.png" alt="InstaRemoveAI" width="2172" height="724" /><ArrowUpRight size={16} /></a><a href="https://apps.apple.com/es/app/kapsely/id6759984193" target="_blank" rel="noopener noreferrer"><img className="lp-kapsely-strip" src="/landing/kapsely-capsule-transparent.png" alt="" width="36" height="36" />Kapsely<ArrowUpRight size={16} /></a><a href="#contacto"><img className="lp-growth-logo" src="/althera-logo-transparent.png" alt="" width="44" height="48" />Growth<ArrowUpRight size={16} /></a></div></div></section>
      <SearchStory language={language} />
      <section id="nosotros" className="lp-section lp-container lp-about">
        <Reveal className="lp-about-visual"><img src="/landing/generated/bellablack-devices.webp" alt={language === 'es' ? 'Web real de Bellablack en ordenador y móvil' : 'Actual Bellablack website on a laptop and phone'} width="1536" height="1024" loading="lazy" /><a className="lp-mockup-link" href="https://www.pizzeriabellablack.com/" target="_blank" rel="noopener noreferrer">pizzeriabellablack.com<ArrowUpRight size={15} /></a></Reveal>
        <Reveal><h2>{t.aboutTitle[0]}<br /><em>{t.aboutTitle[1]}</em></h2><ul className="lp-about-points">{t.aboutPoints.map(point => <li key={point}><Check size={16} />{point}</li>)}</ul><a className="lp-text-link" href="#contacto">{t.talk}<ArrowUpRight size={18} /></a></Reveal>
      </section>
      <section id="servicios" className="lp-section lp-services-section"><div className="lp-container"><Reveal className="lp-heading-centered"><h2>{t.servicesTitle[0]}<br /><em>{t.servicesTitle[1]}</em></h2></Reveal><div className="lp-services-grid">{t.services.map(([title, text], index) => { const Icon = serviceIcons[index]; return <Reveal key={title} delay={(index % 3) * .09}><article className={`lp-service${index === 2 ? ' lp-service-featured' : ''}`}><span className="lp-service-icon"><Icon size={29} strokeWidth={1.3} /></span><h3>{title}</h3><p>{text}</p><a href="#contacto" onClick={() => setInterest(Math.min(index, 4))} aria-label={`${t.serviceLink}: ${title}`}>{t.serviceLink}<ArrowRight size={15} /></a></article></Reveal>; })}</div></div></section>
      <section id="identidad" className="lp-identity lp-section">
        <div className="lp-container lp-identity-grid">
          <Reveal className="lp-identity-copy">
            <h2>{language === 'es' ? 'Que te vean.' : 'Be seen.'}<br /><em>{language === 'es' ? 'Que te recuerden.' : 'Be remembered.'}</em></h2>
            <p>{language === 'es' ? 'Damos a tu marca una identidad online que se reconoce, conecta y deja huella.' : 'We give your brand an online identity that stands out, connects and stays with people.'}</p>
            <div className="lp-identity-tags"><span>{language === 'es' ? 'Identidad' : 'Identity'}</span><span>{language === 'es' ? 'Diseño' : 'Design'}</span><span>{language === 'es' ? 'Contenido' : 'Content'}</span></div>
            <a href="#contacto" className="lp-button">{language === 'es' ? 'Dale identidad a mi marca' : 'Build my brand identity'}<ArrowUpRight size={18} /></a>
          </Reveal>
          <Reveal className="lp-identity-art">
            <div className="lp-identity-halo" aria-hidden="true" />
            <span className="lp-identity-outline" aria-hidden="true">{language === 'es' ? 'ÚNICA.' : 'UNIQUE.'}</span>
            <img src="/landing/brand-identity.png" alt={language === 'es' ? 'Composición creativa de una modelo saliendo de un móvil con un producto de marca' : 'Creative composition of a model stepping out of a phone with a branded product'} width="942" height="1672" loading="lazy" />
            <span className="lp-identity-signature" aria-hidden="true">made to stand out ↗</span>
          </Reveal>
        </div>
      </section>
      <section id="proyectos" className="lp-section lp-container">
        <Reveal className="lp-heading-row"><div><h2>{t.workTitle[0]}<br /><em>{t.workTitle[1]}</em></h2></div><a className="lp-text-link" href="#contacto">{t.cta}<ArrowUpRight size={18} /></a></Reveal>
        <div className="lp-real-projects"><div className="lp-project-showcase">{featuredProjects.map((project, index) => <Reveal key={project.url} className="lp-project-reveal" delay={(index % 2) * .1}><BrowserProject title={project.title} url={project.url} image={project.image} /></Reveal>)}</div></div>
        {partners.length > 0 && <div className="lp-partners">{partners.map(partner => <img key={partner.id} src={partner.logoUrl} alt={partner.name} width="120" height="60" loading="lazy" />)}</div>}
      </section>
      <div id="bites"><GrowthChart language={language} onBites={() => setInterest(5)} /></div>
      <section id="contacto" className="lp-contact lp-section"><div className="lp-container lp-contact-grid"><Reveal><h2>{t.contactTitle[0]}<br /><em>{t.contactTitle[1]}</em></h2><a className="lp-contact-email" href={`mailto:${company.email}`}>{company.email}<ArrowUpRight size={18} /></a></Reveal><Reveal>{sent ? <div className="lp-success" role="status"><Check size={32} /><h3>{t.success}</h3><p>{t.successText}</p><button className="lp-text-link" onClick={() => setSent(false)}>{t.again}<ArrowRight size={18} /></button></div> : <form className="lp-form" onSubmit={submitInquiry}><div className="lp-form-row"><label>{t.name}<input required maxLength={150} autoComplete="name" value={name} onChange={event => setName(event.target.value)} /></label><label>{t.email}<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label></div><label>{t.interest}<select value={interest} onChange={event => setInterest(Number(event.target.value))}>{t.interests.map((item, index) => <option value={index} key={item}>{item}</option>)}</select></label><label>{t.message}<textarea required rows={3} maxLength={5000} value={message} onChange={event => setMessage(event.target.value)} placeholder={t.messagePlaceholder} /></label><label className="lp-privacy-check"><input required type="checkbox" checked={privacyAccepted} onChange={event => setPrivacyAccepted(event.target.checked)} /><span>{t.privacyAccept} <a href={`/${language}/privacy`} target="_blank" rel="noopener noreferrer">{t.privacyLink}</a></span></label>{error && <p className="lp-form-error" role="alert">{t.error}</p>}<button className="lp-button" disabled={sending}>{sending ? t.sending : t.submit}<ArrowUpRight size={18} /></button></form>}</Reveal></div></section>
    </main>}
    <footer className="lp-footer"><div className="lp-footer-waves" aria-hidden="true" /><div className="lp-container"><div className="lp-footer-wordmark" aria-hidden="true">althera<span>®</span></div><div className="lp-footer-top"><div><a className="lp-brand" href={legalPage ? home : '#inicio'} aria-label="Althera Solutions"><Brand /></a><p>{t.footerLine}</p></div><nav aria-label={language === 'es' ? 'Información legal' : 'Legal information'}>{legalPageIds.map((id, index) => <a key={id} href={`/${language}/${id}`}>{t.legal[index]}</a>)}<a href="/webs">{language === 'es' ? 'Planes web' : 'Website plans'}</a><button onClick={openPreferences}>{t.preferences}</button></nav></div><div className="lp-footer-bottom"><p>© {new Date().getFullYear()} {company.name}<br />{language === 'es' ? 'Licencia y registro' : 'Licence & registration'} {company.license}<br />{company.address}</p><div><a href={`mailto:${company.email}`}>{company.email}</a><button onClick={() => onNavigate('portal', 'push')}>{t.private}<ArrowUpRight size={15} /></button></div></div></div></footer>
    <CookiePreferences t={t} language={language} />
  </div>;
}
