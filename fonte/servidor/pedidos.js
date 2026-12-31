/* O caminho do pedido: nasce esperando pagamento, é pago, produzido, enviado e entregue. */
import { LOJA } from './dados.js';
import { Aviso, agora, aleatorio, cpfValido, limpar, novoNumero, soDigitos } from './util.js';
import { conferirItens } from './precos.js';
import { conferirEntrega } from './frete.js';
import { MODULOS } from './extras.js';
import { cancelarPix, criarCartao, criarPix, lerPagamento, procurarPagamento, simulado } from './pagamento.js';

export const SITUACOES = ['aguardando', 'pago', 'producao', 'pronto', 'enviado', 'entregue', 'cancelado', 'devolvido'];

function conferirCliente(c, entrega) {
  const nome = limpar(c?.nome, 90), email = limpar(c?.email, 120).toLowerCase(), cpf = soDigitos(c?.cpf);
  let telefone = soDigitos(c?.telefone);
  if (telefone.length > 11 && telefone.startsWith('55')) telefone = telefone.slice(2);
  if (nome.split(' ').length < 2 || nome.length < 5) throw new Aviso('Escreva o nome e o sobrenome.', 422, { campo: 'nome' });
  if (!/^[1-9][1-9](9\d{8}|[2-5]\d{7})$/.test(telefone)) throw new Aviso('Confira o WhatsApp, com o DDD.', 422, { campo: 'telefone' });
  if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(email)) throw new Aviso('Confira o e-mail.', 422, { campo: 'email' });
  /* os Correios pedem o CPF de quem recebe; para Sinop não precisa */
  if (entrega.tipo === 'correios' && !cpfValido(cpf)) throw new Aviso('Confira o CPF. Os Correios pedem na etiqueta.', 422, { campo: 'cpf' });
  return { nome, telefone, email, ...(entrega.tipo === 'correios' ? { cpf } : {}) };
}

const marcar = (p, situacao, por) => { p.situacao = situacao; p.historico.push({ quando: agora(), situacao, por }); };

/** Lê, muda e grava. Se outra pessoa gravou no meio do caminho, lê de novo e repete. */
export async function mudar(armazem, numero, fazer) {
  for (let i = 0; i < 4; i++) {
    const p = await armazem.achar(numero);
    if (!p) throw new Aviso('Pedido não encontrado.', 404);
    const de = p.situacao;
    if ((await fazer(p)) === false) return p;
    p.atualizado = agora();
    if (await armazem.salvar(p)) {
      const novo = await armazem.achar(numero);
      if (novo.situacao !== de) await armazem.aoMudar?.(de, novo);
      return novo;
    }
  }
  throw new Aviso('O pedido está sendo mexido por outra pessoa. Tente de novo.', 409);
}

async function gerarPagamento(p, meio, env, site) {
  p.tentativas = (p.tentativas || 0) + 1;
  await cancelarPix(p.pagamento, env);
  try {
    p.pagamento = { ...(meio === 'pix' ? await criarPix(p, env, site) : await criarCartao(p, env, site)), criado: agora() };
  } catch (e) {
    if (e instanceof Aviso) throw e;
    console.error('pagamento', p.numero, e.message);
    p.pagamento = { meio, estado: 'erro' };
  }
}

export async function criarPedido(corpo, { armazem, env, site, grupo, antesDeCriar }) {
  const repete = /^[\w-]{16,60}$/.test(corpo.repete || '') ? corpo.repete : null;
  if (repete) {
    /* clique duplo ou internet que caiu na volta: devolve o mesmo pedido em vez de criar outro */
    const ja = await armazem.acharRepetido(repete);
    if (ja) return ja;
  }
  const meio = corpo.pagamento === 'cartao' ? 'cartao' : 'pix';
  const { linhas, subtotal } = conferirItens(corpo.itens);
  const entrega = await conferirEntrega(corpo.entrega, linhas, env);
  const cliente = conferirCliente(corpo.cliente, entrega);
  const base = {
    chave: aleatorio(16), ...(repete ? { repete } : {}), ...(grupo ? { grupo } : {}), modo: LOJA.modo, criado: agora(), atualizado: agora(), situacao: 'aguardando',
    cliente, itens: linhas, subtotal, frete: entrega.preco, desconto: 0, total: subtotal + entrega.preco, entrega, recado: limpar(corpo.recado, 300), nota: '', rastreio: '', tentativas: 0,
    historico: [{ quando: agora(), situacao: 'aguardando', por: 'cliente' }], pagamento: { meio, estado: 'pendente' },
  };
  await antesDeCriar?.(base, corpo);
  base.desconto = Math.min(Math.max(0, Math.round(base.desconto || 0)), subtotal);
  base.total = subtotal + entrega.preco - base.desconto;
  if (Number.isInteger(corpo.total) && corpo.total !== base.total) {
    throw new Aviso('O valor mudou desde que você abriu a página. Confira o total antes de pagar.', 409, { campo: 'total', subtotal, frete: entrega.preco, desconto: base.desconto, total: base.total });
  }
  for (let i = 0; i < 5; i++) {
    const p = { ...base, numero: novoNumero() };
    if (!(await armazem.criar(p))) {
      const ja = repete && await armazem.acharRepetido(repete);
      if (ja) return ja;
      continue;
    }
    return mudar(armazem, p.numero, (x) => gerarPagamento(x, meio, env, site));
  }
  throw new Aviso('Não conseguimos abrir o pedido agora. Tente de novo.', 503);
}

