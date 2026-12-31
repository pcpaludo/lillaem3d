/* CEP e entrega: retirar, entregar em Sinop ou mandar pelos Correios (SuperFrete). */
import { LOJA } from './dados.js';
import { Aviso, buscar, limpar, soDigitos } from './util.js';
import { diasPreparo, escolherCaixa } from './precos.js';
import { previsao } from './datas.js';

const semAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const UFS = ['AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'];

/** Estado pela faixa do CEP, para quando a consulta de fora não responde. */
function ufDoCep(cep) {
  const n = Number(cep.slice(0, 5));
  const faixas = [[1000, 19999, 'SP'], [20000, 28999, 'RJ'], [29000, 29999, 'ES'], [30000, 39999, 'MG'], [40000, 48999, 'BA'], [49000, 49999, 'SE'], [50000, 56999, 'PE'], [57000, 57999, 'AL'],
    [58000, 58999, 'PB'], [59000, 59999, 'RN'], [60000, 63999, 'CE'], [64000, 64999, 'PI'], [65000, 65999, 'MA'], [66000, 68899, 'PA'], [68900, 68999, 'AP'], [69000, 69299, 'AM'], [69300, 69399, 'RR'],
    [69400, 69899, 'AM'], [69900, 69999, 'AC'], [70000, 72799, 'DF'], [72800, 72999, 'GO'], [73000, 73699, 'DF'], [73700, 76799, 'GO'], [76800, 76999, 'RO'], [77000, 77999, 'TO'], [78000, 78899, 'MT'],
    [78900, 78999, 'RO'], [79000, 79999, 'MS'], [80000, 87999, 'PR'], [88000, 89999, 'SC'], [90000, 99999, 'RS']];
  return faixas.find(([a, b]) => n >= a && n <= b)?.[2] || '';
}

export function cepLimpo(v) {
  const c = soDigitos(v);
  if (c.length !== 8) throw new Aviso('O CEP tem 8 números.', 422, { campo: 'cep' });
  return c;
}

/** Endereço do CEP. Se os dois serviços falharem, devolve só o estado e a pessoa completa o resto. */
export async function consultarCep(cep, env) {
  const de = {};
  const base = env.CEP_API;
  const tentativas = [
    [`${base || 'https://viacep.com.br'}/ws/${cep}/json/`, (d) => (d.erro ? 'nao' : { cidade: d.localidade, uf: d.uf, bairro: d.bairro, rua: d.logradouro })],
    [`${base || 'https://brasilapi.com.br'}/api/cep/v1/${cep}`, (d) => ({ cidade: d.city, uf: d.state, bairro: d.neighborhood, rua: d.street })],
  ];
  let negou = 0;
  for (const [url, ler] of tentativas) {
    try {
      const r = await buscar(url, { headers: { Accept: 'application/json' } }, 4000);
      if (r.status === 404 || r.status === 400) { negou++; continue; }
      if (!r.ok) continue;
      const d = ler(await r.json());
      if (d === 'nao') { negou++; continue; }
      if (d.cidade && UFS.includes(d.uf)) { Object.assign(de, d); break; }
    } catch { /* fora do ar ou lento: tenta o próximo */ }
  }
  if (!de.cidade && negou === tentativas.length) throw new Aviso('Não achamos esse CEP. Confira os números.', 404, { campo: 'cep' });
  const uf = de.uf || ufDoCep(cep);
  if (!uf) throw new Aviso('Não achamos esse CEP. Confira os números.', 404, { campo: 'cep' });
  const cidade = limpar(de.cidade, 80);
  /* 78550-000 a 78559-999 é tudo Sinop: serve para quando a consulta não respondeu */
  const sinop = cidade ? uf === LOJA.uf && semAcento(cidade) === semAcento(LOJA.cidade) : /^7855/.test(cep);
  return { cep, cidade: cidade || (sinop ? LOJA.cidade : ''), uf, bairro: limpar(de.bairro, 80), rua: limpar(de.rua, 120), sinop };
}

/* ---------- Correios */

const SERVICOS = { 1: 'PAC', 2: 'SEDEX', 17: 'Mini Envios' };
const centavos = (v) => Math.round(Number(String(v).replace(',', '.')) * 100);

