/* Etiqueta da SuperFrete a partir do pedido. Cria o envio no carrinho deles, sem pagar: quem confere e paga é o dono, no site da SuperFrete.

   ATENÇÃO, CONFERIR NO PRIMEIRO USO: a página oficial da rota POST /api/v0/cart (superfrete.readme.io) não deixa programa ler, então os nomes de campo
   de corpoDoEnvio() NÃO foram conferidos nela. Eles seguem o formato que a mesma API usa na cotação (from, to, options) e o que integrações públicas contam
   (non_commercial sem nota fiscal, insurance_value fora quando não há seguro, documento, e-mail e telefone de quem recebe). O que falta confirmar lá:
   se "volumes" é um objeto ou uma lista, se "phone" existe, o tamanho máximo de cada campo e o nome do número do envio na resposta (aqui, "id").
   Se um nome estiver errado, a SuperFrete recusa e o painel mostra o motivo que ela deu. Nada é cobrado. */
import { LOJA } from '../dados.js';
import { Aviso, agora, buscar, cpfValido, json, limpar, soDigitos } from '../util.js';
import { semSenha } from '../painel.js';

const ABERTAS = ['pago', 'producao', 'pronto'];
const SITE = 'https://web.superfrete.com/';

/* ---------- quem envia: só do ambiente, nunca do repositório */

function remetente(env) {
  const faltas = [], doc = soDigitos(env.REMETENTE_DOC), nome = limpar(env.REMETENTE_NOME, 80);
  let e = {};
  if (!env.SUPERFRETE_TOKEN) faltas.push('SUPERFRETE_TOKEN: a chave da SuperFrete');
  if (nome.length < 5) faltas.push('REMETENTE_NOME: o nome de quem envia');
  if (!cpfValido(doc) && doc.length !== 14) faltas.push('REMETENTE_DOC: o CPF ou CNPJ de quem envia');
  try { e = JSON.parse(env.REMETENTE_ENDERECO || '{}') || {}; } catch { faltas.push('REMETENTE_ENDERECO: o texto não está em formato JSON'); e = null; }
  if (e) {
    const vazios = ['rua', 'numero', 'bairro', 'cidade', 'uf'].filter((k) => !limpar(e[k], 80));
    if (soDigitos(e.cep).length !== 8) vazios.push('cep');
    if (!/^\d{10,11}$/.test(soDigitos(e.telefone))) vazios.push('telefone');
    if (vazios.length) faltas.push(`REMETENTE_ENDERECO: falta ${vazios.join(', ')}`);
  }
  return { faltas, nome, doc, e: e || {} };
}

function corpoDoEnvio(p, de, painel) {
  const e = p.entrega.endereco, c = p.entrega.caixa;
  /* o valor declarado é o que a pessoa pagou pela peça, já com o desconto */
  const parte = p.subtotal > 0 ? (p.subtotal - (p.desconto || 0)) / p.subtotal : 1;
  const local = (x) => ({ address: limpar(x.rua, 120), number: limpar(x.numero, 12), complement: limpar(x.complemento, 60), district: limpar(x.bairro, 80), city: limpar(x.cidade, 80), state_abbr: limpar(x.uf, 2).toUpperCase(), postal_code: soDigitos(x.cep) });
  return {
    from: { name: de.nome, document: de.doc, phone: soDigitos(de.e.telefone), ...local(de.e) },
    to: { name: p.cliente.nome, document: p.cliente.cpf, phone: p.cliente.telefone, email: p.cliente.email, ...local(e) },
    service: Number(p.entrega.servico),
    /* declaração de conteúdo: a peça e o valor. O nome gravado não vai, porque é dado de pessoa e o conteúdo fica à vista */
    products: p.itens.map((l) => ({ name: limpar(`${l.nome}${l.opcao ? `, ${l.opcao.nome}` : ''}`, 100), quantity: l.qtd, unitary_value: Math.round(l.unitario * parte) / 100 })),
    volumes: { height: c.altura, width: c.largura, length: c.comprimento, weight: c.gramas / 1000 },
    options: { receipt: false, own_hand: false, non_commercial: true, tags: [{ tag: p.numero, url: painel }] },
    platform: LOJA.nome,
  };
}

/* ---------- o pedido e o estado da etiqueta */

async function pedidoDoPainel(numero, ctx) {
  await ctx.exigirPainel();
  const n = String(numero || '').toUpperCase(), p = /^[2-9A-Z]{6}$/.test(n) ? await ctx.armazem.achar(n) : null;
  if (!p || (semSenha(ctx.env) && (p.grupo || '') !== ctx.grupo)) throw new Aviso('Pedido não encontrado.', 404);
  return p;
}

const DUVIDA = (n) => `A SuperFrete não respondeu a tempo e o envio pode ter sido criado. Procure o pedido ${n} no site deles antes de preparar de novo.`;

