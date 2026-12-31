/* Dias úteis, com os feriados nacionais. Tudo no fuso de Sinop (UTC-4, sem horário de verão). */

const DIA = 86400000;
const FIXOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];

/** O dia de hoje em Sinop, como data "seca" (meia-noite UTC). */
export function hojeSinop(momento = new Date()) {
  const t = new Date(momento.getTime() - 4 * 3600000);
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()));
}

export const iso = (d) => d.toISOString().slice(0, 10);

function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(ano, mes - 1, dia));
}

const guardados = {};
function feriados(ano) {
  if (!guardados[ano]) {
    const p = pascoa(ano).getTime();
    /* segunda e terça de carnaval, sexta-feira santa e Corpus Christi: os Correios não contam como dia útil */
    guardados[ano] = new Set([...FIXOS.map((f) => `${ano}-${f}`), ...[-48, -47, -2, 60].map((n) => iso(new Date(p + n * DIA)))]);
  }
  return guardados[ano];
}

export function diaUtil(d) {
  const s = d.getUTCDay();
  return s !== 0 && s !== 6 && !feriados(d.getUTCFullYear()).has(iso(d));
}

export function somarUteis(d, n) {
  let x = d;
  while (n > 0) { x = new Date(x.getTime() + DIA); if (diaUtil(x)) n--; }
  return x;
}

/** Último dia da previsão: preparar a peça e depois o caminho dos Correios. */
export function previsao(preparo, caminho, momento = new Date()) {
  return iso(somarUteis(somarUteis(hojeSinop(momento), preparo), caminho));
}
