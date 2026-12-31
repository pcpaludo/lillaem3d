/* Pagamento pelo Mercado Pago: Pix na nossa página e cartão na página deles.
   Nenhum número de cartão passa pelo site. Na loja em teste, sem a chave, o pagamento é simulado. */
import { LOJA } from './dados.js';
import { Aviso, buscar, hex, hmac, iguais } from './util.js';

const HORAS_PIX = 24;

export const simulado = (env) => LOJA.modo === 'teste' && !env.MP_ACCESS_TOKEN;

async function mp(env, metodo, caminho, corpo, repete) {
  if (!env.MP_ACCESS_TOKEN) throw new Aviso('O pagamento está fora do ar. Feche o pedido pelo WhatsApp.', 503);
  const r = await buscar(`${env.MP_API || 'https://api.mercadopago.com'}${caminho}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`, Accept: 'application/json', ...(corpo ? { 'Content-Type': 'application/json' } : {}), ...(repete ? { 'X-Idempotency-Key': repete } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  }, 15000);
  const texto = await r.text();
  let d = null;
  try { d = JSON.parse(texto); } catch { /* resposta que não é JSON: tratada como erro abaixo */ }
  if (!r.ok || !d) {
    /* o motivo vai para o registro do servidor, nunca para a tela de quem compra */
    console.error('mercado pago', metodo, caminho.split('?')[0], r.status, d?.message || texto.slice(0, 200), JSON.stringify(d?.cause || ''));
    throw Object.assign(new Error(`Mercado Pago respondeu ${r.status}`), { status: r.status });
  }
  return d;
}

/** 2027-01-02T10:00:00.000-04:00, do jeito que o Mercado Pago pede. */
const comFuso = (d) => new Date(d.getTime() - 4 * 3600000).toISOString().replace('Z', '-04:00');

const partes = (nome) => { const [primeiro, ...resto] = nome.split(' '); return { primeiro, resto: resto.join(' ') || primeiro }; };
const avisar = (site) => `${site}/api/mercadopago?source_news=webhooks`;

export async function criarPix(p, env, site) {
  const expira = new Date(Date.now() + HORAS_PIX * 3600000);
  if (simulado(env)) {
    return { meio: 'pix', estado: 'pendente', simulado: true, id: `teste-${p.numero}`, copia: `TESTE ${p.numero} - ESTE CODIGO NAO PAGA NADA`, expira: expira.toISOString() };
  }
  const { primeiro, resto } = partes(p.cliente.nome);
  const d = await mp(env, 'POST', '/v1/payments', {
    transaction_amount: p.total / 100, description: `Pedido ${p.numero}, ${LOJA.nome}`, payment_method_id: 'pix', external_reference: p.numero,
    notification_url: avisar(site), date_of_expiration: comFuso(expira),
    payer: { email: p.cliente.email, first_name: primeiro, last_name: resto, ...(p.cliente.cpf ? { identification: { type: 'CPF', number: p.cliente.cpf } } : {}) },
  }, `${p.numero}-pix-${p.tentativas}`);
  const t = d.point_of_interaction?.transaction_data;
  if (!t?.qr_code) throw new Error('Mercado Pago não devolveu o código do Pix');
  return { meio: 'pix', estado: 'pendente', id: String(d.id), copia: t.qr_code, qr: t.qr_code_base64 || '', expira: expira.toISOString() };
}

