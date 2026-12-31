/* Onde os pedidos ficam guardados: no banco D1 do Cloudflare. A loja em teste, sem banco, usa um lugar temporário. */
import { LOJA } from './dados.js';
import { Aviso } from './util.js';

const TABELAS = [
  `CREATE TABLE IF NOT EXISTS pedidos (
    numero TEXT PRIMARY KEY, chave TEXT NOT NULL, repete TEXT UNIQUE, grupo TEXT NOT NULL DEFAULT '', criado TEXT NOT NULL, atualizado TEXT NOT NULL,
    situacao TEXT NOT NULL, cliente TEXT NOT NULL DEFAULT '', telefone TEXT NOT NULL DEFAULT '', total INTEGER NOT NULL, versao INTEGER NOT NULL DEFAULT 1, dados TEXT NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS pedidos_situacao ON pedidos (situacao, criado)',
  'CREATE INDEX IF NOT EXISTS pedidos_criado ON pedidos (criado)',
  'CREATE TABLE IF NOT EXISTS limites (chave TEXT PRIMARY KEY, vezes INTEGER NOT NULL, ate INTEGER NOT NULL)',
];
let prontas = false;

class Banco {
  constructor(db) { this.db = db; }

  async preparar() {
    if (!prontas) { await this.db.batch(TABELAS.map((t) => this.db.prepare(t))); prontas = true; }
    return this;
  }

  _ler(l) { return l ? { ...JSON.parse(l.dados), versao: l.versao } : null; }

  async criar(p) {
    const { versao, ...dados } = p;
    const r = await this.db.prepare('INSERT INTO pedidos (numero, chave, repete, grupo, criado, atualizado, situacao, cliente, telefone, total, versao, dados) VALUES (?,?,?,?,?,?,?,?,?,?,1,?) ON CONFLICT DO NOTHING')
      .bind(p.numero, p.chave, p.repete || null, p.grupo || '', p.criado, p.atualizado, p.situacao, p.cliente.nome, p.cliente.telefone, p.total, JSON.stringify(dados)).run();
    return r.meta.changes === 1;
  }

  async achar(numero) { return this._ler(await this.db.prepare('SELECT dados, versao FROM pedidos WHERE numero = ?').bind(numero).first()); }

  async acharRepetido(repete) { return this._ler(await this.db.prepare('SELECT dados, versao FROM pedidos WHERE repete = ?').bind(repete).first()); }

  /** Só grava se ninguém mexeu no pedido depois que ele foi lido. */
  async salvar(p) {
    const { versao, ...dados } = p;
    const r = await this.db.prepare('UPDATE pedidos SET atualizado = ?, situacao = ?, cliente = ?, telefone = ?, total = ?, dados = ?, versao = versao + 1 WHERE numero = ? AND versao = ?')
      .bind(p.atualizado, p.situacao, p.cliente.nome, p.cliente.telefone, p.total, JSON.stringify(dados), p.numero, versao).run();
    return r.meta.changes === 1;
  }

  async listar({ situacoes, busca, grupo, limite = 60, antes }) {
    const onde = ['1 = 1'], valores = [];
    if (situacoes?.length) { onde.push(`situacao IN (${situacoes.map(() => '?').join(',')})`); valores.push(...situacoes); }
    if (grupo !== undefined) { onde.push('grupo = ?'); valores.push(grupo); }
    if (antes) { onde.push('criado < ?'); valores.push(antes); }
    if (busca) {
      const b = `%${busca.replace(/[%_\\]/g, '\\$&')}%`;
      onde.push("(numero LIKE ? ESCAPE '\\' OR cliente LIKE ? ESCAPE '\\' OR telefone LIKE ? ESCAPE '\\' OR dados LIKE ? ESCAPE '\\')"); valores.push(b, b, b, b);
    }
    const r = await this.db.prepare(`SELECT dados, versao FROM pedidos WHERE ${onde.join(' AND ')} ORDER BY criado DESC LIMIT ?`).bind(...valores, limite).all();
    return r.results.map((l) => this._ler(l));
  }

  async contas({ grupo, desde }) {
    const g = grupo === undefined ? '' : ' AND grupo = ?', v = grupo === undefined ? [] : [grupo];
    const [porSituacao, vendido] = await this.db.batch([
      this.db.prepare(`SELECT situacao, COUNT(*) AS n FROM pedidos WHERE 1 = 1${g} GROUP BY situacao`).bind(...v),
      this.db.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(total), 0) AS total FROM pedidos WHERE situacao IN ('pago','producao','pronto','enviado','entregue') AND criado >= ?${g}`).bind(desde, ...v),
    ]);
    return { situacoes: Object.fromEntries(porSituacao.results.map((l) => [l.situacao, l.n])), mes: vendido.results[0] };
  }

  /** Conta quantas vezes algo aconteceu dentro da janela. Serve para segurar robô e chute de senha. */
  async contar(chave, segundos) {
    const t = Math.floor(Date.now() / 1000);
    const l = await this.db.prepare('INSERT INTO limites (chave, vezes, ate) VALUES (?1, 1, ?2) ON CONFLICT (chave) DO UPDATE SET vezes = CASE WHEN ate <= ?3 THEN 1 ELSE vezes + 1 END, ate = CASE WHEN ate <= ?3 THEN ?2 ELSE ate END RETURNING vezes')
      .bind(chave, t + segundos, t).first();
    if (Math.random() < 0.02) await this.db.prepare('DELETE FROM limites WHERE ate < ?').bind(t).run();
    return l.vezes;
  }

  async zerar(chave) { await this.db.prepare('DELETE FROM limites WHERE chave = ?').bind(chave).run(); }
}