/** O que o painel mostra. Quem ficou em "criando" por mais de um minuto parou no meio do caminho: vira dúvida. */
function mostrar(x, p, env) {
  const e = x?.estado === 'criando' && Date.now() - x.em > 60000 ? { ...x, estado: 'duvida' } : x;
  return {
    estado: e?.estado === 'recusado' ? 'nova' : e?.estado || 'nova', ...(e?.id ? { id: e.id, quando: e.quando } : {}), ...(e?.estado === 'duvida' ? { aviso: DUVIDA(p.numero) } : {}),
    pode: ABERTAS.includes(p.situacao) && p.entrega.tipo === 'correios' && !p.apagado, faltas: remetente(env).faltas, abrir: SITE,
  };
}

/** O motivo que a SuperFrete deu, em uma linha. Aparece só no painel. */
async function motivo(r) {
  try {
    const d = JSON.parse((await r.text()).slice(0, 4000)), lista = Object.entries(d.errors || {}).map(([k, v]) => `${k}: ${[v].flat().join(' ')}`);
    return limpar([d.message || d.error, ...lista].filter((x) => typeof x === 'string').join('. '), 300);
  } catch { return ''; }
}

async function criar(p, denovo, ctx) {
  const { env, guarda } = ctx, chave = `etiqueta:${p.numero}`;
  if (p.entrega.tipo !== 'correios') throw new Aviso('Este pedido não vai pelos Correios.', 409);
  if (!ABERTAS.includes(p.situacao) || p.apagado) throw new Aviso('A etiqueta só é preparada depois do pagamento e antes de postar.', 409);
  const de = remetente(env);
  if (de.faltas.length) throw new Aviso(`Falta preencher no Cloudflare: ${de.faltas.join('; ')}.`, 503, { faltas: de.faltas });
  const antes = await guarda.ler(chave), visto = mostrar(antes, p, env);
  if (visto.estado === 'pronta') return visto;
  if (visto.estado === 'criando') throw new Aviso('A etiqueta deste pedido já está sendo preparada. Espere um instante.', 409);
  if (visto.estado === 'duvida' && !denovo) throw new Aviso(DUVIDA(p.numero), 409);
  /* cada tentativa tem um número, e só a primeira chamada de cada número segue: dois cliques não criam dois envios */
  const vez = (antes?.vez || 0) + 1, por = (v) => guarda.por(chave, { vez, em: Date.now(), ...v });
  if (await guarda.somar(`etiqueta-vez:${p.numero}:${vez}`, 1) !== 1) throw new Aviso('A etiqueta deste pedido já está sendo preparada. Espere um instante.', 409);
  await por({ estado: 'criando' });
  let r;
  try {
    r = await buscar(`${env.SUPERFRETE_API || 'https://api.superfrete.com'}/api/v0/cart`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.SUPERFRETE_TOKEN}`, 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': `Lilla em 3D 1.0 (${env.LOJA_EMAIL || LOJA.site})` },
      body: JSON.stringify(corpoDoEnvio(p, de, `${ctx.url.origin}/painel/`)),
    }, 12000);
  } catch (e) {
    console.error('etiqueta', p.numero, e.name);
    await por({ estado: 'duvida' });
    throw new Aviso(DUVIDA(p.numero), 504);
  }
  if (r.status >= 500) { console.error('etiqueta', p.numero, r.status); await por({ estado: 'duvida' }); throw new Aviso(DUVIDA(p.numero), 502); }
  if (!r.ok) {
    console.error('etiqueta', p.numero, r.status);
    await por({ estado: 'recusado' });
    if (r.status === 401 || r.status === 403) throw new Aviso('A SuperFrete não aceitou a chave. Confira o SUPERFRETE_TOKEN no Cloudflare.', 502);
    const m = await motivo(r);
    throw new Aviso(`A SuperFrete recusou o envio${m ? `: ${m}` : `, com o erro ${r.status}`}. Nada foi criado.`, 502);
  }
  let id = '';
  try { id = limpar((await r.json())?.id, 60); } catch { /* resposta sem JSON: fica em dúvida */ }
  if (!id) { await por({ estado: 'duvida' }); throw new Aviso(`A SuperFrete aceitou, mas não devolveu o número do envio. Procure o pedido ${p.numero} no site deles.`, 502); }
  const pronta = { estado: 'pronta', id, quando: agora() };
  await por(pronta);
  return mostrar(pronta, p, env);
}

export const rotas = {
  'GET painel/etiqueta': async (ctx) => {
    const p = await pedidoDoPainel(ctx.url.searchParams.get('p'), ctx);
    return json({ etiqueta: mostrar(await ctx.guarda.ler(`etiqueta:${p.numero}`), p, ctx.env) });
  },
  'POST painel/etiqueta': async (ctx) => {
    await ctx.exigirPainel();
    const c = await ctx.corpo(), p = await pedidoDoPainel(c.numero, ctx);
    await ctx.limitar('etiqueta', 60, 600);
    return json({ etiqueta: await criar(p, c.denovo === true, ctx) });
  },
};