async function superfrete(caixa, cep, env) {
  const url = `${env.SUPERFRETE_API || 'https://api.superfrete.com'}/api/v0/calculator`;
  /* a mesma cotação vale por 30 minutos: o preço que a pessoa viu é o que ela paga */
  const guarda = new Request(`https://frete.lilla.interno/${cep}/${caixa.comprimento}x${caixa.largura}x${caixa.altura}/${caixa.gramas}`);
  const cofre = await caches.open('frete');
  const achou = await cofre.match(guarda);
  if (achou) return achou.json();
  const r = await buscar(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.SUPERFRETE_TOKEN}`, 'Content-Type': 'application/json', Accept: 'application/json',
      'User-Agent': `Lilla em 3D 1.0 (${env.LOJA_EMAIL || LOJA.site})`,
    },
    body: JSON.stringify({
      from: { postal_code: soDigitos(env.LOJA_CEP) || LOJA.cep }, to: { postal_code: cep }, services: Object.keys(SERVICOS).join(','),
      options: { own_hand: false, receipt: false, insurance_value: 0, use_insurance_value: false },
      package: { height: caixa.altura, width: caixa.largura, length: caixa.comprimento, weight: caixa.gramas / 1000 },
    }),
  }, 12000);
  if (!r.ok) throw new Error(`SuperFrete respondeu ${r.status}`);
  const lista = await r.json();
  const opcoes = (Array.isArray(lista) ? lista : []).filter((s) => !s.has_error && !s.error && SERVICOS[s.id] && centavos(s.price) > 0).map((s) => ({
    id: String(s.id), nome: SERVICOS[s.id], preco: centavos(s.price), dias: Math.max(1, Number(s.delivery_range?.max ?? s.delivery_time) || 0),
  }));
  if (!opcoes.length) throw new Error('SuperFrete não devolveu nenhum envio');
  await cofre.put(guarda, new Response(JSON.stringify(opcoes), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=1800' } }));
  return opcoes;
}

/** Valores de exemplo, só para a loja em teste sem a chave da SuperFrete. */
function exemplo(uf) {
  const [pac, dPac, sedex, dSedex] = uf === 'MT' ? [1271, 6, 1626, 2] : ['MS', 'GO', 'DF', 'RO', 'TO'].includes(uf) ? [1990, 8, 2790, 4]
    : ['SP', 'PR', 'SC', 'RS', 'RJ', 'MG', 'ES'].includes(uf) ? [2450, 10, 5290, 5] : [3190, 14, 6990, 7];
  return [{ id: '1', nome: 'PAC', preco: pac, dias: dPac }, { id: '2', nome: 'SEDEX', preco: sedex, dias: dSedex }];
}

/** As formas de receber o que está na sacola. */
export async function opcoesDeEntrega(linhas, lugar, env) {
  const preparo = diasPreparo(linhas);
  const pronto = previsao(preparo, 0);
  if (lugar.sinop) {
    return {
      preparo, exemplo: false,
      opcoes: [{ tipo: 'sinop', id: 'sinop', nome: `Entrega em ${LOJA.cidade}`, preco: LOJA.sinop.entregar, dias: 0, ate: pronto }],
    };
  }
  const caixa = escolherCaixa(linhas);
  let lista, deExemplo = false;
  if (env.SUPERFRETE_TOKEN) {
    try { lista = await superfrete(caixa, lugar.cep, env); } catch (e) {
      console.error('frete', e.message);
      throw new Aviso('O cálculo do frete não respondeu. Tente de novo em um minuto ou feche pelo WhatsApp.', 503);
    }
  } else if (LOJA.modo === 'teste') { lista = exemplo(lugar.uf); deExemplo = true; } else throw new Aviso('O cálculo do frete está fora do ar. Feche o pedido pelo WhatsApp.', 503);
  return {
    preparo, exemplo: deExemplo, caixa,
    opcoes: lista.map((o) => ({ tipo: 'correios', ...o, ate: previsao(preparo, o.dias) })).sort((a, b) => a.preco - b.preco),
  };
}

/** Confere o endereço e a forma de entrega escolhida. Devolve o que fica gravado no pedido. */
export async function conferirEntrega(e, linhas, env) {
  const preparo = diasPreparo(linhas);
  if (e?.tipo === 'retirar') return { tipo: 'retirar', nome: `Retirada em ${LOJA.cidade}`, preco: LOJA.sinop.retirar, preparo, ate: previsao(preparo, 0) };
  const lugar = await consultarCep(cepLimpo(e?.cep), env);
  const { opcoes, exemplo: deExemplo, caixa } = await opcoesDeEntrega(linhas, lugar, env);
  const o = opcoes.find((x) => x.id === String(e?.id ?? ''));
  if (!o) throw new Aviso('Escolha como quer receber.', 422, { campo: 'entrega', opcoes });
  const endereco = {
    cep: lugar.cep, rua: limpar(e.rua, 120), numero: limpar(e.numero, 12), complemento: limpar(e.complemento, 60), bairro: limpar(e.bairro, 80),
    /* cidade e estado vêm do CEP; só vale o que a pessoa digitou quando a consulta não soube dizer */
    cidade: lugar.cidade || limpar(e.cidade, 80), uf: lugar.uf,
  };
  for (const [campo, nome] of [['rua', 'a rua'], ['numero', 'o número'], ['bairro', 'o bairro'], ['cidade', 'a cidade']]) {
    if (!endereco[campo]) throw new Aviso(`Falta ${nome} do endereço.`, 422, { campo });
  }
  return { tipo: o.tipo, servico: o.id, nome: o.nome, preco: o.preco, preparo, dias: o.dias, ate: o.ate, endereco, ...(caixa ? { caixa } : {}), ...(deExemplo ? { exemplo: true } : {}) };
}
