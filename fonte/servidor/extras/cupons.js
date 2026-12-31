/* Cupons de desconto, criados pelo painel. Nasce sem nenhum. O desconto vale sobre as peças, nunca sobre a entrega.
   Fica guardado: 'cupom:<CODIGO>' = o cupom, os usos em 'cupom-uso:<CODIGO>' e a marca de cada pedido em 'cupom-pedido:<numero>'. */
import { Aviso, agora, json, limpar, reais, soDigitos } from '../util.js';
import { conferirItens } from '../precos.js';
import { hojeSinop, iso } from '../datas.js';
import { vivos } from '../pedidos.js';

const VENDIDO = ['pago', 'producao', 'pronto', 'enviado', 'entregue'];
const arrumar = (v) => limpar(v, 40).toUpperCase().replace(/\s/g, '');
const VALE = /^[A-Z0-9]{3,20}$/;
const dizer = (c) => `${c.tipo === 'reais' ? reais(c.valor) : `${c.valor}%`} de desconto nas peças`;
const recusar = (texto, extra) => { throw new Aviso(texto, 422, { campo: 'cupom', ...extra }); };
const dataBr = (d) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

/** O desconto em centavos, sempre calculado aqui e nunca maior que as peças. */
const quanto = (c, subtotal) => Math.min(subtotal, c.tipo === 'reais' ? c.valor : Math.round(subtotal * c.valor / 100));

/** Lê o cupom e confere tudo o que dá para conferir sem saber quem está comprando. */
async function conferir(escrito, subtotal, guarda) {
  const codigo = arrumar(escrito);
  if (!codigo) recusar('Escreva o código do cupom.');
  const c = VALE.test(codigo) ? await guarda.ler(`cupom:${codigo}`) : null;
  if (!c) recusar('Este cupom não existe. Confira as letras e os números.');
  if (c.pausado) recusar(`O cupom ${codigo} não está valendo agora.`);
  if (c.ate && c.ate < iso(hojeSinop())) recusar(`O cupom ${codigo} venceu em ${dataBr(c.ate)}.`);
  if (c.limite && ((await guarda.numeros(`cupom-uso:${codigo}`))[`cupom-uso:${codigo}`] || 0) >= c.limite) recusar(`O cupom ${codigo} esgotou.`);
  if (c.minimo && subtotal < c.minimo) recusar(`O cupom ${codigo} vale a partir de ${reais(c.minimo)} em peças. Faltam ${reais(c.minimo - subtotal)}.`, { minimo: c.minimo });
  return { c, codigo, desconto: quanto(c, subtotal) };
}

/** Já comprou antes? Vale o WhatsApp, em pedido pago. */
async function jaComprou(telefone, { armazem, env, grupo }) {
  const antigos = await armazem.listar({ situacoes: VENDIDO, busca: telefone, limite: 20, ...(env.DB ? {} : { grupo }) });
  return antigos.some((p) => p.cliente.telefone === telefone);
}

export async function antesDeCriar(p, corpo, ctx) {
  if (corpo.cupom === undefined || corpo.cupom === null || corpo.cupom === '') return;
  const { c, codigo, desconto } = await conferir(corpo.cupom, p.subtotal, ctx.guarda);
  const presos = c.limite || c.primeira ? (await vivos(p, ctx)).filter((x) => x.cupom === codigo) : [];
  const meu = presos.find((x) => x.cliente?.telefone === p.cliente.telefone);
  if (meu && (c.limite || c.primeira)) recusar(`O cupom ${codigo} já está em outro pedido seu, que espera o pagamento. Pague por ele, ou tire o cupom daqui.`);
  if (c.limite && presos.length + ((await ctx.guarda.numeros(`cupom-uso:${codigo}`))[`cupom-uso:${codigo}`] || 0) >= c.limite) recusar(`O cupom ${codigo} esgotou.`);
  if (c.primeira && await jaComprou(p.cliente.telefone, ctx)) recusar(`O cupom ${codigo} vale só na primeira compra. Tire o cupom para continuar.`);
  if (p.subtotal - desconto + p.frete <= 0) recusar(`Com o cupom ${codigo} não sobra valor para pagar pelo site. Chame no WhatsApp que fechamos por lá.`);
  p.cupom = codigo;
  p.desconto = (p.desconto || 0) + desconto;
}

/** O uso conta quando o pedido é pago, uma vez só, e volta se ele for cancelado ou devolvido. */
export async function aoMudar(de, p, { guarda }) {
  if (!p.cupom) return;
  const marca = `cupom-pedido:${p.numero}`, pagou = VENDIDO.includes(p.situacao), desfez = ['cancelado', 'devolvido'].includes(p.situacao);
  if (pagou === VENDIDO.includes(de) || !pagou && !desfez) return;
  const passo = pagou ? 1 : -1;
  if (await guarda.somar(marca, passo) !== (pagou ? 1 : 0)) { await guarda.somar(marca, -passo); return; }
  await guarda.somar(`cupom-uso:${p.cupom}`, passo);
}

