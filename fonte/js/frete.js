/* Lilla em 3D: calculadora de frete. O preço vem do servidor (fonte/frete/servidor.js), que pergunta à SuperFrete. */
(function () {
  'use strict';
  const doc = document, formas = Array.from(doc.querySelectorAll('[data-calcula]'));
  if (!formas.length || !window.fetch) return;
  const e = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reais = (c) => 'R$ ' + (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const mascara = (t) => { const n = t.replace(/\D/g, '').slice(0, 8); return n.length > 5 ? n.slice(0, 5) + '-' + n.slice(5) : n; };
  const memoria = { ler() { try { return localStorage.getItem('lilla-cep') || ''; } catch (x) { return ''; } }, por(v) { try { localStorage.setItem('lilla-cep', v); } catch (x) { /* sem memória, tudo bem */ } } };

  formas.forEach((forma) => {
    const campo = forma.elements.cep, saida = forma.querySelector('[data-calcula-saida]'), botao = forma.querySelector('button');
    let vez = 0, ultimo = '';
    const tamanho = () => { const r = forma.querySelector('[name="tamanho"]:checked'); return r ? r.value : forma.dataset.tamanho || 'p'; };
    const dizer = (html) => { saida.innerHTML = html; };

    async function calcular() {
      const cep = campo.value.replace(/\D/g, ''), chave = cep + tamanho();
      if (cep.length !== 8) { ultimo = ''; dizer('<p class="calcula__erro">O CEP tem 8 números.</p>'); campo.setAttribute('aria-invalid', 'true'); campo.focus(); return; }
      if (chave === ultimo) return;
      ultimo = chave;
      const minha = ++vez;
      campo.setAttribute('aria-invalid', 'false'); botao.disabled = true;
      dizer('<p class="calcula__nota">Calculando…</p>');
      try {
        const r = await fetch('/api/envio?cep=' + cep + '&tamanho=' + tamanho(), { headers: { Accept: 'application/json' } });
        const d = await r.json().catch(() => ({}));
        if (minha !== vez) return;
        if (!r.ok) throw new Error(d.erro || 'O cálculo do frete não respondeu. Tente de novo em um minuto.');
        memoria.por(cep);
        if (d.local) { dizer('<p class="calcula__lugar">Você é de ' + e(d.cidade) + ': entregamos ou você retira.</p>'); return; }
        const rapido = d.opcoes.reduce((a, b) => (b.dias < a.dias ? b : a), d.opcoes[0]);
        dizer((d.cidade ? '<p class="calcula__lugar">Para ' + e(d.cidade) + ', ' + e(d.uf) + '</p>' : '') + '<ul class="calcula__lista">' + d.opcoes.map((o, i) => '<li><span><strong>' + e(o.nome) + '</strong> até ' + o.dias + (o.dias === 1 ? ' dia útil' : ' dias úteis')
          + (d.opcoes.length > 1 && (i === 0 || o === rapido) ? ' <em>' + (i === 0 ? 'mais barato' : 'mais rápido') + '</em>' : '') + '</span><strong>' + reais(o.preco) + '</strong></li>').join('') + '</ul><p class="calcula__nota">Prazo do transporte, depois que a peça fica pronta.</p>');
      } catch (x) {
        if (minha !== vez) return;
        ultimo = '';
        dizer('<p class="calcula__erro">' + e(x instanceof TypeError ? 'Sem internet no momento. Confira a conexão e tente de novo.' : x.message) + '</p>');
      } finally { if (minha === vez) botao.disabled = false; }
    }
    campo.addEventListener('input', () => {
      const v = mascara(campo.value), fim = campo.selectionStart === campo.value.length;
      if (v !== campo.value) { campo.value = v; if (fim) campo.setSelectionRange(v.length, v.length); }
      if (v.length === 9) calcular(); else if (ultimo) { ultimo = ''; vez += 1; botao.disabled = false; dizer(''); }
    });
    forma.addEventListener('submit', (ev) => { ev.preventDefault(); calcular(); });
    forma.addEventListener('change', (ev) => { if (ev.target.name === 'tamanho' && campo.value.length === 9) calcular(); });
    if (!campo.value && memoria.ler()) campo.value = mascara(memoria.ler());
  });
})();