/** Lugar temporário da loja em teste: some sozinho em até três dias e não serve para venda de verdade. */
class Temporario {
  async preparar() { this.cofre = await caches.open('loja-teste'); return this; }

  _url(c) { return new Request(`https://loja-teste.interno/${c}`); }

  async _pegar(c) { const r = await this.cofre.match(this._url(c)); return r ? r.json() : null; }

  async _por(c, v, segundos = 259200) {
    await this.cofre.put(this._url(c), new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${segundos}` } }));
  }

  async criar(p) {
    if (await this._pegar(`pedido/${p.numero}`)) return false;
    await this._por(`pedido/${p.numero}`, { ...p, versao: 1 });
    if (p.repete) await this._por(`repete/${p.repete}`, p.numero);
    const lista = (await this._pegar(`grupo/${p.grupo}`)) || [];
    await this._por(`grupo/${p.grupo}`, [p.numero, ...lista].slice(0, 80));
    return true;
  }

  achar(numero) { return this._pegar(`pedido/${numero}`); }

  async acharRepetido(repete) { const n = await this._pegar(`repete/${repete}`); return n ? this.achar(n) : null; }

  async salvar(p) {
    const atual = await this.achar(p.numero);
    if (atual && atual.versao !== p.versao) return false;
    await this._por(`pedido/${p.numero}`, { ...p, versao: p.versao + 1 });
    return true;
  }

  async listar({ situacoes, busca, grupo = '', limite = 60, antes }) {
    const nums = (await this._pegar(`grupo/${grupo}`)) || [];
    const todos = (await Promise.all(nums.map((n) => this.achar(n)))).filter(Boolean);
    const b = busca?.toLowerCase();
    return todos.filter((p) => (!antes || p.criado < antes) && (!situacoes?.length || situacoes.includes(p.situacao)) && (!b || JSON.stringify(p).toLowerCase().includes(b))).slice(0, limite);
  }

  async contas({ grupo, desde }) {
    const todos = await this.listar({ grupo, limite: 80 }), situacoes = {};
    for (const p of todos) situacoes[p.situacao] = (situacoes[p.situacao] || 0) + 1;
    const vendidos = todos.filter((p) => ['pago', 'producao', 'pronto', 'enviado', 'entregue'].includes(p.situacao) && p.criado >= desde);
    return { situacoes, mes: { n: vendidos.length, total: vendidos.reduce((s, p) => s + p.total, 0) } };
  }

  async contar(chave, segundos) {
    const c = `limite/${encodeURIComponent(chave)}`, v = ((await this._pegar(c)) || 0) + 1;
    await this._por(c, v, segundos);
    return v;
  }

  async zerar(chave) { await this.cofre.delete(this._url(`limite/${encodeURIComponent(chave)}`)); }
}

export async function abrirArmazem(env) {
  if (env.DB) return new Banco(env.DB).preparar();
  if (LOJA.modo === 'teste') return new Temporario().preparar();
  throw new Aviso('A loja está sem banco de pedidos. Feche o pedido pelo WhatsApp.', 503);
}