export const paraCliente = (p) => (p.cupom ? { cupom: p.cupom } : {});

async function lista(guarda) {
  const [todos, usos] = [await guarda.lista('cupom:'), await guarda.numeros('cupom-uso:')], hoje = iso(hojeSinop());
  return todos.map(({ valor: c }) => {
    const n = Math.max(0, usos[`cupom-uso:${c.codigo}`] || 0);
    return { ...c, usos: n, texto: dizer(c), estado: c.pausado ? 'pausado' : c.ate && c.ate < hoje ? 'vencido' : c.limite && n >= c.limite ? 'esgotado' : 'valendo' };
  }).sort((a, b) => (a.criado < b.criado ? 1 : -1));
}

/** Confere o que a pessoa escreveu no painel. Valores em centavos; porcentagem em número inteiro. */
function montar(c) {
  const codigo = arrumar(c.codigo), tipo = c.tipo === 'reais' ? 'reais' : 'por', erro = (t, campo) => { throw new Aviso(t, 422, { campo }); };
  if (!VALE.test(codigo)) erro('O código tem de 3 a 20 letras e números, sem espaço nem acento.', 'codigo');
  if (!Number.isInteger(c.valor) || c.valor < 1 || c.valor > (tipo === 'reais' ? 100000 : 100)) erro(tipo === 'reais' ? 'O desconto em reais vai de R$ 0,01 a R$ 1.000.' : 'O desconto em % vai de 1 a 100, sem vírgula.', 'valor');
  const minimo = c.minimo ?? 0, limite = c.limite ?? 0, ate = c.ate || '';
  if (!Number.isInteger(minimo) || minimo < 0 || minimo > 1000000) erro('Confira o valor mínimo.', 'minimo');
  if (!Number.isInteger(limite) || limite < 0 || limite > 100000) erro('O limite de usos é um número inteiro.', 'limite');
  if (ate && (!/^\d{4}-\d{2}-\d{2}$/.test(ate) || Number.isNaN(Date.parse(ate)))) erro('Confira a data.', 'ate');
  if (ate && ate < iso(hojeSinop())) erro('A validade já passou. Escolha hoje ou outro dia.', 'ate');
  return { codigo, tipo, valor: c.valor, minimo, ate, limite, primeira: c.primeira === true, pausado: false, criado: agora() };
}

export const rotas = {
  /* a tela de fechar o pedido pergunta quanto o cupom tira. Quem cobra é o antesDeCriar, que faz a conta de novo */
  'POST cupom': async (ctx) => {
    await ctx.limitar('cupom', 60, 900); /* a tela confere de novo a cada mudança na sacola: menos que isso barra quem está só escolhendo */
    const c = await ctx.corpo(), { subtotal } = conferirItens(c.itens), achado = await conferir(c.codigo, subtotal, ctx.guarda), fone = soDigitos(c.telefone).slice(-11);
    if (achado.c.primeira && fone.length >= 10 && await jaComprou(fone, ctx)) recusar(`O cupom ${achado.codigo} vale só na primeira compra.`);
    return json({ codigo: achado.codigo, desconto: achado.desconto, texto: dizer(achado.c) + (achado.c.primeira ? ', na primeira compra' : '') });
  },

  'GET painel/cupons': async (ctx) => { await ctx.exigirPainel(); return json({ cupons: await lista(ctx.guarda) }); },

  'POST painel/cupom': async (ctx) => {
    await ctx.exigirPainel();
    const c = await ctx.corpo(), { guarda } = ctx, chave = `cupom:${arrumar(c.codigo)}`;
    if (c.acao === 'criar') {
      const novo = montar(c);
      if (await guarda.ler(chave)) throw new Aviso(`Já existe um cupom ${novo.codigo}. Escolha outro código.`, 409, { campo: 'codigo' });
      if ((await guarda.lista('cupom:')).length >= 100) throw new Aviso('São 100 cupons guardados. Apague os que não usa mais.', 409);
      /* código apagado e criado de novo começa a contar do zero */
      const uso = `cupom-uso:${novo.codigo}`, antigos = (await guarda.numeros(uso))[uso];
      if (antigos) await guarda.somar(uso, -antigos);
      await guarda.por(chave, novo);
    } else {
      const ja = await guarda.ler(chave);
      if (!ja) throw new Aviso('Este cupom não existe mais.', 404);
      if (c.acao === 'pausar' || c.acao === 'voltar') await guarda.por(chave, { ...ja, pausado: c.acao === 'pausar' });
      else if (c.acao === 'apagar') await guarda.tirar(chave);
      else throw new Aviso('Ação desconhecida.', 400);
    }
    return json({ cupons: await lista(guarda) });
  },
};
