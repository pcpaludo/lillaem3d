/* Avaliação de quem comprou: só com o link do pedido, só depois da entrega, uma por peça em cada pedido.
   Nada aparece no site antes de alguém aprovar no painel. As rotas do painel ficam em painel/... porque é só ali que o navegador manda a senha. */
import { Aviso, agora, json, limpar } from '../util.js';
import { cortar } from './presente.js';

const LETRAS = 400, LETRAS_RESPOSTA = 400, BAIXA = 3, POR_VEZ = 6, TETO = 1000;
/** Os únicos motivos para não publicar. Não gostar da nota não é um deles. */
export const MOTIVOS = { ofensa: 'Tem ofensa', dado: 'Mostra dado pessoal', assunto: 'Não fala da peça', pediu: 'A pessoa pediu para tirar' };

const onde = (slug, numero) => `avaliacao|${slug}|${numero}`;
const mesDeSinop = (iso) => new Date(new Date(iso) - 144e5).toISOString().slice(0, 7);
const slugOk = (s) => typeof s === 'string' && /^[a-z0-9-]{2,80}$/.test(s);

function primeiroNome(p) {
  let n = limpar(p.cliente.nome, 90).split(' ')[0].slice(0, 24);
  if (n.length > 2 && n === n.toLocaleUpperCase('pt-BR')) n = n.toLocaleLowerCase('pt-BR');
  return n ? n.charAt(0).toLocaleUpperCase('pt-BR') + n.slice(1) : 'Cliente';
}

/** As peças do pedido, sem repetir: três cruzes com nomes diferentes são uma avaliação só. */
const pecas = (p) => [...new Map(p.itens.filter((l) => slugOk(l.slug)).map((l) => [l.slug, { slug: l.slug, nome: l.nome }])).values()];

function podeAvaliar(p) {
  if (p.situacao !== 'entregue') throw new Aviso('A avaliação abre quando o pedido for entregue.', 409);
  if (p.apagado) throw new Aviso('Os dados deste pedido foram apagados, e a avaliação saiu junto.', 409);
}

/** O que a pessoa vê da avaliação que ela mesma escreveu. */
const minha = (a) => (a ? { nota: a.nota, texto: a.texto, situacao: a.situacao, resposta: a.situacao === 'aprovada' ? a.resposta : '' } : null);

/** O que todo mundo vê: primeiro nome e mês. Nem número do pedido, nem dia. */
const publica = (a) => ({ nome: a.nome, mes: mesDeSinop(a.criado), nota: a.nota, texto: a.texto, resposta: a.resposta || '' });

const paraPainel = (chave, a) => ({ id: chave.slice('avaliacao|'.length), slug: a.slug, peca: a.peca, pedido: a.pedido, nome: a.nome, nota: a.nota, texto: a.texto, situacao: a.situacao, motivo: a.motivo || '', resposta: a.resposta || '', criado: a.criado });

