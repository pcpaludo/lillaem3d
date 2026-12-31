/* Os módulos extras da loja. Cada um pode ter:
     rotas          { 'GET nome': async (ctx) => Response }          vira /api/nome
     antesDeCriar   async (p, corpo, ctx)    confere ou completa o pedido antes de gravar (p.desconto em centavos entra na conta)
     aoMudar        async (de, p, ctx)       a situação do pedido mudou de 'de' para p.situacao
     paraCliente    (p) => ({...})           o que a página do pedido mostra a mais */
import * as estoque from './extras/estoque.js';
import * as cupons from './extras/cupons.js';
import * as sobmedida from './extras/sobmedida.js';
import * as etiqueta from './extras/etiqueta.js';
import * as avisos from './extras/avisos.js';
import * as presente from './extras/presente.js';
import * as avaliacoes from './extras/avaliacoes.js';
import * as medidor from './extras/medidor.js';

export const MODULOS = [estoque, cupons, sobmedida, etiqueta, avisos, presente, avaliacoes, medidor];
export const ROTAS_EXTRAS = Object.assign({}, ...MODULOS.map((m) => m.rotas || {}));