export async function criarCartao(p, env, site) {
  const volta = `${site}/pedido/?p=${p.numero}&c=${p.chave}`;
  if (simulado(env)) return { meio: 'cartao', estado: 'pendente', simulado: true, id: `teste-${p.numero}`, link: `${site}/pagamento-teste/?p=${p.numero}&c=${p.chave}` };
  const { primeiro, resto } = partes(p.cliente.nome);
  /* com desconto, as peças vão numa linha só: o Mercado Pago não aceita item com valor negativo */
  const itens = p.desconto ? [{ id: p.numero, title: `Peças do pedido ${p.numero}, já com o desconto`, quantity: 1, unit_price: (p.subtotal - p.desconto) / 100, currency_id: 'BRL' }].filter((x) => x.unit_price > 0)
    : p.itens.map((l) => ({ id: l.slug, title: [l.nome, l.opcao?.nome, l.gravar].filter(Boolean).join(', ').slice(0, 250), quantity: l.qtd, unit_price: l.unitario / 100, currency_id: 'BRL' }));
  if (p.frete) itens.push({ id: 'frete', title: p.entrega.nome === 'PAC' || p.entrega.nome === 'SEDEX' ? `Frete, ${p.entrega.nome}` : p.entrega.nome, quantity: 1, unit_price: p.frete / 100, currency_id: 'BRL' });
  const d = await mp(env, 'POST', '/checkout/preferences', {
    items: itens, external_reference: p.numero, notification_url: avisar(site), statement_descriptor: 'LILLAEM3D',
    payer: { name: primeiro, surname: resto, email: p.cliente.email, phone: { area_code: p.cliente.telefone.slice(0, 2), number: p.cliente.telefone.slice(2) }, ...(p.cliente.cpf ? { identification: { type: 'CPF', number: p.cliente.cpf } } : {}) },
    back_urls: { success: `${volta}&volta=ok`, pending: `${volta}&volta=espera`, failure: `${volta}&volta=nao` }, auto_return: 'approved',
    /* o Pix já está na nossa página e o boleto demora dias para cair */
    payment_methods: { excluded_payment_types: [{ id: 'ticket' }, { id: 'bank_transfer' }] },
    expires: true, expiration_date_to: comFuso(new Date(Date.now() + 72 * 3600000)),
  }, `${p.numero}-cartao-${p.tentativas}`);
  if (!d.init_point) throw new Error('Mercado Pago não devolveu o endereço do pagamento');
  return { meio: 'cartao', estado: 'pendente', id: String(d.id), link: d.init_point };
}

/** Quem troca o Pix por outra forma não pode acabar pagando duas vezes: o código antigo é cancelado. */
export async function cancelarPix(g, env) {
  if (g?.meio !== 'pix' || g.estado !== 'pendente' || !g.id || g.simulado || !env.MP_ACCESS_TOKEN) return;
  try { await mp(env, 'PUT', `/v1/payments/${encodeURIComponent(g.id)}`, { status: 'cancelled' }); } catch { /* já vencido ou pago: a conferência do pedido resolve */ }
}

/** O que a situação do Mercado Pago quer dizer para o pedido. */
export function traduzir(d) {
  const base = { id: String(d.id), valor: Math.round(Number(d.transaction_amount) * 100), moeda: d.currency_id, pedido: d.external_reference, meio: d.payment_type_id === 'bank_transfer' ? 'pix' : 'cartao', quando: d.date_approved || null };
  switch (d.status) {
    case 'approved': return { ...base, estado: 'aprovado' };
    case 'in_process': case 'authorized': case 'in_mediation': return { ...base, estado: 'analise' };
    case 'rejected': return { ...base, estado: 'recusado' };
    case 'cancelled': return { ...base, estado: 'vencido' };
    case 'refunded': case 'charged_back': return { ...base, estado: 'devolvido' };
    default: return { ...base, estado: 'pendente' };
  }
}

export const lerPagamento = async (id, env) => traduzir(await mp(env, 'GET', `/v1/payments/${encodeURIComponent(id)}`));

/** Procura o melhor pagamento de um pedido: aprovado ganha de em análise, que ganha dos outros. */
export async function procurarPagamento(numero, env) {
  const d = await mp(env, 'GET', `/v1/payments/search?external_reference=${encodeURIComponent(numero)}&sort=date_created&criteria=desc&limit=30`);
  const ordem = ['aprovado', 'devolvido', 'analise', 'pendente', 'recusado', 'vencido'];
  return (d.results || []).map(traduzir).filter((x) => x.pedido === numero).sort((a, b) => ordem.indexOf(a.estado) - ordem.indexOf(b.estado))[0] || null;
}

/** Confere a assinatura do aviso. Sem o segredo configurado, o aviso só serve de lembrete para ir consultar o pagamento. */
export async function assinaturaValida(pedido, id, env) {
  if (!env.MP_WEBHOOK_SECRET) return true;
  const partesDaAssinatura = Object.fromEntries((pedido.headers.get('x-signature') || '').split(',').map((x) => x.trim().split('=').map((y) => y.trim())));
  const { ts, v1 } = partesDaAssinatura, req = pedido.headers.get('x-request-id');
  if (!ts || !v1) return false;
  const texto = `${id ? `id:${String(id).toLowerCase()};` : ''}${req ? `request-id:${req};` : ''}ts:${ts};`;
  return iguais(hex(await hmac(env.MP_WEBHOOK_SECRET, texto)), v1);
}
