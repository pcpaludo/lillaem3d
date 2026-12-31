/* Lilla em 3D: as avaliações aprovadas, na página da peça. Sem nenhuma, a página fica como está. */
(function () {
  'use strict';
  const L = window.Lilla, doc = document;
  if (!L) return;
  const { e, api } = L;
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>';
  /** Cinco estrelas, com a nota escrita para quem ouve a tela. */
  const estrelas = (n) => '<span class="estrelas" role="img" aria-label="Nota ' + String(n).replace('.', ',') + ' de 5">' + [1, 2, 3, 4, 5].map((i) => '<span' + (i <= Math.round(n) ? ' class="cheia"' : '') + '>' + ESTRELA + '</span>').join('') + '</span>';
  const mes = (m) => { const [a, n] = String(m).split('-').map(Number); return MESES[n - 1] ? MESES[n - 1] + ' de ' + a : ''; };
  L.avaliacao = { estrelas, ESTRELA, mes };

  const compra = doc.querySelector('[data-compra]'), ficha = doc.querySelector('.ficha-peca'), preco = doc.querySelector('.ficha-peca__preco');
  if (!compra || !ficha) return;
  const slug = compra.dataset.compra;
  const item = (a) => '<li><p class="avaliacoes__quem">' + estrelas(a.nota) + '<strong>' + e(a.nome) + '</strong><span>' + e(mes(a.mes)) + '</span></p>' + (a.texto ? '<p class="avaliacoes__texto">' + e(a.texto) + '</p>' : '')
    + (a.resposta ? '<p class="avaliacoes__resposta"><strong>Resposta da Lilla em 3D</strong>' + e(a.resposta) + '</p>' : '') + '</li>';

  async function buscar() {
    let d;
    try { d = await api('avaliacoes?peca=' + encodeURIComponent(slug)); } catch (x) { return; }
    if (!d || !d.total) return;
    const quantas = d.total + (d.total === 1 ? ' avaliação' : ' avaliações'), media = String(d.media).replace('.', ',');
    const s = doc.createElement('section');
    s.className = 'secao avaliacoes'; s.id = 'avaliacoes'; s.setAttribute('aria-labelledby', 'avaliacoes-titulo');
    s.innerHTML = '<div class="container"><div class="avaliacoes__cabeca"><h2 class="titulo-secao titulo-secao--menor" id="avaliacoes-titulo" tabindex="-1">Quem comprou avaliou</h2><p class="avaliacoes__media">' + estrelas(d.media) + '<strong>' + media + '</strong><span>de 5, em ' + quantas + '</span></p></div>'
      + '<ul class="avaliacoes__lista">' + d.lista.map(item).join('') + '</ul><p class="avaliacoes__mais"' + (d.mais ? '' : ' hidden') + '><button class="botao botao--contorno" type="button">Ver mais avaliações</button></p></div>';
    ficha.after(s);
    if (preco) {
      const p = doc.createElement('p');
      p.className = 'nota-peca';
      p.innerHTML = '<a href="#avaliacoes">' + estrelas(d.media) + '<span>' + media + ' de 5, em ' + quantas + '</span></a>';
      preco.after(p);
    }
    const lista = s.querySelector('ul'), mais = s.querySelector('.avaliacoes__mais'), b = mais.querySelector('button');
    b.addEventListener('click', async () => {
      const de = lista.children.length;
      b.disabled = true;
      try {
        const n = await api('avaliacoes?peca=' + encodeURIComponent(slug) + '&limite=12&de=' + de);
        lista.insertAdjacentHTML('beforeend', n.lista.map(item).join(''));
        const nova = lista.children[de];
        if (nova) { nova.tabIndex = -1; nova.focus({ preventScroll: true }); }
        mais.hidden = !n.mais;
      } catch (x) { b.textContent = 'Não carregou. Tentar de novo'; } finally { b.disabled = false; }
    });
  }
  /* depois do que importa para comprar */
  if (window.requestIdleCallback) requestIdleCallback(buscar, { timeout: 2000 }); else setTimeout(buscar, 300);
})();
