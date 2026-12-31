/* Faz o papel do ViaCEP, da BrasilAPI, da SuperFrete, do Mercado Pago, do ntfy e do Resend nos testes. Porta 9911. */
import http from 'node:http';
const CEPS = {
  '78005370': { logradouro: 'Rua Barão de Melgaço', bairro: 'Centro Norte', localidade: 'Cuiabá', uf: 'MT' }, '78550000': { logradouro: '', bairro: '', localidade: 'Sinop', uf: 'MT' },
  '78552412': { logradouro: 'Rua das Aroeiras', bairro: 'Setor Residencial Sul', localidade: 'Sinop', uf: 'MT' }, '01310100': { logradouro: 'Avenida Paulista', bairro: 'Bela Vista', localidade: 'São Paulo', uf: 'SP' },
  '78580000': { logradouro: '', bairro: '', localidade: 'Alta Floresta', uf: 'MT' },
};
const estado = { pagamentos: {}, preferencias: {}, chamadas: [], falhar: {}, n: 90000000001 };
const ler = (r) => new Promise((ok) => { let s = ''; r.on('data', (c) => { s += c; }); r.on('end', () => ok(s)); });
const mandar = (res, d, st = 200) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d)); };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), corpo = await ler(req), c = corpo ? (u.pathname.startsWith('/ntfy/') ? corpo : JSON.parse(corpo)) : null; let m;
  if (u.pathname.startsWith('/controle/')) {
    const k = u.pathname.split('/')[2];
    if (k === 'estado') return mandar(res, estado);
    if (k === 'falhar') { estado.falhar = c; return mandar(res, { ok: 1 }); }
    if (k === 'pagar') { /* {pedido, status, valor, tipo} cria ou muda um pagamento */
      let p = Object.values(estado.pagamentos).find((x) => x.external_reference === c.pedido && x.payment_type_id === (c.tipo || 'bank_transfer') && x.status !== 'cancelled');
      if (!p || c.novo) { p = { id: estado.n++, external_reference: c.pedido, payment_type_id: c.tipo || 'bank_transfer', currency_id: 'BRL', transaction_amount: c.valor }; estado.pagamentos[p.id] = p; }
      p.status = c.status || 'approved'; if (c.valor) p.transaction_amount = c.valor; if (p.status === 'approved') p.date_approved = '2027-01-02T10:00:00.000-04:00'; return mandar(res, p);
    }
    if (k === 'limpar') { Object.assign(estado, { pagamentos: {}, preferencias: {}, chamadas: [], falhar: {} }); return mandar(res, { ok: 1 }); }
  }
  estado.chamadas.push({ m: req.method, p: u.pathname, h: { auth: req.headers.authorization, idem: req.headers['x-idempotency-key'], ua: req.headers['user-agent'] }, c });
  if ((m = u.pathname.match(/^\/ws\/(\d{8})\/json\/$/))) { if (estado.falhar.viacep) return mandar(res, {}, 500); return mandar(res, CEPS[m[1]] || { erro: 'true' }); }
  if ((m = u.pathname.match(/^\/api\/cep\/v1\/(\d{8})$/))) { if (estado.falhar.brasilapi) return mandar(res, {}, 500); const x = CEPS[m[1]]; return x ? mandar(res, { city: x.localidade, state: x.uf, neighborhood: x.bairro || null, street: x.logradouro || null }) : mandar(res, { message: 'não achou' }, 404); }
  if (u.pathname === '/api/v0/calculator') {
    if (estado.falhar.superfrete) return mandar(res, { message: 'fora' }, 500);
    if (req.headers.authorization !== 'Bearer token-frete') return mandar(res, { message: 'Unauthenticated.' }, 401);
    return mandar(res, [{ id: 1, name: 'PAC', price: '12.71', delivery_time: 6, delivery_range: { min: 5, max: 6 }, has_error: false }, { id: 2, name: 'SEDEX', price: 16.26, delivery_time: 2, delivery_range: { min: 1, max: 2 }, has_error: false }, { id: 17, name: 'Mini Envios', has_error: true, error: 'Dimensões acima do limite' }]);
  }
  if (req.headers.authorization !== 'Bearer token-mp' && u.pathname.match(/^\/(v1|checkout)/)) return mandar(res, { message: 'invalid token' }, 401);
  if (req.method === 'POST' && u.pathname === '/v1/payments') {
    if (estado.falhar.pix) return mandar(res, { message: 'internal_error' }, 500);
    const p = { id: estado.n++, status: 'pending', status_detail: 'pending_waiting_transfer', currency_id: 'BRL', payment_type_id: 'bank_transfer', transaction_amount: c.transaction_amount, external_reference: c.external_reference, point_of_interaction: { type: 'PIX', transaction_data: { qr_code: '00020126580014br.gov.bcb.pix' + c.external_reference, qr_code_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', ticket_url: 'https://www.mercadopago.com.br/payments/1/ticket' } } };
    estado.pagamentos[p.id] = p; return mandar(res, p, 201);
  }
  if ((m = u.pathname.match(/^\/v1\/payments\/(\d+)$/))) { const p = estado.pagamentos[m[1]]; if (!p) return mandar(res, { message: 'Payment not found' }, 404); if (req.method === 'PUT') p.status = c.status; return mandar(res, p); }
  if (u.pathname === '/v1/payments/search') return mandar(res, { results: Object.values(estado.pagamentos).filter((p) => p.external_reference === u.searchParams.get('external_reference')), paging: {} });
  if (u.pathname === '/checkout/preferences') { const id = 'pref-' + estado.n++; estado.preferencias[id] = c; return mandar(res, { id, init_point: 'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=' + id, sandbox_init_point: 'x' }, 201); }
  /* envio: ntfy, Resend e o carrinho da SuperFrete. O estado.falhar.<nome> pode ser 1 (erro 500), 'lento' (não responde a tempo) ou um número de erro */
  const falha = async (nome) => { const f = estado.falhar[nome]; if (!f) return false; if (f === 'lento') { await new Promise((ok) => setTimeout(ok, 15000)); mandar(res, { ok: 1 }); } else mandar(res, { message: 'fora do ar', errors: { 'to.document': ['documento recusado'] } }, f > 99 ? f : 500); return true; };
  if (req.method === 'POST' && u.pathname.startsWith('/ntfy/')) { estado.chamadas.at(-1).h.titulo = req.headers.title; estado.chamadas.at(-1).h.abre = req.headers.click; if (await falha('ntfy')) return; return mandar(res, { id: 'aviso' + estado.n++, event: 'message' }); }
  if (req.method === 'POST' && u.pathname === '/resend/emails') { estado.chamadas.at(-1).h.idem = req.headers['idempotency-key']; if (await falha('resend')) return; if (req.headers.authorization !== 'Bearer token-email' || !req.headers['user-agent']) return mandar(res, { name: 'restricted_api_key', message: 'recusado' }, 401); return mandar(res, { id: 'email-' + estado.n++ }); }
  if (req.method === 'POST' && u.pathname === '/api/v0/cart') {
    if (await falha('carrinho')) return;
    if (req.headers.authorization !== 'Bearer token-frete' || !req.headers['user-agent']) return mandar(res, { message: 'Unauthenticated.' }, 401);
    return mandar(res, { id: 'SF' + estado.n++, status: 'pending', price: 12.71 });
  }
  mandar(res, { message: 'rota ' + u.pathname }, 404);
}).listen(Number(process.env.MOCK || 9911), () => console.log('mock pronto'));
