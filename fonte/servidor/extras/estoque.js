/* Estoque e pausa de cada peça, mexidos pelo painel. Sem nada configurado, tudo fica à venda e sem contagem.
   Fica guardado: 'estoque' = { slug: { pausada, controla } }, o número em 'estoque:<slug>' e o que cada pedido baixou em 'baixa:<numero>'. */
import { LOJA } from '../dados.js';
import { Aviso, json } from '../util.js';
import { rotas as resumo } from './resumo.js';
import { vivos } from '../pedidos.js';

const SEGURA = 2, POUCAS = 5, VENDIDO = ['pago', 'producao', 'pronto', 'enviado', 'entregue'];
const pecaDaLoja = (slug) => (typeof slug === 'string' && Object.hasOwn(LOJA.produtos, slug) ? LOJA.produtos[slug] : null);
const configurado = async (guarda) => (await guarda.ler('estoque')) || {};
const numeros = async (guarda, cfg) => (Object.values(cfg).some((c) => c.controla) ? guarda.numeros('estoque:') : {});

/** Quantas peças de cada tipo vão no pedido. O kit conta pelo número de peças dentro dele. */
function porPeca(itens) {
  const n = {};
  for (const l of itens) n[l.slug] = (n[l.slug] || 0) + l.qtd * (l.pecas || 1);
  return n;
}

export async function antesDeCriar(p, corpo, ctx) {
  const { guarda } = ctx;
  const cfg = await configurado(guarda), pedidas = porPeca(p.itens);
  if (!Object.keys(pedidas).some((s) => cfg[s]?.pausada || cfg[s]?.controla)) return;
  /* quem pediu há pouco segura a peça por SEGURA horas; pedido antigo da mesma pessoa não atrapalha ela */
  const tem = await numeros(guarda, cfg), limite = Date.now() - SEGURA * 36e5;
  const presas = porPeca((await vivos(p, ctx)).filter((x) => x.cliente?.telefone !== p.cliente?.telefone && Date.parse(x.atualizado) > limite).flatMap((x) => x.itens));
  for (const [slug, quer] of Object.entries(pedidas)) {
    const c = cfg[slug], nome = pecaDaLoja(slug)?.nome || slug;
    if (c?.pausada) throw new Aviso(`${nome} não está à venda pelo site agora. Tire da sacola ou chame no WhatsApp.`, 422, { slug, campo: 'estoque' });
    if (!c?.controla) continue;
    const restam = Math.max(0, (tem[`estoque:${slug}`] || 0) - (presas[slug] || 0));
    if (quer > restam) throw new Aviso(restam ? `${restam === 1 ? 'Resta 1' : `Restam ${restam}`} de ${nome}, e o pedido leva ${quer}. Diminua a quantidade ou chame no WhatsApp.` : `${nome} esgotou. Tire da sacola ou chame no WhatsApp.`, 422, { slug, restam, campo: 'estoque' });
  }
}

/** Pago baixa, cancelado ou devolvido volta. A marca do pedido é uma conta que não se atropela: só quem leva de 0 para 1 baixa, só quem leva de 1 para 0 devolve. */
export async function aoMudar(de, p, { guarda }) {
  const marca = `baixa:${p.numero}`;
  if (VENDIDO.includes(p.situacao)) {
    if (VENDIDO.includes(de)) return;
    if (await guarda.somar(marca, 1) !== 1) { await guarda.somar(marca, -1); return; }
    const cfg = await configurado(guarda), baixou = {};
    for (const [slug, n] of Object.entries(porPeca(p.itens))) if (cfg[slug]?.controla) baixou[slug] = n;
    if (!Object.keys(baixou).length) return;
    await guarda.por(marca, baixou);
    for (const [slug, n] of Object.entries(baixou)) await guarda.somar(`estoque:${slug}`, -n);
  } else if (['cancelado', 'devolvido'].includes(p.situacao)) {
    if (!VENDIDO.includes(de)) return;
    if (await guarda.somar(marca, -1) !== 0) { await guarda.somar(marca, 1); return; }
    const baixou = await guarda.ler(marca);
    if (!baixou) return;
    await guarda.tirar(marca);
    for (const [slug, n] of Object.entries(baixou)) await guarda.somar(`estoque:${slug}`, n);
  }
}

async function lista(guarda) {
  const cfg = await configurado(guarda), tem = await numeros(guarda, cfg);
  return Object.values(LOJA.produtos).map((p) => ({ slug: p.slug, nome: p.nome, pronta: p.pronta, pausada: !!cfg[p.slug]?.pausada, estoque: cfg[p.slug]?.controla ? tem[`estoque:${p.slug}`] || 0 : null }));
}

export const rotas = {
  ...resumo,

  /* o que muda no site: as pausadas e as que estão acabando. Peça sem nada de diferente não aparece aqui */
  'GET vitrine': async ({ guarda }) => {
    const pausadas = [], restam = {};
    for (const p of await lista(guarda)) {
      if (p.pausada) pausadas.push(p.slug);
      else if (p.estoque !== null && p.estoque <= POUCAS) restam[p.slug] = Math.max(0, p.estoque);
    }
    return json({ pausadas, restam });
  },

  'GET painel/pecas': async (ctx) => { await ctx.exigirPainel(); return json({ pecas: await lista(ctx.guarda) }); },

  'POST painel/peca': async (ctx) => {
    await ctx.exigirPainel();
    const c = await ctx.corpo(), p = pecaDaLoja(c.slug), { guarda } = ctx;
    if (!p) throw new Aviso('Essa peça não está na loja.', 404);
    const cfg = await configurado(guarda), minha = { ...cfg[p.slug] };
    if (typeof c.pausada === 'boolean') minha.pausada = c.pausada;
    if (c.estoque === null) minha.controla = false;
    else if (c.estoque !== undefined) {
      if (!p.pronta) throw new Aviso('Só peça de pronta entrega tem estoque. Esta é feita depois do pedido.', 422);
      if (!Number.isInteger(c.estoque) || c.estoque < 0 || c.estoque > 9999) throw new Aviso('O estoque é um número de 0 a 9999.', 422, { campo: 'estoque' });
      await guarda.somar(`estoque:${p.slug}`, c.estoque - await guarda.somar(`estoque:${p.slug}`, 0));
      minha.controla = true;
    }
    if (minha.pausada || minha.controla) cfg[p.slug] = minha; else delete cfg[p.slug];
    await guarda.por('estoque', cfg);
    return json({ pecas: await lista(guarda) });
  },
};
