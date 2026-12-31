/* Página da peça: o kit escolhido pelo endereço (?opcao=5, que é como o Google e a Meta abrem cada kit) e o botão Compartilhar. */
(() => {
  'use strict';
  const doc = document, form = doc.querySelector('[data-compra]'), botao = doc.querySelector('[data-compartilhar]');
  const kits = form ? Array.from(form.querySelectorAll('[name="opcao"]')) : [];
  const inicial = kits.find((k) => k.defaultChecked);

  const pedido = kits.find((k) => k.value === new URLSearchParams(location.search).get('opcao'));
  if (pedido && !pedido.checked) {
    pedido.checked = true;
    pedido.dispatchEvent(new Event('change', { bubbles: true }));
  }
  if (!botao) return;

  const texto = botao.querySelector('span'), aviso = botao.parentNode.querySelector('[role="status"]');
  const divide = typeof navigator.share === 'function', nome = divide ? 'Compartilhar' : 'Copiar o link';
  texto.textContent = nome;
  botao.hidden = false;

  /** O endereço limpo da peça, com o kit quando não é o que já vem marcado. */
  function endereco() {
    const kit = kits.find((k) => k.checked), base = doc.querySelector('link[rel="canonical"]').href;
    return kit && kit !== inicial ? base + '?opcao=' + encodeURIComponent(kit.value) : base;
  }
  async function copiar(link) {
    aviso.textContent = '';
    try { await navigator.clipboard.writeText(link); aviso.textContent = 'Link copiado.'; } catch (x) {
      const campo = doc.createElement('input');
      campo.className = 'campo__entrada compartilhar__link'; campo.readOnly = true; campo.value = link; campo.setAttribute('aria-label', 'Link desta peça');
      aviso.textContent = 'O navegador não deixou copiar. Copie o link abaixo.';
      const velho = botao.parentNode.querySelector('.compartilhar__link');
      if (velho) velho.remove();
      botao.parentNode.append(campo); campo.focus(); campo.select();
    }
  }
  botao.addEventListener('click', async () => {
    const link = endereco();
    if (!divide) { copiar(link); return; }
    try { await navigator.share({ title: doc.querySelector('h1').textContent, url: link }); } catch (x) {
      if (x.name !== 'AbortError') copiar(link); // fechar a janela de compartilhar não é erro
    }
  });
})();
