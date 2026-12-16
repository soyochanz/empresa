import type { Request, Response, NextFunction } from 'express';

// Only serve opaque public snapshots. Never forward cookies, query strings or credentials.
export async function designPreview(req: Request, res: Response, next: NextFunction) {
  if (!/^\/diseno(?:\/|$)/.test(req.path)) return next();
  res.set({
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Referrer-Policy': 'no-referrer',
    'X-Althera-Design': '1',
    'Content-Security-Policy': "sandbox allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"
  });
  const id = /^\/diseno\/([a-f0-9]{64})\/?$/.exec(req.path)?.[1];
  if (!id || !['GET','HEAD'].includes(req.method)) return res.status(404).type('text').send('Enlace no disponible.');
  try {
    const response = await fetch('https://althera-reformas.altherasolutions.chatgpt.site/v/' + id, {
      redirect: 'error', signal: AbortSignal.timeout(18000), headers: {Accept:'text/html'}
    });
    if (response.status === 404) return res.status(404).type('text').send('Enlace no disponible.');
    if (!response.ok || !response.headers.get('content-type')?.startsWith('text/html')) throw Error();
    const html = await response.text();
    if (!html.includes('window.shared19=') || html.length > 16000000) throw Error();
    return res.type('html').send(html);
  } catch {
    return res.status(502).type('text').send('No se pudo abrir el diseño. Vuelve a intentarlo en unos instantes.');
  }
}
