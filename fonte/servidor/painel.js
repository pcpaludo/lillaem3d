/* O painel de pedidos: entrar com senha, ver a fila e mudar a situação. */
import { LOJA } from './dados.js';
import { Aviso, agora, base64url, hmac, iguais, json, lerCookie, limpar } from './util.js';
import { SITUACOES, marcar, mudar } from './pedidos.js';
import { descrever } from './precos.js';
import { cancelarPix } from './pagamento.js';
import { hojeSinop, iso, somarUteis } from './datas.js';

const COOKIE = 'lilla_painel', DIAS = 14;

/** A loja em teste sem senha abre o painel direto, mas só mostra os pedidos feitos com o mesmo link de teste. */
export const semSenha = (env) => LOJA.modo === 'teste' && !env.PAINEL_SENHA;

const assinar = async (senha, ate) => base64url(await hmac(`painel:${senha}`, String(ate)));

export async function entrar(corpo, { armazem, env, quem }) {
  if (semSenha(env)) return json({ ok: true });
  if (!env.PAINEL_SENHA || env.PAINEL_SENHA.length < 10) throw new Aviso('Falta criar a senha do painel no Cloudflare, com 10 letras ou mais.', 503);
  const vezes = await armazem.contar(`senha:${quem}`, 900), geral = await armazem.contar('senha:todos', 900);
  if (vezes > 6 || geral > 200) throw new Aviso('Muitas tentativas. Espere 15 minutos.', 429);
  if (!(await iguais(String(corpo.senha ?? ''), env.PAINEL_SENHA))) throw new Aviso('Senha errada.', 401);
  await armazem.zerar(`senha:${quem}`);
  const ate = Date.now() + DIAS * 86400000;
  return json({ ok: true }, 200, { 'Set-Cookie': `${COOKIE}=${ate}.${await assinar(env.PAINEL_SENHA, ate)}; Path=/api/painel; Max-Age=${DIAS * 86400}; HttpOnly; Secure; SameSite=Strict` });
}

export const sair = () => json({ ok: true }, 200, { 'Set-Cookie': `${COOKIE}=; Path=/api/painel; Max-Age=0; HttpOnly; Secure; SameSite=Strict` });

export async function exigirEntrada(pedido, env) {
  if (semSenha(env)) return;
  const [ate, sinal] = lerCookie(pedido, COOKIE).split('.');
  if (!env.PAINEL_SENHA || !ate || !sinal || Number(ate) < Date.now() || !(await iguais(sinal, await assinar(env.PAINEL_SENHA, ate)))) throw new Aviso('Entre de novo no painel.', 401);
}

const atras = (dias) => new Date(Date.now() - dias * 86400000).toISOString();

/** Tira do pedido tudo o que é da pessoa. Fica só a conta. */
function esquecer(x) {
  x.cliente = { nome: 'Dados apagados', telefone: '', email: '' };
  if (x.entrega.endereco) x.entrega.endereco = { cidade: x.entrega.endereco.cidade, uf: x.entrega.endereco.uf };
  x.itens = x.itens.map(({ gravar, ...l }) => l); x.recado = ''; x.nota = ''; if (x.presente) x.presente.mensagem = ''; x.apagado = agora();
}

/** Uma vez por dia, quando alguém abre o painel: pedido sem pagamento há 7 dias é cancelado, e cancelado sem pagar há 90 dias perde os dados da pessoa. */
async function faxina(armazem) {
  if (await armazem.contar('faxina', 86400) > 1) return;
  for (const p of await armazem.listar({ situacoes: ['aguardando'], antes: atras(7), limite: 50 })) {
    await mudar(armazem, p.numero, (x) => { if (x.situacao !== 'aguardando' || x.pagamento.estado === 'incompleto') return false; marcar(x, 'cancelado', 'prazo'); return true; });
  }
  for (const p of await armazem.listar({ situacoes: ['cancelado'], antes: atras(90), limite: 50 })) {
    if (!p.apagado && !p.pagamento.pagoEm) await mudar(armazem, p.numero, (x) => { esquecer(x); return true; });
  }
}

const inicioDoMes = () => { const t = new Date(Date.now() - 4 * 3600000); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1, 4)).toISOString(); };

const FILTROS = {
  fazer: ['pago'], fazendo: ['producao'], prontos: ['pronto'], enviados: ['enviado'], esperando: ['aguardando'], fechados: ['entregue', 'cancelado', 'devolvido'], todos: [],
};

