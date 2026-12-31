/* Lilla em 3D: o presente com cartão e o cupom, na página de fechar o pedido. */
(function () {
  'use strict';
  const L = window.Lilla, X = L && L.fechar;
  if (!X) return;
  const { sacola, reais, api } = L, { form, caixa } = X, $ = (s) => caixa.querySelector(s), lembrado = X.lembrado || {};

  /* ---------- é presente */
  const marca = form.elements.presente, recado = form.elements.mensagem, quadro = $('[data-presente-recado]'), conta = $('[data-presente-conta]'), fala = $('[data-presente-fala]'), MAX = Number(recado.maxLength);
  const mensagem = () => recado.value.replace(/\s+/g, ' ').trim();
  function contar() {
    const n = recado.value.length;
    conta.textContent = n + ' de ' + MAX;
    /* quem ouve a tela só escuta a conta perto do fim */
    fala.textContent = MAX - n <= 20 && n ? 'Faltam ' + (MAX - n) + ' letras.' : '';
  }
  function abrir() { quadro.hidden = !marca.checked; }
  marca.addEventListener('change', () => { abrir(); X.repintar(); });
  recado.addEventListener('input', contar);
  recado.addEventListener('change', X.repintar);
  if (lembrado.presente) marca.checked = true;
  if (lembrado.mensagem) recado.value = String(lembrado.mensagem).slice(0, MAX);
  window.addEventListener('pageshow', () => { abrir(); contar(); });
  X.rascunho.push((v) => { v.presente = marca.checked; v.mensagem = recado.value; v.cupom = cupom ? cupom.codigo : ''; });
  X.corpo.push((corpo) => { if (marca.checked) corpo.presente = { sim: true, mensagem: mensagem() }; if (cupom) corpo.cupom = cupom.codigo; });
  X.texto = () => (marca.checked ? '\nÉ presente.' + (mensagem() ? ' No cartão: "' + mensagem() + '"' : '') : '') + (cupom ? '\nCupom: ' + cupom.codigo : '');

  X.feito.push(() => { marca.checked = false; recado.value = ''; cupom = null; });

  /* ---------- cupom: quem diz se vale e quanto desconta é o servidor */
  const bloco = $('[data-cupom]'), pedir = $('[data-cupom-form]'), campo = pedir.elements.cupom, botao = pedir.querySelector('button'), aviso = $('[data-cupom-aviso]');
  let cupom = null, vez = 0, conferido = '';
  const itens = () => sacola.ler(), foto = () => JSON.stringify(itens());
  X.desconto = () => (cupom ? cupom.desconto : 0);

  function dizer(texto, erro) {
    aviso.textContent = texto || '';
    aviso.classList.toggle('cupom__aviso--erro', !!erro);
    campo.setAttribute('aria-invalid', erro ? 'true' : 'false');
  }
  function mostrar() {
    bloco.classList.toggle('cupom--vale', !!cupom);
    campo.readOnly = !!cupom;
    botao.textContent = cupom ? 'Tirar cupom' : 'Usar cupom';
    $('[data-desconto-nome]').textContent = cupom ? 'Cupom ' + cupom.codigo : 'Desconto';
    X.repintar();
  }
  function tirar(texto) { cupom = null; conferido = ''; mostrar(); X.rascunhar(); dizer(texto, !!texto); }

  /** Confere o código com a sacola de agora. quieto: a sacola mudou e a pessoa não pediu nada. */
  async function conferir(codigo, quieto) {
    const minha = ++vez, com = foto();
    botao.disabled = true;
    if (!quieto) dizer('Conferindo o cupom…');
    try {
      const fone = L.digitos(form.elements.telefone.value), d = await api('cupom', { codigo, itens: itens(), ...(fone.length > 9 ? { telefone: fone } : {}) });
      if (minha !== vez) return;
      const desconto = Math.round(Number(d.desconto) || 0);
      if (desconto < 1) { tirar(d.texto || 'Este cupom não dá desconto nesta sacola.'); return; }
      const mudou = !cupom || cupom.desconto !== desconto;
      cupom = { codigo: String(d.codigo || codigo), desconto, texto: d.texto || '' }; conferido = com;
      campo.value = cupom.codigo; mostrar(); X.rascunhar();
      if (!quieto || mudou) dizer((cupom.texto ? cupom.texto.replace(/\.?$/, '. ') : 'Cupom aplicado. ') + 'Desconto de ' + reais(Math.min(desconto, sacola.subtotal())) + '.');
    } catch (x) {
      if (minha !== vez) return;
      /* sem a parte dos cupons no servidor, o campo não tem o que fazer aqui */
      if (x.status === 404 && x.message === 'Não existe.') { cupom = null; bloco.hidden = true; mostrar(); X.rascunhar(); dizer(''); return; }
      /* caiu a internet ou foram muitas conferências: o cupom fica, e quem dá a palavra final é o servidor ao abrir o pedido */
      if (cupom && (x.rede || x.status === 429 || x.status > 499)) return;
      tirar(x.message);
    } finally { if (minha === vez) botao.disabled = false; }
  }
  pedir.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (cupom) { campo.value = ''; tirar(''); dizer('Cupom retirado.'); campo.focus(); return; }
    const codigo = campo.value.replace(/\s+/g, '').toUpperCase();
    if (!codigo) { dizer('Escreva o código do cupom.', true); campo.focus(); return; }
    conferir(codigo);
  });
  campo.addEventListener('input', () => { if (campo.getAttribute('aria-invalid') === 'true') dizer(''); });

  let espera = 0;
  sacola.mudou(() => { clearTimeout(espera); if (cupom && sacola.contar()) espera = setTimeout(() => conferir(cupom.codigo, true), 350); });
  /* a sacola mudou e a conferência ainda não voltou: confere antes de abrir o pedido, para o total bater */
  X.antes.push(async () => {
    if (!cupom || conferido === foto()) return '';
    const antes = cupom; clearTimeout(espera);
    await conferir(antes.codigo, true);
    return !cupom ? 'O cupom ' + antes.codigo + ' saiu do pedido. Confira o total antes de pagar.' : cupom.desconto !== antes.desconto ? 'O desconto do cupom mudou. Confira o total antes de pagar.' : '';
  });
  X.erros.cupom = (x) => { tirar(x.message); bloco.open = true; campo.focus({ preventScroll: true }); bloco.scrollIntoView({ block: 'center' }); };
  /* o valor mudou: a resposta já traz o desconto certo */
  X.erros.total = (x) => { const d = x.dados && x.dados.desconto; if (!cupom || !Number.isInteger(d)) return; if (d < 1) tirar('O cupom ' + cupom.codigo + ' não vale mais para esta sacola.'); else { cupom.desconto = d; conferido = foto(); mostrar(); } };

  abrir(); contar();
  if (lembrado.cupom && sacola.contar()) { campo.value = lembrado.cupom; bloco.open = true; conferir(lembrado.cupom, true); }
  X.repintar();
})();
