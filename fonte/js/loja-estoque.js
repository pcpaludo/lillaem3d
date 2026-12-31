/* Lilla em 3D: o que o painel pausou ou está acabando. Sem nada configurado, a página fica como está. Quem decide a venda é o servidor (extras/estoque.js). */
(function () {
  'use strict';
  const L = window.Lilla, doc = document, form = doc.querySelector('form[data-compra]'), cartoes = Array.from(doc.querySelectorAll('.peca[data-vende]'));
  if (!L || !form && !cartoes.length) return;
  const { PRODUTOS, ICONE, e } = L, restam = (n) => (n === 1 ? 'Resta 1' : 'Restam ' + n);
  const novo = (tag, classe, html) => { const x = doc.createElement(tag); x.className = classe; x.innerHTML = html; return x; };

  function naEstante(d) {
    cartoes.forEach((li) => {
      const slug = li.querySelector('a').getAttribute('href').split('/').filter(Boolean).pop(), n = d.restam[slug], selo = li.querySelector('.peca__vende');
      if (!selo) return;
      if (d.pausadas.includes(slug) || n === 0) { selo.replaceWith(novo('span', 'peca__restam', n === 0 ? 'Esgotado' : 'Pelo WhatsApp')); li.removeAttribute('data-vende'); } else if (n) selo.after(novo('span', 'peca__restam', restam(n)));
    });
  }

  function naPagina(d) {
    const slug = form.dataset.compra, p = PRODUTOS[slug], n = d.restam[slug], fechar = form.querySelector('.compra__fechar');
    if (!p) return;
    if (d.pausadas.includes(slug) || n === 0) {
      const zap = L.zap(n === 0 ? 'Olá! Vi no site que ' + p.nome + ' esgotou. Quando tem de novo?' : 'Olá! Vi no site e quero ' + p.nome + '.'), barra = doc.querySelector('[data-barra-comprar]');
      Array.from(form.children).forEach((x) => { x.hidden = true; }); /* só esconde: o loja.js ainda mexe nos campos */
      form.append(novo('div', 'compra__fora', '<p>' + (n === 0 ? '<strong>Esgotado</strong>' : 'Esta peça sai pelo WhatsApp por enquanto.') + '</p><a class="botao botao--primario botao--largo" href="' + e(zap) + '">' + ICONE.mensagem + 'Chame no WhatsApp</a>'));
      doc.querySelectorAll('[data-frete], .compra__zap').forEach((x) => { x.hidden = true; });
      if (barra) { const b = barra.cloneNode(false); b.removeAttribute('data-barra-comprar'); b.href = zap; b.innerHTML = ICONE.mensagem + 'WhatsApp'; barra.replaceWith(b); }
      return;
    }
    if (!n) return;
    fechar.before(novo('p', 'compra__restam', restam(n)));
    if (!p.opcoes) return;
    /* kit maior do que o que sobrou não pode ser escolhido */
    const radios = Array.from(form.querySelectorAll('[name="opcao"]')), cabe = (r) => p.opcoes.find((o) => o.id === r.value).pecas <= n;
    radios.forEach((r) => { r.disabled = !cabe(r); });
    if (!radios.some((r) => r.checked && !r.disabled)) { const r = radios.filter(cabe).pop(); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } }
  }

  L.api('vitrine').then((d) => { naEstante(d); if (form) naPagina(d); }, () => { /* sem resposta, a página fica como estava e o servidor confere na hora do pedido */ });
})();