export async function listar(url, { armazem, env, grupo }) {
  if (env.DB) try { await faxina(armazem); } catch (e) { console.error('faxina', e.message); }
  const g = semSenha(env) ? grupo : undefined, filtro = url.searchParams.get('filtro') || 'fazer', busca = limpar(url.searchParams.get('busca'), 60);
  const [lista, contas] = await Promise.all([
    armazem.listar({ situacoes: busca || !Object.hasOwn(FILTROS, filtro) ? [] : FILTROS[filtro], busca, grupo: g, antes: url.searchParams.get('antes') || undefined }),
    armazem.contas({ grupo: g, desde: inicioDoMes() }),
  ]);
  const n = (f) => FILTROS[f].reduce((s, x) => s + (contas.situacoes[x] || 0), 0);
  return json({
    pedidos: lista.map(paraPainel), contas: Object.fromEntries(Object.keys(FILTROS).map((f) => [f, f === 'todos' ? Object.values(contas.situacoes).reduce((a, b) => a + b, 0) : n(f)])),
    mes: contas.mes, modo: LOJA.modo, temporario: !env.DB, faltas: faltas(env),
  });
}

/** O que ainda falta configurar para vender de verdade. Só diz se existe, nunca mostra o valor. */
export function faltas(env) {
  const f = [];
  if (!env.DB) f.push('banco');
  if (!env.MP_ACCESS_TOKEN) f.push('mercadopago');
  if (!env.SUPERFRETE_TOKEN) f.push('superfrete');
  if (!env.PAINEL_SENHA) f.push('senha');
  if (!LOJA.vendedor) f.push('vendedor');
  return f;
}

function paraPainel(p) {
  const { chave, repete, grupo, ...resto } = p;
  const { copia, qr, link, ...pagamento } = p.pagamento;
  /* o dia em que precisa sair: conta do pagamento, não do dia do pedido */
  const sai = pagamento.pagoEm ? iso(somarUteis(hojeSinop(new Date(pagamento.pagoEm)), p.entrega.preparo)) : null;
  return { ...resto, pagamento, sai, atrasado: !!sai && ['pago', 'producao', 'pronto'].includes(p.situacao) && sai < iso(hojeSinop()), acompanhar: `/pedido/?p=${p.numero}&c=${chave}`, texto: p.itens.map(descrever) };
}

/** Para onde cada situação pode ir. */
const PASSOS = {
  aguardando: ['pago', 'cancelado'], pago: ['producao', 'pronto', 'cancelado', 'devolvido'], producao: ['pronto', 'pago', 'cancelado', 'devolvido'], pronto: ['enviado', 'entregue', 'producao', 'cancelado', 'devolvido'],
  enviado: ['entregue', 'pronto', 'devolvido'], entregue: ['enviado', 'pronto', 'devolvido'], cancelado: ['pago', 'aguardando'], devolvido: [],
};

export async function mexer(corpo, { armazem, env, grupo, guarda }) {
  const numero = String(corpo.numero || '').toUpperCase();
  const p = await mudar(armazem, numero, async (x) => {
    if (semSenha(env) && (x.grupo || '') !== grupo) throw new Aviso('Pedido não encontrado.', 404);
    switch (corpo.acao) {
      case 'situacao': {
        if (!SITUACOES.includes(corpo.para) || !PASSOS[x.situacao].includes(corpo.para)) throw new Aviso('Este pedido não pode ir para essa situação.', 409);
        if (corpo.para === 'enviado') {
          x.rastreio = limpar(corpo.rastreio, 40).toUpperCase().replace(/\s/g, '');
          if (x.rastreio && !/^[A-Z0-9-]{6,40}$/.test(x.rastreio)) throw new Aviso('Confira o código de rastreio.', 422, { campo: 'rastreio' });
        }
        if (x.situacao === 'aguardando') await cancelarPix(x.pagamento, env);
        if (corpo.para === 'pago' && x.situacao === 'aguardando') {
          x.pagamento = { meio: 'fora', estado: 'aprovado', pagoEm: agora(), valor: x.total };
        }
        marcar(x, corpo.para, 'painel');
        return true;
      }
      case 'nota': x.nota = limpar(corpo.nota, 500); return true;
      case 'rastreio':
        x.rastreio = limpar(corpo.rastreio, 40).toUpperCase().replace(/\s/g, '');
        if (x.rastreio && !/^[A-Z0-9-]{6,40}$/.test(x.rastreio)) throw new Aviso('Confira o código de rastreio.', 422, { campo: 'rastreio' });
        return true;
      case 'apagar': {
        /* pedido da pessoa para sumir com os dados dela, ou limpeza de pedido antigo: fica só a conta */
        if (!['entregue', 'cancelado', 'devolvido'].includes(x.situacao)) throw new Aviso('Os dados só podem ser apagados depois que o pedido fecha.', 409);
        esquecer(x);
        return true;
      }
      default: throw new Aviso('Ação desconhecida.', 400);
    }
  });
  if (corpo.acao === 'apagar') for (const l of p.itens) await guarda.tirar(`avaliacao|${l.slug}|${p.numero}`);
  return json({ pedido: paraPainel(p) });
}
