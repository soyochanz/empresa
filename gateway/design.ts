import type { Request, Response, NextFunction } from 'express';

// Only serve opaque public snapshots. Never forward cookies, query strings or credentials.
export async function designPreview(req: Request, res: Response, next: NextFunction) {
  if (!/^\/diseno(?:\/|$)/.test(req.path)) return next();
  res.set({
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Referrer-Policy': 'no-referrer',
    'X-Althera-Design': '1',
    'Content-Security-Policy': "sandbox allow-scripts allow-forms allow-downloads allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src https://altherasolutions.com/diseno/; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"
  });
  const capture = /^\/diseno\/([a-f0-9]{64})\/contacto$/.exec(req.path)?.[1];
  if (capture && req.method === 'POST') {
    if (!['null','https://altherasolutions.com'].includes(req.headers.origin || '') || !req.is('text/plain')) return res.sendStatus(403);
    res.set('Access-Control-Allow-Origin', '*');
    try {
      const chunks: Buffer[] = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 8192) return res.sendStatus(413);
        chunks.push(chunk);
      }
      const response = await fetch('https://althera-reformas.altherasolutions.chatgpt.site/collect/' + capture, {
        method:'POST', body:Buffer.concat(chunks).toString('utf8'), headers:{'Content-Type':'text/plain'},
        redirect:'error',signal:AbortSignal.timeout(12000)
      });
      const accepted = response.status === 201 && (await response.json() as {ok?:boolean}).ok === true;
      return res.status(accepted ? 201 : response.ok ? 502 : response.status).json({ok:accepted});
    } catch {return res.status(502).json({ok:false});}
  }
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
