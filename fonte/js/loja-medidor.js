/* Lilla em 3D: conta visitas sem saber de quem são. Uma vez por visita para cada etapa. Quem pediu para não ser contado, não é. */
(function () {
  'use strict';
  const L = window.Lilla;
  if (!L || navigator.webdriver || navigator.doNotTrack === '1' || navigator.globalPrivacyControl || /^\/(painel|pagamento-teste)\//.test(location.pathname)) return;
  const feito = (k) => { try { if (sessionStorage.getItem(k)) return true; sessionStorage.setItem(k, '1'); return false; } catch (e) { return true; } };
  const contar = (etapa, mais) => { if (!feito('lilla-ver-' + etapa + (mais && mais.slug ? '-' + mais.slug : ''))) L.api('ver', Object.assign({ etapa }, mais)).catch(() => {}); };

  function veio() {
    const marca = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase();
    let de = marca;
    if (!de) { try { de = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { de = ''; } }
    if (!de || de === location.hostname) return 'direto';
    const achou = [['google', /google\./], ['instagram', /instagram|^ig$/], ['facebook', /facebook|^fb/], ['whatsapp', /whatsapp|wa\.me/], ['tiktok', /tiktok/]].find(([n, r]) => de.includes(n) || r.test(de));
    return achou ? achou[0] : 'outros';
  }
  contar('visita', { veio: veio() });
  const peca = /^\/pecas\/([\w-]+)\/$/.exec(location.pathname);
  if (peca && L.PRODUTOS[peca[1]]) contar('peca', { slug: peca[1] });
  if (location.pathname === '/finalizar/' && L.sacola.ler().length) contar('fechar');
  L.sacola.mudou((v) => { if (v.length) contar('sacola'); });
})();