export const rotas = {
  'GET avaliacoes': async (ctx) => {
    await ctx.limitar('avaliacoes', 240, 600);
    const slug = ctx.url.searchParams.get('peca') || '';
    if (!slugOk(slug)) throw new Aviso('Diga qual é a peça.', 422);
    const n = (k, padrao, menor, maior) => { const v = Number(ctx.url.searchParams.get(k) || padrao); return Number.isInteger(v) ? Math.min(maior, Math.max(menor, v)) : padrao; };
    const de = n('de', 0, 0, TETO), quantas = n('limite', POR_VEZ, 1, 20);
    const todas = (await ctx.guarda.lista(`avaliacao|${slug}|`, TETO)).map((x) => x.valor).filter((a) => a.situacao === 'aprovada').sort((a, b) => (a.criado < b.criado ? 1 : -1));
    return json({ total: todas.length, media: todas.length ? Math.round(todas.reduce((s, a) => s + a.nota, 0) / todas.length * 10) / 10 : null, lista: todas.slice(de, de + quantas).map(publica), mais: todas.length > de + quantas });
  },

  /* o que falta avaliar neste pedido */
  'GET pedido/avaliar': async (ctx) => {
    await ctx.limitar('ver', 400, 600);
    const p = await ctx.pedidoDaPessoa();
    podeAvaliar(p);
    return json({ letras: LETRAS, pecas: await Promise.all(pecas(p).map(async (x) => ({ ...x, minha: minha(await ctx.guarda.ler(onde(x.slug, p.numero))) }))) });
  },

  'POST pedido/avaliar': async (ctx) => {
    await ctx.limitar('avaliar', 20, 1800);
    const c = await ctx.corpo(), p = await ctx.pedidoDaPessoa();
    podeAvaliar(p);
    const peca = pecas(p).find((x) => x.slug === c.slug);
    if (!peca) throw new Aviso('Essa peça não está neste pedido.', 422);
    if (!Number.isInteger(c.nota) || c.nota < 1 || c.nota > 5) throw new Aviso('Escolha uma nota de 1 a 5.', 422, { campo: 'nota' });
    if (typeof c.texto === 'string' && [...limpar(c.texto, LETRAS * 6)].length > LETRAS) throw new Aviso(`O texto vai até ${LETRAS} letras.`, 422, { campo: 'texto' });
    const chave = onde(peca.slug, p.numero);
    if (await ctx.guarda.ler(chave)) throw new Aviso('Você já avaliou esta peça. Para mudar, chame no WhatsApp.', 409);
    const a = { slug: peca.slug, peca: peca.nome, pedido: p.numero, nome: primeiroNome(p), nota: c.nota, texto: cortar(typeof c.texto === 'string' ? c.texto : '', LETRAS), situacao: 'esperando', resposta: '', criado: agora() };
    await ctx.guarda.por(chave, a);
    return json({ minha: minha(a) }, 201);
  },

  'GET painel/avaliacoes': async (ctx) => {
    await ctx.exigirPainel();
    const todas = (await ctx.guarda.lista('avaliacao|', TETO)).map((x) => paraPainel(x.chave, x.valor)).sort((a, b) => (a.criado < b.criado ? 1 : -1));
    const n = (s) => todas.filter((a) => a.situacao === s).length;
    return json({ avaliacoes: todas, contas: { esperando: n('esperando'), aprovada: n('aprovada'), recusada: n('recusada'), baixasEscondidas: todas.filter((a) => a.situacao === 'recusada' && a.nota <= BAIXA).length }, motivos: MOTIVOS });
  },

  'POST painel/avaliacao': async (ctx) => {
    await ctx.exigirPainel();
    const c = await ctx.corpo(), id = String(c.id || '');
    if (!/^[a-z0-9-]{2,80}\|[2-9A-Z]{6}$/.test(id)) throw new Aviso('Avaliação não encontrada.', 404);
    const chave = `avaliacao|${id}`, a = await ctx.guarda.ler(chave);
    if (!a) throw new Aviso('Avaliação não encontrada.', 404);
    if (c.acao === 'aprovar') { a.situacao = 'aprovada'; delete a.motivo; }
    else if (c.acao === 'recusar') {
      /* esconder nota baixa porque é baixa engana quem compra: por isso a recusa pede um motivo, e ele fica anotado */
      if (!Object.hasOwn(MOTIVOS, String(c.motivo ?? ''))) throw new Aviso('Diga o motivo da recusa.', 422, { campo: 'motivo' });
      a.situacao = 'recusada'; a.motivo = c.motivo;
    } else if (c.acao === 'responder') a.resposta = cortar(typeof c.resposta === 'string' ? c.resposta : '', LETRAS_RESPOSTA);
    else throw new Aviso('Ação desconhecida.', 400);
    a.mexido = agora();
    await ctx.guarda.por(chave, a);
    return json({ avaliacao: paraPainel(chave, a) });
  },
};
