/* Aviso no celular dos donos (ntfy) e e-mail (Resend) a cada mudança do pedido. Tudo opcional: sem a chave no ambiente, nada sai.
   Regras: nenhum aviso derruba o pedido, cada um tem no máximo 4 segundos e sai uma vez só por pedido e por situação. */
import { LOJA } from '../dados.js';
import { buscar, reais } from '../util.js';

const TEMPO = 4000;

/* ---------- o que está ligado */

/** O canal é a única proteção do ntfy: quem sabe o nome dele lê os avisos. Por isso nome curto não vale. */
const canalDe = (env) => (/^[-\w]{16,64}$/.test(env.AVISO_CANAL || '') ? env.AVISO_CANAL : '');
const emails = (v) => String(v || '').split(/[,;\s]+/).map((x) => x.trim().toLowerCase()).filter((x) => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(x)).slice(0, 5);
const temEmail = (env) => !!env.RESEND_API_KEY && /[^\s@<]+@[^\s@>]+\.[^\s@>]{2,}/.test(env.EMAIL_DE || '');

/** O que está ligado e o que falta. Só diz se existe, nunca mostra o valor. */
export function estado(env) {
  return {
    celular: canalDe(env) ? 'ligado' : env.AVISO_CANAL ? 'canal-ruim' : 'desligado',
    cliente: temEmail(env) ? 'ligado' : env.RESEND_API_KEY ? 'falta-remetente' : 'desligado',
    donos: temEmail(env) && emails(env.EMAIL_DONOS).length ? 'ligado' : 'desligado',
  };
}

/* ---------- textos */

const seguro = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const teste = (p) => (p.modo === 'teste' ? 'Teste: ' : '');

/** Para os donos: só a peça e a opção. O nome gravado também é dado de pessoa, por isso fica de fora. */
const semNome = (l) => `${l.qtd} x ${l.nome}${l.opcao ? `, ${l.opcao.nome}` : ''}`;
/** Para quem comprou: com o nome gravado e os selos, para a pessoa conferir. */
const comNome = (l) => semNome(l) + (l.gravar ? `, nome ${l.gravar}` : '') + (l.liso ? ', sem nome' : '') + (l.selos ? `, selos ${l.selos.map((s) => s.nome).join(', ')}` : '');

const dia = (iso) => (/^\d{4}-\d{2}-\d{2}/.test(iso || '') ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '');

/** Assunto e parágrafos do e-mail de quem comprou, conforme a situação e o jeito de receber. */
function carta(p) {
  const t = p.entrega.tipo, ate = dia(p.entrega.ate);
  if (p.situacao === 'pago') {
    return ['Pagamento confirmado', [`Recebemos o pagamento do pedido ${p.numero}, de ${reais(p.total)}.`,
      t === 'retirar' ? `A peça fica pronta para retirar até ${ate}. Avisamos no WhatsApp quando ela estiver pronta.` : `O pedido chega até ${ate}.`]];
  }
  if (p.situacao === 'enviado') {
    if (t === 'sinop') return ['O pedido saiu para entrega', [`O pedido ${p.numero} saiu para entrega.`]];
    return ['O pedido foi enviado', [`Postamos o pedido ${p.numero} nos Correios.`, p.rastreio ? `Código de rastreio: ${p.rastreio}` : 'O código de rastreio aparece na página do pedido.']];
  }
  return ['O pedido foi entregue', [`O pedido ${p.numero} foi entregue. Obrigado pela compra.`, 'Se algo não chegou como você esperava, chame no WhatsApp e resolvemos.']];
}

const pagina = (linhas) => `<!doctype html><html lang="pt-BR"><body style="margin:0;padding:24px 16px;background:#FBF4EE;color:#2A0A1A;font:16px/1.55 Arial,Helvetica,sans-serif"><div style="max-width:520px;margin:0 auto;padding:24px;background:#fff;border-radius:16px">${linhas.join('')}</div></body></html>`;
const paragrafo = (t) => `<p style="margin:0 0 14px">${seguro(t)}</p>`;
const listaHtml = (itens) => `<ul style="margin:0 0 14px;padding-left:20px">${itens.map((x) => `<li>${seguro(x)}</li>`).join('')}</ul>`;

