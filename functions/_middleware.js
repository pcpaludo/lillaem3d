/* Porta da loja em teste. Quem abre o site com o link de teste (?teste=lilla-...) vê a cópia de teste, neste mesmo endereço, por 7 dias.
   Para todo o resto, o site é o de sempre. ?teste=sair volta ao normal. Apagar este arquivo quando a loja abrir. */
const COPIA = 'https://loja.lillaem3d.pages.dev';

export async function onRequest(ctx) {
  const { request, next } = ctx, url = new URL(request.url), pedido = url.searchParams.get('teste');
  const guardado = /(?:^|;\s*)lilla_porta=(lilla-\w{10,30})(?:;|$)/.exec(request.headers.get('Cookie') || '')?.[1];
  if (pedido === 'sair') return new Response(null, { status: 302, headers: { Location: '/', 'Set-Cookie': 'lilla_porta=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax' } });
  const novo = /^lilla-\w{10,30}$/.test(pedido || '') ? pedido : '';
  if (!novo && !guardado) return next();
  try {
    const cabecalho = new Headers(request.headers);
    for (const c of ['Host', 'Cookie', 'CF-Connecting-IP', 'CF-Ray', 'CF-Visitor', 'X-Forwarded-For', 'X-Forwarded-Proto', 'X-Real-IP']) cabecalho.delete(c);
    if (cabecalho.get('Origin') === url.origin) cabecalho.set('Origin', COPIA);
    const comCorpo = !['GET', 'HEAD'].includes(request.method);
    const r = await fetch(COPIA + url.pathname + url.search, { method: request.method, headers: cabecalho, body: comCorpo ? await request.arrayBuffer() : undefined, redirect: 'manual' });
    const volta = new Response(r.body, r);
    if (volta.headers.get('Location')) volta.headers.set('Location', volta.headers.get('Location').replace(COPIA, url.origin));
    volta.headers.set('X-Robots-Tag', 'noindex');
    if (/text\/html/.test(volta.headers.get('Content-Type') || '')) volta.headers.set('Cache-Control', 'no-store');
    if (novo) volta.headers.append('Set-Cookie', `lilla_porta=${novo}; Path=/; Max-Age=604800; Secure; HttpOnly; SameSite=Lax`);
    return volta;
  } catch (e) {
    console.error('porta', e.message);
    return next();
  }
}
