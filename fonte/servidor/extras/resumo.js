/* O resumo do painel: vendas dos últimos 30 dias e a planilha dos pedidos. Tudo sai dos pedidos guardados. Entra na loja pelo estoque.js. */
import { json } from '../util.js';
import { semSenha } from '../painel.js';
import { descrever } from '../precos.js';

const DIAS = 30, VENDIDO = ['pago', 'producao', 'pronto', 'enviado', 'entregue'];
const SITUACAO = { aguardando: 'Esperando pagar', pago: 'Pago', producao: 'Fazendo', pronto: 'Pronto', enviado: 'Enviado', entregue: 'Entregue', cancelado: 'Cancelado', devolvido: 'Devolvido' };
const MEIO = { pix: 'Pix', cartao: 'Cartão', fora: 'Por fora' };

const quais = (ctx) => (semSenha(ctx.env) ? { grupo: ctx.grupo } : {});
const quandoPagou = (p) => p.pagamento.pagoEm || p.criado;
const sinop = (iso) => new Date(new Date(iso) - 144e5).toISOString();
const dataHora = (iso) => { if (!iso) return ''; const s = sinop(iso); return `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)} ${s.slice(11, 16)}`; };
const dinheiro = (c) => ((c || 0) / 100).toFixed(2).replace('.', ',');

/** Uma célula da planilha. Texto que começa com sinal de conta ganha um apóstrofo, para o Excel não executar o que um cliente escreveu. */
function celula(v) {
  let t = String(v ?? '').replace(/[\r\n]+/g, ' ');
  if (/^[=+\-@\t]/.test(t)) t = `'${t}`;
  return /[";]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export const rotas = {
  'GET painel/resumo': async (ctx) => {
    await ctx.exigirPainel();
    const desde = new Date(Date.now() - DIAS * 864e5).toISOString();
    const vendas = (await ctx.armazem.listar({ ...quais(ctx), situacoes: VENDIDO, limite: 2000 })).filter((p) => quandoPagou(p) >= desde), pecas = {};
    for (const p of vendas) for (const l of p.itens) {
      const x = (pecas[l.slug] ||= { slug: l.slug, nome: l.nome, pecas: 0, valor: 0 });
      x.pecas += l.qtd * (l.pecas || 1); x.valor += l.total;
    }
    const soma = (campo) => vendas.reduce((s, p) => s + (p[campo] || 0), 0);
    return json({ dias: DIAS, vendas: vendas.length, subtotal: soma('subtotal'), desconto: soma('desconto'), frete: soma('frete'), total: soma('total'), pecas: Object.values(pecas).sort((a, b) => b.pecas - a.pecas || b.valor - a.valor).slice(0, 10) });
  },

  /* ponto e vírgula e a marca do começo (BOM) são o jeito que o Excel em português abre sem estragar o acento. O CPF fica de fora */
  'GET painel/planilha': async (ctx) => {
    await ctx.exigirPainel();
    const pedidos = await ctx.armazem.listar({ ...quais(ctx), limite: 5000 });
    const linhas = [['Pedido', 'Feito em', 'Situação', 'Cliente', 'WhatsApp', 'E-mail', 'Cidade', 'UF', 'Entrega', 'Itens', 'Peças (R$)', 'Desconto (R$)', 'Cupom', 'Entrega (R$)', 'Total (R$)', 'Pagamento', 'Pago em', 'Rastreio']];
    for (const p of pedidos) {
      linhas.push([p.numero, dataHora(p.criado), SITUACAO[p.situacao] || p.situacao, p.cliente.nome, p.cliente.telefone, p.cliente.email, p.entrega.endereco?.cidade, p.entrega.endereco?.uf, p.entrega.nome,
        p.itens.map(descrever).join(' | '), dinheiro(p.subtotal), dinheiro(p.desconto), p.cupom, dinheiro(p.frete), dinheiro(p.total), MEIO[p.pagamento.meio] || p.pagamento.meio, dataHora(p.pagamento.pagoEm), p.rastreio]);
    }
    return json({ nome: `pedidos-lilla-${sinop(new Date().toISOString()).slice(0, 10)}.csv`, pedidos: pedidos.length, texto: `\ufeff${linhas.map((l) => l.map(celula).join(';')).join('\r\n')}\r\n` });
  },
};
