/* Presente: o recado do cartão que vai na caixa. Não muda o preço do pedido. */
import { limpar } from '../util.js';

export const LETRAS_CARTAO = 140;

/** Conta letra, e não pedaço de letra: emoji no fim do recado não sai cortado ao meio. */
export const cortar = (v, maximo) => [...limpar(v, maximo * 6)].slice(0, maximo).join('').trim();

export async function antesDeCriar(p, corpo) {
  const x = corpo.presente;
  if (!x || typeof x !== 'object' || x.sim !== true) return;
  p.presente = { sim: true, mensagem: cortar(typeof x.mensagem === 'string' ? x.mensagem : '', LETRAS_CARTAO) };
}

export const paraCliente = (p) => (p.presente ? { presente: { sim: true, mensagem: p.presente.mensagem } } : {});

export const rotas = {};
