/* A conta da compra. O navegador só diz o que a pessoa escolheu: o preço sai sempre daqui. */
import { LOJA } from './dados.js';
import { Aviso, limpar, reais } from './util.js';
import { cabem, conferirMedida } from './extras/sobmedida.js';

/** Só o que é da loja mesmo: '__proto__' e parecidos não contam como peça nem como selo. */
const pegar = (de, chave) => (typeof chave === 'string' && Object.hasOwn(de, chave) ? de[chave] : undefined);

const NOME_OK = /^[A-ZÀÁÂÃÇÉÊÍÓÔÕÚÜ0-9 &.'-]+$/;

/** O nome como sai na peça: maiúsculo, sem espaço sobrando. */
export function nomeDaPeca(v, maximo) {
  const n = limpar(v, 60).toLocaleUpperCase('pt-BR').replace(/[’‘`´]/g, "'").replace(/[–—]/g, '-');
  if (!n) return '';
  if ([...n].length > maximo) throw new Aviso(`O nome vai até ${maximo} letras, contando os espaços.`, 422, { campo: 'nome' });
  if (!NOME_OK.test(n)) throw new Aviso('O nome só aceita letras, números, espaço e os sinais & . \' -', 422, { campo: 'nome' });
  return n;
}

/** Confere cada item e devolve as linhas com o preço da loja. */
export function conferirItens(lista) {
  if (!Array.isArray(lista) || !lista.length) throw new Aviso('A sacola está vazia.', 422);
  if (lista.length > 20) throw new Aviso('São muitos itens de uma vez. Chame no WhatsApp que montamos o pedido.', 422);
  const porPeca = {};
  const linhas = lista.map((x) => {
    const p = pegar(LOJA.produtos, x?.slug);
    if (!p) throw new Aviso('Uma das peças da sacola não está mais à venda pelo site.', 422, { slug: String(x?.slug ?? '').slice(0, 80) });
    const qtd = Number(x.qtd);
    if (!Number.isInteger(qtd) || qtd < 1) throw new Aviso('Quantidade inválida.', 422);
    porPeca[p.slug] = (porPeca[p.slug] || 0) + qtd;
    if (porPeca[p.slug] > (p.teto || LOJA.maximo)) throw new Aviso(`Mais de ${p.teto || LOJA.maximo} de ${p.nome} sai com desconto. Chame no WhatsApp que passamos o preço.`, 422, { slug: p.slug });
    const linha = { slug: p.slug, nome: p.nome, qtd };
    if (p.medida) return { ...linha, ...conferirMedida(x, p, qtd), pecas: 1, pronta: p.pronta };
    let unitario = p.preco, pecas = 1;
    if (p.opcoes) {
      const o = p.opcoes.lista.find((k) => k.id === String(x.opcao ?? ''));
      if (!o) throw new Aviso(`Escolha a opção de ${p.nome}.`, 422, { slug: p.slug });
      unitario = o.preco; pecas = o.pecas;
      linha.opcao = { id: o.id, nome: o.nome };
    }
    if (p.campo) {
      if (x.liso === true) linha.liso = true;
      else {
        const n = nomeDaPeca(x.nome, p.campo.maximo);
        if (!n) throw new Aviso(`Escreva o nome que vai em ${p.nome}, ou marque "${p.campo.liso}".`, 422, { slug: p.slug, campo: 'nome' });
        linha.gravar = n;
      }
    }
    if (p.selos) {
      const s = Array.isArray(x.selos) ? x.selos.map(String) : [];
      if (s.length !== p.selos.lugares || s.some((id) => !pegar(p.selos.lista, id))) throw new Aviso(`Escolha os selos de ${p.nome}.`, 422, { slug: p.slug });
      linha.selos = s.map((id) => ({ id, nome: p.selos.lista[id] }));
    }
    return { ...linha, pecas, unitario, total: unitario * qtd, pronta: p.pronta };
  });
  return { linhas, subtotal: linhas.reduce((s, l) => s + l.total, 0) };
}

/** Dias úteis até ficar pronto: manda a peça mais demorada. */
export const diasPreparo = (linhas) => (linhas.every((l) => l.pronta) ? LOJA.prazo.pronta : LOJA.prazo.encomenda);

/** Em que caixa vai tudo junto: a menor em que cabem o volume e a maior das peças. */
export function escolherCaixa(linhas) {
  let volume = 0, gramas = 0, minima = 0;
  const inteiras = []; // peça grande e dura: além do volume, as medidas dela têm que entrar na caixa
  for (const l of linhas) {
    const p = l.envio || LOJA.produtos[l.slug], n = l.pecas * l.qtd;
    volume += p.volume * n; gramas += p.gramas * n; minima = Math.max(minima, p.caixa || 0);
    if (p.lados) inteiras.push(...Array(n).fill(p.lados));
  }
  const caixas = LOJA.caixas;
  let i = caixas.findIndex(([c, l, a], k) => k >= minima && c * l * a >= volume && cabem(inteiras, [c, l, a]));
  if (i < 0 && inteiras.length === 1 && linhas.length === 1) throw new Aviso('Este vaso é maior que as nossas caixas dos Correios. Chame no WhatsApp que montamos o envio.', 422);
  if (i < 0) throw new Aviso('São muitas peças para uma caixa só. Chame no WhatsApp que montamos o envio.', 422);
  const [comprimento, largura, altura, tara] = caixas[i];
  return { comprimento, largura, altura, gramas: Math.max(100, gramas + tara) };
}

/** Uma linha do pedido em texto, do jeito que se fala. */
export function descrever(l) {
  const extra = [l.opcao?.nome, l.gravar && `nome ${l.gravar}`, l.liso && 'sem nome', l.selos && `selos ${l.selos.map((s) => s.nome).join(', ')}`].filter(Boolean).join(', ');
  return `${l.qtd} x ${l.nome}${extra ? ` (${extra})` : ''}: ${reais(l.total)}${l.link ? ` ${l.link}` : ''}`;
}
