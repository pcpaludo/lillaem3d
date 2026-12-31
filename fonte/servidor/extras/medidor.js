/* Contagem simples de visitas, sacola e compra, por dia. Não guarda quem é a pessoa, nem o aparelho, nem o endereço de internet: só soma. */
import { LOJA } from '../dados.js';
import { Aviso, json } from '../util.js';
import { hojeSinop, iso } from '../datas.js';

const NAVEGADOR = ['visita', 'peca', 'sacola', 'fechar'], ETAPAS = [...NAVEGADOR, 'pedido', 'pago'];
const ORIGENS = ['direto', 'google', 'instagram', 'facebook', 'whatsapp', 'tiktok', 'outros'];
const hoje = () => iso(hojeSinop());

export const rotas = {
  'POST ver': async (ctx) => {
    await ctx.limitar('ver-pagina', 300, 600);
    const c = await ctx.corpo(), dia = hoje();
    if (!NAVEGADOR.includes(c.etapa)) throw new Aviso('Etapa desconhecida.', 400);
    await ctx.guarda.somar(`ver|${dia}|${c.etapa}`, 1);
    if (c.etapa === 'visita') await ctx.guarda.somar(`veio|${dia}|${ORIGENS.includes(c.veio) ? c.veio : 'outros'}`, 1);
    if (c.etapa === 'peca' && typeof c.slug === 'string' && Object.hasOwn(LOJA.produtos, c.slug)) await ctx.guarda.somar(`vista|${dia}|${c.slug}`, 1);
    return json({ ok: true });
  },

  'GET painel/visitas': async (ctx) => {
    await ctx.exigirPainel();
    const dias = [7, 30, 90].includes(Number(ctx.url.searchParams.get('dias'))) ? Number(ctx.url.searchParams.get('dias')) : 30;
    const lista = Array.from({ length: dias }, (_, i) => iso(new Date(hojeSinop().getTime() - (dias - 1 - i) * 86400000))), vale = new Set(lista);
    const [ver, veio, vista] = await Promise.all(['ver|', 'veio|', 'vista|'].map((p) => ctx.guarda.numeros(p)));
    const juntar = (tudo) => {
      const r = {};
      for (const [c, n] of Object.entries(tudo)) { const [, dia, nome] = c.split('|'); if (vale.has(dia)) r[nome] = (r[nome] || 0) + n; }
      return r;
    };
    const etapas = juntar(ver);
    return json({
      dias, etapas: ETAPAS.map((id) => ({ id, n: etapas[id] || 0 })), porDia: lista.map((dia) => ({ dia, n: ver[`ver|${dia}|visita`] || 0 })),
      veio: Object.entries(juntar(veio)).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, n })),
      pecas: Object.entries(juntar(vista)).filter(([s]) => Object.hasOwn(LOJA.produtos, s)).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([slug, n]) => ({ slug, nome: LOJA.produtos[slug].nome, n })),
    });
  },
};

export async function antesDeCriar(p, corpo, ctx) { await ctx.guarda.somar(`ver|${hoje()}|pedido`, 1); }

export async function aoMudar(de, p, ctx) { if (p.situacao === 'pago' && de === 'aguardando') await ctx.guarda.somar(`ver|${hoje()}|pago`, 1); }
