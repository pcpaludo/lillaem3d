/* Ferramentas pequenas que todo o servidor da loja usa. */

/** Erro que pode ser mostrado para quem está comprando. */
export class Aviso extends Error {
  constructor(mensagem, status = 400, extra = {}) {
    super(mensagem);
    this.status = status;
    this.extra = extra;
  }
}

const CABECALHOS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex',
  'Referrer-Policy': 'no-referrer',
};

export function json(dados, status = 200, mais = {}) {
  return new Response(JSON.stringify(dados), { status, headers: { ...CABECALHOS, ...mais } });
}

/** Lê o corpo em JSON, com limite de tamanho. */
export async function lerCorpo(pedido, limite = 24000) {
  const tipo = pedido.headers.get('Content-Type') || '';
  if (!tipo.includes('application/json')) throw new Aviso('Formato inválido.', 415);
  if (Number(pedido.headers.get('Content-Length') || 0) > limite) throw new Aviso('Pedido grande demais.', 413);
  const texto = await pedido.text();
  if (texto.length > limite) throw new Aviso('Pedido grande demais.', 413);
  let dados;
  try { dados = JSON.parse(texto || '{}'); } catch { throw new Aviso('Formato inválido.', 400); }
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw new Aviso('Formato inválido.', 400);
  return dados;
}

/** Só aceita chamada que veio das páginas do próprio site. */
export function conferirOrigem(pedido) {
  const origem = pedido.headers.get('Origin');
  if (origem) {
    let host = '';
    try { host = new URL(origem).host; } catch { /* origem estranha: recusa abaixo */ }
    if (host !== new URL(pedido.url).host) throw new Aviso('Chamada de fora do site.', 403);
    return;
  }
  const site = pedido.headers.get('Sec-Fetch-Site');
  if (site && site !== 'same-origin') throw new Aviso('Chamada de fora do site.', 403);
}

export const soDigitos = (v) => String(v ?? '').replace(/\D/g, '');

/** Tira caractere de controle, junta espaços e corta no limite. */
export function limpar(v, maximo = 200) {
  return String(v ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, maximo);
}

export function cpfValido(v) {
  const n = soDigitos(v);
  if (n.length !== 11 || /^(\d)\1{10}$/.test(n)) return false;
  for (const t of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < t; i++) soma += Number(n[i]) * (t + 1 - i);
    if ((soma * 10) % 11 % 10 !== Number(n[t])) return false;
  }
  return true;
}

export const reais = (centavos) => 'R$ ' + (centavos % 100 === 0 && centavos < 100000
  ? String(centavos / 100)
  : (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

/* ---------- segredos */

const TEXTO = new TextEncoder();

export function base64url(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const aleatorio = (n = 16) => base64url(crypto.getRandomValues(new Uint8Array(n)));

/** Número do pedido: seis letras e números que não se confundem ao falar ou escrever. */
export function novoNumero() {
  const letras = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  let s = '';
  while (s.length < 6) for (const b of crypto.getRandomValues(new Uint8Array(12))) if (b < 248 && s.length < 6) s += letras[b % 31];
  return s;
}

export async function hmac(chave, texto) {
  const k = await crypto.subtle.importKey('raw', TEXTO.encode(chave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, TEXTO.encode(texto)));
}

export const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Compara dois textos sem deixar o tempo da resposta entregar onde eles diferem. */
export async function iguais(a, b) {
  const sal = aleatorio(16);
  const [x, y] = await Promise.all([hmac(sal, String(a)), hmac(sal, String(b))]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

export function lerCookie(pedido, nome) {
  for (const parte of (pedido.headers.get('Cookie') || '').split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === nome) return v.join('=');
  }
  return '';
}

export const agora = () => new Date().toISOString();

/** fetch com tempo máximo: serviço de fora que não responde não pode travar a compra. */
export async function buscar(url, opcoes = {}, tempo = 9000) {
  return fetch(url, { ...opcoes, signal: AbortSignal.timeout(tempo) });
}
