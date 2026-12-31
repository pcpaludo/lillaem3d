/* Vaso e chaveiro com nome: preço e conferência do que a pessoa montou no simulador.
   Limites, cores e preços vêm de dados.js e a conta do vaso vem de forma.js, os dois feitos pelo build. */
import { LOJA } from '../dados.js';
import { Aviso, limpar } from '../util.js';
import { contaVaso } from '../forma.js';

export const rotas = {};

const FOLGA = 2; // cm: 1 de proteção de cada lado do vaso
const NOME_OK = /^[A-Za-zÀÁÂÃÇÉÊÍÓÔÕÚÜàáâãçéêíóôõúü0-9 &.'-]+$/;

function corDe(p, id, onde) {
  if (typeof id !== 'string' || !Object.hasOwn(p.cores, id)) throw new Aviso(`Não temos mais essa cor ${onde}. Escolha outra.`, 422, { slug: p.slug, campo: 'cor' });
  return p.cores[id];
}

/** { forma: '5-90-50-55-20', cor: 'lilas' }: pétalas, torção, barriga, boca e altura, dentro das réguas do simulador. */
function vaso(x, p, qtd) {
  const v = typeof x.forma === 'string' && /^\d{1,3}(-\d{1,3}){4}$/.test(x.forma) ? x.forma.split('-').map(Number) : [];
  if (v.length !== 5 || v.some((n, i) => n < p.limites[i][0] || n > p.limites[i][1])) throw new Aviso('Essa forma de vaso passa do limite do simulador. Monte de novo na página do vaso.', 422, { slug: p.slug, campo: 'forma' });
  const cor = corDe(p, x.cor, 'para o vaso'), [n, tw, b, m, h] = v, c = contaVaso(p.conta, { n, tw, b, m, h });
  const codigo = `${v.join('-')}-${x.cor}`, lado = Math.round((c.larg + FOLGA) * 10) / 10, alto = h + FOLGA, unitario = c.preco * 100;
  return {
    opcao: { id: codigo, nome: `${h} cm de altura, ${cor.nome}` }, link: `${LOJA.site}/vaso/#${codigo}`, unitario, total: unitario * qtd,
    envio: { gramas: Math.ceil(c.g), volume: Math.ceil(lado * lado * alto), lados: [lado, lado, alto] },
  };
}

/** { nome, base, letra }: a quantidade é uma das que têm preço na tabela de /brindes/. */
function chaveiro(x, p, qtd) {
  const nome = limpar(x.nome, 60).replace(/[’‘`´]/g, "'").replace(/[–—]/g, '-'), erro = { slug: p.slug, campo: 'nome' };
  if (!nome) throw new Aviso('Escreva o nome que vai no chaveiro.', 422, erro);
  if ([...nome].length > p.maximo) throw new Aviso(`O nome do chaveiro vai até ${p.maximo} letras, contando os espaços.`, 422, erro);
  if (!NOME_OK.test(nome)) throw new Aviso('O nome do chaveiro só aceita letras, números, espaço e os sinais & . \' -', 422, erro);
  const base = corDe(p, x.base, 'para a base'), letra = corDe(p, x.letra, 'para as letras'), lotes = p.tabela.map(([n]) => n), lote = p.tabela.find(([n]) => n === qtd);
  if (qtd < lotes[0]) throw new Aviso(`O pedido mínimo é de ${lotes[0]} chaveiros com o mesmo nome.`, 422, { slug: p.slug, campo: 'qtd' });
  if (!lote) throw new Aviso(`Escolha ${lotes.slice(0, -1).join(', ')} ou ${lotes.at(-1)} chaveiros. Para outra quantidade, chame no WhatsApp.`, 422, { slug: p.slug, campo: 'qtd' });
  return { gravar: nome, opcao: { id: `${x.base}/${x.letra}`, nome: `base na cor ${base.na}, letras na cor ${letra.na}` }, unitario: lote[1] / qtd, total: lote[1] };
}

export const conferirMedida = (x, p, qtd) => (p.medida === 'vaso' ? vaso : chaveiro)(x, p, qtd);

const GIROS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

/** As peças inteiras cabem na caixa? Da maior para a menor, cada uma no canto livre mais justo, e o que sobra em volta vira três cantos novos. */
export function cabem(pecas, caixa) {
  const livres = [caixa], volume = (l) => l[0] * l[1] * l[2];
  for (const p of [...pecas].sort((a, b) => volume(b) - volume(a))) {
    let melhor = null;
    livres.forEach((e, i) => GIROS.forEach((g) => {
      const q = g.map((k) => p[k]), sobra = Math.min(...q.map((v, k) => e[k] - v));
      if (sobra >= 0 && (!melhor || sobra < melhor.sobra)) melhor = { i, q, sobra };
    }));
    if (!melhor) return false;
    const [e] = livres.splice(melhor.i, 1), [c, l, a] = melhor.q;
    livres.push([e[0] - c, e[1], e[2]], [c, e[1] - l, e[2]], [c, l, e[2] - a]);
  }
  return true;
}
