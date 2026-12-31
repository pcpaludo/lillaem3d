/* Os endereços da loja, todos em /api/. O Cloudflare Pages chama este arquivo por functions/api/[[rota]].js. */
import { LOJA } from './dados.js';
import { Aviso, conferirOrigem, hex, hmac, iguais, json, lerCorpo, soDigitos } from './util.js';
import { conferirItens } from './precos.js';
import { cepLimpo, consultarCep, opcoesDeEntrega } from './frete.js';
import { abrirArmazem } from './armazem.js';
import { aplicarPagamento, conferirPagamento, criarPedido, pagarDeNovo, paraCliente, receberAviso } from './pedidos.js';
import { assinaturaValida, simulado } from './pagamento.js';
import * as painel from './painel.js';
import { MODULOS, ROTAS_EXTRAS } from './extras.js';
import { antesDeCriar as conferirEstoque } from './extras/estoque.js';

/** Quem está chamando, sem guardar o endereço de internet da pessoa: vira um código que muda todo dia. */
async function quemChama(pedido, env) {
  const ip = pedido.headers.get('CF-Connecting-IP') || 'local';
  return hex(await hmac(`lilla:${env.PAINEL_SENHA || env.MP_ACCESS_TOKEN || ''}:${new Date().toISOString().slice(0, 10)}`, ip)).slice(0, 24);
}

/** O link de teste carrega um código: quem usa o mesmo link vê os mesmos pedidos de teste. */
function grupoDeTeste(pedido) {
  if (LOJA.modo !== 'teste') return '';
  const g = pedido.headers.get('X-Loja-Teste') || '';
  return /^[\w-]{6,40}$/.test(g) ? g : 'sem-link';
}

async function limitar(ctx, nome, vezes, segundos) {
  if (await ctx.armazem.contar(`${nome}:${ctx.quem}`, segundos) > vezes) throw new Aviso('Muitas tentativas seguidas. Espere um pouco e tente de novo.', 429);
}

async function pedidoDaPessoa(url, ctx) {
  const numero = String(url.searchParams.get('p') || '').toUpperCase(), chave = url.searchParams.get('c') || '';
  if (!/^[2-9A-Z]{6}$/.test(numero) || !chave) throw new Aviso('Pedido não encontrado.', 404);
  const p = await ctx.armazem.achar(numero);
  if (!p || !(await iguais(p.chave, chave))) throw new Aviso('Pedido não encontrado.', 404);
  return p;
}

