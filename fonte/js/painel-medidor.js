/* Lilla em 3D: aba Visitas do painel. Mostra onde as pessoas param no caminho até a compra. */
(function () {
  'use strict';
  const L = window.Lilla;
  if (!L) return;
  const P = (window.LillaPainel = window.LillaPainel || { abas: [], acoes: [] });
  const ETAPA = { visita: 'Entraram no site', peca: 'Abriram uma peça', sacola: 'Puseram na sacola', fechar: 'Foram fechar o pedido', pedido: 'Fizeram o pedido', pago: 'Pagaram' };
  const VEIO = { direto: 'Direto ou link', google: 'Google', instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', tiktok: 'TikTok', outros: 'Outros sites' };
  const { e } = L, dia = (d) => d.slice(8) + '/' + d.slice(5, 7);
  let dias = 30;

  const barras = (lista, nome, titulo) => {
    const maior = Math.max(1, ...lista.map((x) => x.n));
    return '<ol class="medida" aria-label="' + titulo + '">' + lista.map((x) => '<li><span class="medida__nome">' + e(nome(x)) + '</span><b>' + x.n.toLocaleString('pt-BR') + '</b><meter min="0" max="' + maior + '" value="' + x.n + '" aria-hidden="true"></meter></li>').join('') + '</ol>';
  };

  async function desenhar(el, api) {
    el.innerHTML = '<p class="acompanha__espera">Abrindo…</p>';
    let d;
    try { d = await api('painel/visitas?dias=' + dias); } catch (erro) { el.innerHTML = '<p class="aviso-erro" role="alert">' + e(erro.message) + '</p>'; return; }
    const total = d.etapas[0].n, maior = Math.max(1, ...d.porDia.map((x) => x.n)), melhor = d.porDia.reduce((a, b) => (b.n > a.n ? b : a));
    const escolher = '<div class="filtros painel__filtros" role="group" aria-label="Período">' + [7, 30, 90].map((n) => '<button type="button" class="filtro" data-dias="' + n + '" aria-pressed="' + (n === dias) + '">' + n + ' dias</button>').join('') + '</div>';
    el.innerHTML = escolher + (total ? '<h2 class="medida__titulo">Do site até a compra</h2>' + barras(d.etapas, (x) => ETAPA[x.id], 'Do site até a compra') +
      '<p class="medida__nota">De cada 100 pessoas que entraram, ' + Math.round((d.etapas[5].n / total) * 100) + ' pagaram.</p>' +
      '<h2 class="medida__titulo">Visitas por dia</h2><svg class="medida__dias" viewBox="0 0 ' + d.porDia.length * 10 + ' 64" preserveAspectRatio="none" role="img" aria-label="Visitas por dia. O melhor dia foi ' + dia(melhor.dia) + ', com ' + melhor.n + '.">' +
      d.porDia.map((x, i) => { const h = x.n ? Math.max(3, (x.n / maior) * 60) : 1; return '<rect x="' + (i * 10 + 1) + '" y="' + (64 - h) + '" width="8" height="' + h + '"><title>' + dia(x.dia) + ': ' + x.n + '</title></rect>'; }).join('') + '</svg>' +
      '<p class="medida__nota">Melhor dia: ' + dia(melhor.dia) + ', com ' + melhor.n + (melhor.n === 1 ? ' visita.' : ' visitas.') + '</p>' +
      '<h2 class="medida__titulo">De onde vieram</h2>' + barras(d.veio, (x) => VEIO[x.id] || 'Outros sites', 'De onde vieram') +
      (d.pecas.length ? '<h2 class="medida__titulo">Peças mais abertas</h2>' + barras(d.pecas, (x) => x.nome, 'Peças mais abertas') : '')
      : '<p class="medida__nota">Nenhuma visita contada nesse período. A contagem começa quando a primeira pessoa entrar.</p>');
    el.querySelectorAll('[data-dias]').forEach((b) => b.addEventListener('click', () => { dias = Number(b.dataset.dias); desenhar(el, api); }));
  }
  P.abas.push({ id: 'visitas', nome: 'Visitas', abrir: desenhar });
})();