/** Pagar de novo: Pix vencido, cartão recusado ou quem quer trocar a forma de pagar. */
export async function pagarDeNovo(p, meio, { armazem, env, site }) {
  if (p.situacao !== 'aguardando') throw new Aviso('Este pedido não está esperando pagamento.', 409);
  if (p.tentativas >= 12) throw new Aviso('Foram muitas tentativas neste pedido. Chame no WhatsApp que resolvemos.', 429);
  return mudar(armazem, p.numero, (x) => (x.situacao === 'aguardando' ? gerarPagamento(x, meio === 'cartao' ? 'cartao' : 'pix', env, site) : false));
}

/** Aplica no pedido o que o Mercado Pago (ou o teste) disse. Nunca anda para trás. */
export async function aplicarPagamento(armazem, numero, r) {
  return mudar(armazem, numero, (p) => {
    const a = p.pagamento;
    if (r.estado === 'aprovado') {
      if (r.moeda && r.moeda !== 'BRL') return false;
      if (p.situacao === 'cancelado' && a.estado === 'aprovado' && a.id === r.id) return false;
      if (p.situacao !== 'aguardando' && p.situacao !== 'cancelado') {
        /* segundo pagamento no mesmo pedido: o painel avisa para devolver */
        if (a.id === r.id || p.sobra?.some((x) => x.id === r.id)) return false;
        p.sobra = [...(p.sobra || []), { id: r.id, valor: r.valor, quando: r.quando || agora() }];
        return true;
      }
      if (r.valor < p.total) {
        if (a.estado === 'incompleto') return false;
        p.pagamento = { ...a, estado: 'incompleto', id: r.id, valor: r.valor };
        return true;
      }
      p.pagamento = { ...a, meio: r.meio || a.meio, estado: 'aprovado', id: r.id, valor: r.valor, pagoEm: r.quando || agora() };
      delete p.pagamento.qr; delete p.pagamento.copia; delete p.pagamento.link;
      marcar(p, 'pago', 'pagamento');
      return true;
    }
    if (r.estado === 'devolvido') {
      if (p.sobra?.some((x) => x.id === r.id)) { p.sobra = p.sobra.filter((x) => x.id !== r.id); return true; }
      if (p.situacao === 'devolvido' || p.situacao === 'aguardando') return false;
      p.pagamento = { ...a, estado: 'devolvido' };
      marcar(p, 'devolvido', 'pagamento');
      return true;
    }
    if (p.situacao !== 'aguardando' || a.estado === r.estado || a.estado === 'incompleto') return false;
    /* um Pix antigo que venceu não derruba o Pix novo; cartão recusado vale para a preferência atual */
    if (a.meio === 'pix' && r.id !== a.id) return false;
    if (r.estado === 'pendente') return false;
    p.pagamento = { ...a, estado: r.estado };
    return true;
  });
}

/** Pergunta ao Mercado Pago como está o pagamento. É o plano B para quando o aviso deles atrasa. */
export async function conferirPagamento(p, { armazem, env, forcar }) {
  if (p.situacao !== 'aguardando' || simulado(env) || !env.MP_ACCESS_TOKEN || p.pagamento.simulado || p.pagamento.estado === 'erro') return p;
  if (!forcar && await armazem.contar(`mp:${p.numero}`, 8) > 1) return p;
  try {
    const r = await procurarPagamento(p.numero, env);
    if (r) return aplicarPagamento(armazem, p.numero, r);
  } catch (e) { console.error('conferir', p.numero, e.message); }
  return p;
}

export async function receberAviso(id, { armazem, env }) {
  const r = await lerPagamento(id, env);
  if (!/^[2-9A-Z]{6}$/.test(r.pedido || '')) return false;
  if (!(await armazem.achar(r.pedido))) return false;
  await aplicarPagamento(armazem, r.pedido, r);
  return true;
}

/** Pedidos que ainda podem ser pagos: seguram peça e cupom até o Pix vencer (24 h) ou o link do cartão (72 h). */
export const vivos = async (p, { armazem, env, grupo }) => (await armazem.listar({ situacoes: ['aguardando'], limite: 500, ...(env.DB ? {} : { grupo }) })).filter((x) => x.numero !== p.numero && (x.pagamento.expira || new Date(Date.parse(x.atualizado) + 2592e5).toISOString()) > agora());

const venceu = (p) => p.pagamento.meio === 'pix' && p.pagamento.expira && p.pagamento.expira < agora();

/** O que aparece para quem comprou. O CPF não volta para a tela. */
export function paraCliente(p) {
  const g = p.pagamento, e = p.entrega;
  const estado = p.situacao === 'aguardando' && g.estado === 'pendente' && venceu(p) ? 'vencido' : g.estado;
  return {
    numero: p.numero, criado: p.criado, modo: p.modo, situacao: p.situacao, itens: p.itens, subtotal: p.subtotal, frete: p.frete, total: p.total, recado: p.recado,
    cliente: { nome: p.cliente.nome.split(' ')[0], email: p.cliente.email, telefone: p.cliente.telefone },
    entrega: { tipo: e.tipo, nome: e.nome, ate: e.ate, preparo: e.preparo, endereco: e.endereco },
    pagamento: { meio: g.meio, estado, simulado: g.simulado, ...(p.situacao === 'aguardando' && estado !== 'vencido' ? { copia: g.copia, qr: g.qr, link: g.link, expira: g.expira } : {}), pagoEm: g.pagoEm },
    desconto: p.desconto || 0, ...Object.assign({}, ...MODULOS.map((m) => m.paraCliente?.(p) || {})), rastreio: p.rastreio, historico: p.historico.map(({ quando, situacao }) => ({ quando, situacao })),
  };
}

export { marcar };