const ROTAS = {
  'GET cep': async (ctx) => {
    await limitar(ctx, 'cep', 80, 600);
    return json(await consultarCep(cepLimpo(ctx.url.searchParams.get('cep')), ctx.env));
  },

  'POST frete': async (ctx) => {
    await limitar(ctx, 'frete', 60, 600);
    const c = await ctx.corpo();
    const { linhas, subtotal } = conferirItens(c.itens);
    const lugar = await consultarCep(cepLimpo(c.cep), ctx.env);
    const { opcoes, preparo, exemplo } = await opcoesDeEntrega(linhas, lugar, ctx.env);
    return json({ lugar, opcoes, preparo, exemplo, subtotal, retirar: { preco: LOJA.sinop.retirar } });
  },

  'POST pedido': async (ctx) => {
    await limitar(ctx, 'pedido', 12, 1800);
    const p = await criarPedido(await ctx.corpo(), ctx);
    return json({ numero: p.numero, chave: p.chave, pedido: paraCliente(p) }, 201);
  },

  'GET pedido': async (ctx) => {
    await limitar(ctx, 'ver', 400, 600);
    const p = await pedidoDaPessoa(ctx.url, ctx);
    return json({ pedido: paraCliente(await conferirPagamento(p, ctx)) });
  },

  'POST pedido/pagar': async (ctx) => {
    await limitar(ctx, 'pagar', 20, 1800);
    const c = await ctx.corpo();
    const p = await conferirPagamento(await pedidoDaPessoa(ctx.url, ctx), { ...ctx, forcar: true });
    if (p.situacao === 'aguardando') await conferirEstoque(p, {}, ctx);
    return json({ pedido: paraCliente(p.situacao === 'aguardando' ? await pagarDeNovo(p, c.meio, ctx) : p) });
  },

  /* quem perdeu o link acha o pedido com o número e o WhatsApp da compra */
  'POST pedido/achar': async (ctx) => {
    await limitar(ctx, 'achar', 10, 900);
    const c = await ctx.corpo(), numero = String(c.numero || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    const p = /^[2-9A-Z]{6}$/.test(numero) ? await ctx.armazem.achar(numero) : null;
    const fone = soDigitos(c.telefone).slice(-8);
    if (!p || fone.length < 8 || !p.cliente.telefone.endsWith(fone)) throw new Aviso('Não achamos um pedido com esse número e esse WhatsApp.', 404);
    return json({ numero: p.numero, chave: p.chave });
  },

  /* aviso do Mercado Pago: nada do que vem escrito nele é usado, só o número do pagamento para ir consultar lá */
  'POST mercadopago': async (ctx) => {
    let c = {};
    try { c = JSON.parse((await ctx.pedido.text()).slice(0, 20000) || '{}'); } catch { /* aviso sem corpo: vale o endereço */ }
    const tipo = ctx.url.searchParams.get('type') || c.type || ctx.url.searchParams.get('topic'), id = ctx.url.searchParams.get('data.id') || c.data?.id || '';
    if (!(await assinaturaValida(ctx.pedido, ctx.url.searchParams.get('data.id') || id, ctx.env))) throw new Aviso('Assinatura inválida.', 401);
    if (tipo !== 'payment' || !/^\d{4,24}$/.test(String(id)) || !ctx.env.MP_ACCESS_TOKEN) return json({ ok: true });
    await limitar(ctx, 'aviso', 600, 600);
    try { await receberAviso(String(id), ctx); } catch (e) {
      /* pagamento que não é nosso (404) não adianta repetir; o resto pede para o Mercado Pago tentar de novo */
      if (e.status === 404) return json({ ok: true });
      throw e;
    }
    return json({ ok: true });
  },

  /* só na loja em teste: faz de conta que o pagamento aconteceu */
  'POST teste/pagar': async (ctx) => {
    if (!simulado(ctx.env)) throw new Aviso('Não existe.', 404);
    const c = await ctx.corpo(), p = await pedidoDaPessoa(ctx.url, ctx);
    const estado = ['aprovado', 'analise', 'recusado'].includes(c.estado) ? c.estado : 'aprovado';
    return json({ pedido: paraCliente(await aplicarPagamento(ctx.armazem, p.numero, { estado, id: p.pagamento.id, valor: p.total, moeda: 'BRL', pedido: p.numero, meio: p.pagamento.meio })) });
  },

  'POST painel/entrar': async (ctx) => painel.entrar(await ctx.corpo(), ctx),
  'POST painel/sair': async () => painel.sair(),
  'GET painel/pedidos': async (ctx) => { await painel.exigirEntrada(ctx.pedido, ctx.env); return painel.listar(ctx.url, ctx); },
  'POST painel/pedido': async (ctx) => { await painel.exigirEntrada(ctx.pedido, ctx.env); return painel.mexer(await ctx.corpo(), ctx); },
};

export async function atender(pedido, env) {
  const url = new URL(pedido.url), rota = `${pedido.method} ${url.pathname.replace(/^\/api\//, '').replace(/\/+$/, '')}`;
  try {
    if (LOJA.modo === 'desligada') throw new Aviso('A loja está fechada. Chame no WhatsApp.', 503);
    if (LOJA.modo === 'teste' && url.host === LOJA.dominio) throw new Aviso('A loja ainda está em teste. Feche o pedido pelo WhatsApp.', 503);
    const fazer = Object.hasOwn(ROTAS, rota) ? ROTAS[rota] : Object.hasOwn(ROTAS_EXTRAS, rota) ? ROTAS_EXTRAS[rota] : null;
    if (!fazer) throw new Aviso('Não existe.', 404);
    if (pedido.method === 'POST' && rota !== 'POST mercadopago') conferirOrigem(pedido);
    const ctx = { pedido, url, env, site: url.origin, corpo: () => lerCorpo(pedido), quem: await quemChama(pedido, env), grupo: grupoDeTeste(pedido), armazem: await abrirArmazem(env) };
    /* na loja em teste sem senha, cada link de teste tem a própria sala: cupom e estoque de um não aparecem para o outro */
    const a = ctx.armazem, guardaDe = (grupo) => { const sala = LOJA.modo === 'teste' ? `${grupo}|` : '', sem = (c) => c.slice(sala.length); return {
      ler: (c) => a.ler(sala + c), por: (c, v) => a.por(sala + c, v), tirar: (c) => a.tirar(sala + c), somar: (c, n) => a.somar(sala + c, n),
      lista: async (p, n) => (await a.lista(sala + p, n)).map((x) => ({ ...x, chave: sem(x.chave) })),
      numeros: async (p) => Object.fromEntries(Object.entries(await a.numeros(sala + p)).map(([c, n]) => [sem(c), n])),
    }; };
    ctx.guarda = guardaDe(ctx.grupo);
    ctx.limitar = (nome, vezes, segundos) => limitar(ctx, nome, vezes, segundos);
    ctx.exigirPainel = () => painel.exigirEntrada(pedido, env);
    ctx.pedidoDaPessoa = () => pedidoDaPessoa(url, ctx);
    ctx.antesDeCriar = async (p, corpo) => { for (const m of MODULOS) await m.antesDeCriar?.(p, corpo, ctx); };
    /* o aviso do Mercado Pago chega sem o link de teste: vale a sala de quem fez o pedido */
    a.aoMudar = async (de, p) => { const dela = { ...ctx, guarda: guardaDe(p.grupo || ctx.grupo) }; for (const m of MODULOS) try { await m.aoMudar?.(de, p, dela); } catch (e) { console.error('aoMudar', p.numero, e.stack || e.message); } };
    return await fazer(ctx);
  } catch (e) {
    if (e instanceof Aviso) return json({ erro: e.message, ...e.extra }, e.status);
    console.error(rota, e.stack || e.message || e);
    return json({ erro: 'Algo não funcionou aqui. Tente de novo ou chame no WhatsApp.' }, 500);
  }
}
