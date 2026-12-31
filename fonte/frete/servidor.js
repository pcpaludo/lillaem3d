/* Calculadora de frete do site: GET /api/envio?cep=01310100&tamanho=p
   O preço vem na hora da SuperFrete, com a chave guardada no Cloudflare (SUPERFRETE_TOKEN). A chave nunca vai para o navegador.
   Os tamanhos de caixa ficam em fonte/site.json (envios) e chegam aqui pelo dados.js, que o build escreve.
   Conferido em 31/12/2026 em developers.superfrete.com: 1 PAC, 2 SEDEX, 17 Mini Envios, 3 Jadlog, 31 Loggi, 33 J&T. A SuperFrete não aceita o CEP geral da cidade (78550-000). */
import { ENVIOS, ORIGEM, SITE } from './dados.js';

const json = (d, status = 200, idade = 0) => new Response(JSON.stringify(d), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': idade ? `private, max-age=${idade}` : 'no-store' },
});
const erro = (texto, status) => json({ erro: texto }, status);
const centavos = (v) => Math.round(Number(String(v ?? '').replace(',', '.')) * 100);
const limpar = (t, n) => String(t ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

async function buscar(url, opcoes, espera) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), espera);
  try { return await fetch(url, { ...opcoes, signal: c.signal }); } finally { clearTimeout(t); }
}

/* freio simples: 40 contas a cada 10 minutos por pessoa, em cada servidor do Cloudflare */
const contas = new Map();
function passou(quem) {
  const agora = Date.now(), c = contas.get(quem);
  if (contas.size > 5000) contas.clear();
  if (!c || agora - c.de > 6e5) { contas.set(quem, { de: agora, n: 1 }); return false; }
  c.n += 1;
  return c.n > 40;
}

/** Cidade do CEP, em dois serviços. null: nenhum respondeu. false: o CEP não existe. */
async function lugarDoCep(cep, env) {
  const base = env.CEP_API;
  let negou = 0;
  for (const [url, ler] of [
    [`${base || 'https://viacep.com.br'}/ws/${cep}/json/`, (d) => !d.erro && { cidade: d.localidade, uf: d.uf }],
    [`${base || 'https://brasilapi.com.br'}/api/cep/v1/${cep}`, (d) => ({ cidade: d.city, uf: d.state })],
  ]) {
    try {
      const r = await buscar(url, { headers: { Accept: 'application/json' } }, 3500);
      if (r.status === 404 || r.status === 400) { negou += 1; continue; }
      if (!r.ok) continue;
      const d = ler(await r.json());
      if (!d) { negou += 1; continue; }
      if (d.cidade && /^[A-Z]{2}$/.test(d.uf || '')) return { cidade: limpar(d.cidade, 80), uf: d.uf };
    } catch { /* fora do ar ou lento: tenta o outro */ }
  }
  return negou === 2 ? false : null;
}

const PRAZO_COTACAO = 6 * 3600;

/** O nome que a pessoa conhece: PAC, SEDEX e Mini Envios pelo serviço; as outras, pela empresa. */
function nomeDoEnvio(s) {
  const servico = limpar(s.name, 40), empresa = limpar(s.company?.name, 40);
  if (/^(pac|sedex)$/i.test(servico)) return servico.toUpperCase();
  if (/mini/i.test(servico)) return 'Mini Envios';
  return empresa && !/correios/i.test(empresa) ? empresa.replace(/^JADLOG$/i, 'Jadlog').replace(/^LOGGI$/i, 'Loggi').replace(/^J&T.*$/i, 'J&T') : servico;
}

async function cotar(cep, tamanho, env) {
  const caixa = ENVIOS[tamanho], [comprimento, largura, altura] = caixa.cm;
  const chave = new Request(`https://envio.lilla.interno/2/${cep}/${comprimento}x${largura}x${altura}/${caixa.kg}`), cofre = await caches.open('envio');
  const guardado = await cofre.match(chave);
  if (guardado) return guardado.json();
  const r = await buscar(`${env.SUPERFRETE_API || 'https://api.superfrete.com'}/api/v0/calculator`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.SUPERFRETE_TOKEN}`, 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': `LillaEm3D/1.0 (${env.LOJA_EMAIL || SITE})` },
    body: JSON.stringify({
      from: { postal_code: String(env.LOJA_CEP || '').replace(/\D/g, '') || ORIGEM }, to: { postal_code: cep }, services: '1,2,17,3,31,33',
      options: { own_hand: false, receipt: false, insurance_value: 0, use_insurance_value: false },
      package: { height: altura, width: largura, length: comprimento, weight: caixa.kg },
    }),
  }, 12000);
  if (!r.ok) throw new Error(`SuperFrete respondeu ${r.status}`);
  const lista = await r.json();
  const opcoes = (Array.isArray(lista) ? lista : []).filter((s) => s && !s.has_error && !s.error && centavos(s.price) > 0)
    .map((s) => ({ nome: nomeDoEnvio(s), preco: centavos(s.price), dias: Math.max(1, Math.round(Number(s.delivery_range?.max ?? s.delivery_time)) || 0) }))
    .filter((o) => o.nome && o.dias)
    .sort((a, b) => a.preco - b.preco || a.dias - b.dias);
  if (!opcoes.length) return [];
  await cofre.put(chave, new Response(JSON.stringify(opcoes), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${PRAZO_COTACAO}` } }));
  return opcoes;
}

export async function responder(pedido, env) {
  if (pedido.method !== 'GET') return erro('Não existe.', 405);
  const url = new URL(pedido.url), q = url.searchParams;
  if (q.has('estado')) return json({ ligada: !!env.SUPERFRETE_TOKEN });
  /* só o próprio site pergunta */
  const de = pedido.headers.get('Sec-Fetch-Site');
  if (de && de !== 'same-origin') return erro('Chamada de fora do site.', 403);
  const cep = (q.get('cep') || '').replace(/\D/g, ''), tamanho = Object.hasOwn(ENVIOS, q.get('tamanho') || '') ? q.get('tamanho') : 'p';
  if (cep.length !== 8) return erro('O CEP tem 8 números.', 422);
  if (/^7855/.test(cep)) return json({ cep, cidade: 'Sinop', uf: 'MT', local: true, opcoes: [] }, 200, 3600);
  if (!env.SUPERFRETE_TOKEN) return erro('O cálculo do frete está fora do ar.', 503);
  if (passou(pedido.headers.get('CF-Connecting-IP') || 'local')) return erro('Foram muitos cálculos seguidos. Tente de novo em alguns minutos.', 429);
  const [lugar, cotacao] = await Promise.allSettled([lugarDoCep(cep, env), cotar(cep, tamanho, env)]);
  const onde = lugar.status === 'fulfilled' ? lugar.value : null;
  if (onde === false) return erro('Não achamos esse CEP. Confira os números.', 404);
  if (cotacao.status === 'rejected') {
    console.error('envio', cotacao.reason?.message);
    return erro('O cálculo do frete não respondeu. Tente de novo em um minuto.', 503);
  }
  if (!cotacao.value.length) return erro('Nenhuma transportadora atende esse CEP com essa caixa.', 404);
  return json({ cep, ...(onde || {}), opcoes: cotacao.value }, 200, 1800);
}