function paraQuemComprou(p, site) {
  const [assunto, paragrafos] = carta(p), itens = p.itens.map(comNome), link = `${site}/pedido/?p=${p.numero}&c=${encodeURIComponent(p.chave)}`, zap = `https://wa.me/${LOJA.whatsapp}`;
  const primeiro = p.cliente.nome.split(' ')[0], oi = /^[\p{L}'-]{2,30}$/u.test(primeiro) ? `Oi, ${primeiro}!` : 'Oi!';
  return {
    subject: `${teste(p)}${assunto}: ${p.numero}`,
    text: [oi, ...paragrafos, `O que você comprou:\n${itens.map((x) => `- ${x}`).join('\n')}`, `Acompanhe o pedido: ${link}`, `Ficou com dúvida? Chame no WhatsApp: ${zap}`, LOJA.nome].join('\n\n'),
    html: pagina([`<h1 style="margin:0 0 16px;color:#4E1A33;font-size:22px;line-height:1.25">${seguro(assunto)}</h1>`, paragrafo(oi), ...paragrafos.map(paragrafo), '<p style="margin:0 0 6px"><strong>O que você comprou</strong></p>', listaHtml(itens),
      `<p style="margin:20px 0"><a href="${seguro(link)}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#4E1A33;color:#fff;text-decoration:none;font-weight:bold">Ver o pedido</a></p>`,
      `<p style="margin:0 0 14px">Ficou com dúvida? <a href="${zap}" style="color:#4E1A33">Chame no WhatsApp</a>.</p>`, `<p style="margin:0;color:#6B4A5B;font-size:14px">${seguro(LOJA.nome)}</p>`]),
  };
}

/** O mesmo aviso do celular e do e-mail dos donos: número, peças e valor. Nada de quem comprou. */
function paraOsDonos(p, site) {
  const itens = p.itens.map(semNome);
  return { titulo: `${teste(p)}pedido pago ${p.numero}`.replace(/^p/, 'P'), texto: `${itens.join('\n')}\nTotal: ${reais(p.total)}`, itens, painel: `${site}/painel/` };
}

/* ---------- envio */

async function noCelular(p, { env, site }) {
  const a = paraOsDonos(p, site);
  /* título só com letra sem acento: cabeçalho de HTTP não leva acento com segurança. O texto vai no corpo, em UTF-8 */
  return buscar(`${(env.NTFY_API || 'https://ntfy.sh').replace(/\/+$/, '')}/${canalDe(env)}`, { method: 'POST', headers: { Title: a.titulo, Click: a.painel, 'Content-Type': 'text/plain; charset=utf-8' }, body: a.texto }, TEMPO);
}

async function porEmail(env, para, conteudo, repete) {
  return buscar(`${(env.RESEND_API || 'https://api.resend.com').replace(/\/+$/, '')}/emails`, {
    method: 'POST',
    /* o Resend recusa chamada sem User-Agent; a Idempotency-Key segura a repetição do lado deles por 24 horas */
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'User-Agent': 'Lilla em 3D 1.0', 'Idempotency-Key': repete },
    body: JSON.stringify({ from: env.EMAIL_DE, to: para, ...conteudo }),
  }, TEMPO);
}

/** Manda uma vez só. O contador sobe antes do envio, então duas chamadas ao mesmo tempo não mandam dois avisos. */
async function umaVez(ctx, p, qual, mandar) {
  const chave = `aviso:${p.numero}:${p.situacao}:${qual}`;
  if (await ctx.guarda.somar(chave, 1) !== 1) return;
  try {
    const r = await mandar(chave);
    if (!r.ok) throw new Error(`respondeu ${r.status}`);
  } catch (e) {
    /* no registro vai o número do pedido e o motivo, nunca o e-mail nem o nome */
    console.error('aviso', qual, p.numero, p.situacao, e.name === 'TimeoutError' ? 'passou de 4 segundos' : e.message);
  }
}

export async function aoMudar(de, p, ctx) {
  const { env } = ctx, site = ctx.site || ctx.url.origin, filas = [];
  /* voltar um passo no painel não é novidade para ninguém */
  const novo = { pago: ['aguardando', 'cancelado'].includes(de), enviado: de !== 'entregue', entregue: true }[p.situacao];
  if (!novo) return;
  if (p.situacao === 'pago') {
    if (canalDe(env)) filas.push(umaVez(ctx, p, 'celular', () => noCelular(p, { env, site })));
    else if (env.AVISO_CANAL) console.error('aviso', 'AVISO_CANAL precisa ter de 16 a 64 letras, números, - ou _. O aviso no celular está desligado.');
    if (temEmail(env) && emails(env.EMAIL_DONOS).length) {
      const a = paraOsDonos(p, site);
      filas.push(umaVez(ctx, p, 'donos', (chave) => porEmail(env, emails(env.EMAIL_DONOS), {
        subject: a.titulo, text: `${a.texto}\n\nAbrir o painel: ${a.painel}`,
        html: pagina([`<h1 style="margin:0 0 16px;color:#4E1A33;font-size:22px">${seguro(a.titulo)}</h1>`, listaHtml(a.itens), paragrafo(`Total: ${reais(p.total)}`), `<p style="margin:0"><a href="${seguro(a.painel)}" style="color:#4E1A33">Abrir o painel</a></p>`]),
      }, chave)));
    }
  }
  /* sem o Mercado Pago ligado, quem tem o link de teste marca pedido como pago à vontade: aí o e-mail só vai para endereço dos donos */
  const para = p.cliente.email, deMentira = p.pagamento.simulado || (p.modo === 'teste' && !env.MP_ACCESS_TOKEN), podeCliente = para && (!deMentira || emails(env.EMAIL_DONOS).includes(para));
  if (temEmail(env) && podeCliente) filas.push(umaVez(ctx, p, 'cliente', (chave) => porEmail(env, [para], paraQuemComprou(p, site), chave)));
  await Promise.allSettled(filas);
}

export const rotas = {
  /* o painel mostra o que está ligado */
  'GET painel/avisos': async (ctx) => {
    await ctx.exigirPainel();
    return new Response(JSON.stringify(estado(ctx.env)), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  },
};
