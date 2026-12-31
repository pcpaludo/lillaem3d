"""A vitrine com a loja aberta: busca do topo só com o teclado, "Pôr na sacola" direto do cartão, a estante de /pecas/ e o nome que vai junto para a peça.
   python3 prova_vitrine.py http://localhost:8789   (serve qualquer endereço com a pasta site/, não usa o servidor da loja)"""
import json, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
B = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8789'
FONTE = Path(__file__).resolve().parents[2]
loja = json.loads((FONTE / 'dados/loja.json').read_text(encoding='utf-8'))
pecas = json.loads((FONTE / 'dados/pecas.json').read_text(encoding='utf-8'))['itens']
vende = {k: v for k, v in loja['produtos'].items() if not v.get('pausada')}
ruins = 0
def prova(nome, ok, extra=''):
    global ruins
    ruins += not ok
    print(('ok   ' if ok else 'FALHA'), nome, '' if ok else extra)
if loja['modo'] == 'desligada': sys.exit('loja desligada: a vitrine não existe')
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, reduced_motion='reduce', locale='pt-BR'); pg = c.new_page(); erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)))
    valor = lambda: [int(x) if x else None for x in pg.eval_on_selector_all('[data-plana] .peca', 'l => l.map(x => x.dataset.valor)')]
    pg.goto(B + '/')
    prova('primeira tela tem todas as peças que vendem, com preço e botão', pg.locator('.nicho--loja:not(.nicho--vazio)').count() == len(vende) and pg.locator('.nicho--loja .peca__acao :is(a, button)').count() == len(vende) + 1)
    direto = [k for k, v in vende.items() if not v.get('nome') and not v.get('opcoes')]
    prova('só vai direto para a sacola a peça que não exige escolha', pg.locator('.balcao [data-por-direto]').count() == len(direto))
    prova('sacola à vista mesmo vazia', pg.locator('[data-abrir-sacola]').is_visible())
    pg.click('.topo__lupa'); pg.keyboard.type('CRÚZ'); pg.keyboard.press('ArrowDown')
    op = pg.locator('#busca-lista [aria-selected=true]')
    prova('busca sem acento e sem diferença de maiúscula', op.count() == 1 and 'Cruz' in op.inner_text() and pg.get_attribute('#busca-campo', 'aria-activedescendant') == op.get_attribute('id'))
    pg.keyboard.press('Escape'); prova('Esc fecha as sugestões', pg.get_attribute('#busca-campo', 'aria-expanded') == 'false')
    pg.fill('#busca-campo', 'zzz'); prova('busca sem resultado leva ao WhatsApp', 'wa.me' in (pg.get_attribute('[data-busca-nada] a', 'href') or ''))
    pg.fill('#busca-campo', '<img src=x onerror=alert(1)>'); prova('texto da busca não vira código', pg.locator('[data-busca-nada] img').count() == 0)
    pg.fill('#busca-campo', 'controle'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('Enter'); pg.wait_for_url(re.compile('/pecas/[^?]+/')); prova('Enter abre a peça marcada', True)
    pg.goto(B + '/pecas/'); prova('contador mostra todas', pg.inner_text('[data-estante-conta]') == f'{len(pecas)} peças')
    pg.select_option('#ordem', 'menor'); v = valor(); n = [x for x in v if x is not None]; prova('menor preço primeiro, sem preço no fim', len(v) == len(pecas) and n == sorted(n) and v[:len(n)] == n, v)
    pg.select_option('#ordem', 'maior'); v = valor(); n = [x for x in v if x is not None]; prova('maior preço primeiro, sem preço no fim', n == sorted(n, reverse=True) and v[:len(n)] == n, v)
    pg.click('[data-filtro=comprar]'); prova('Compra na hora mostra só o que vende pelo site', pg.locator('[data-plana] .peca').count() == len(vende) and pg.url.endswith('#comprar'))
    pg.select_option('#ordem', ''); pg.click('[data-filtro=""]'); prova('voltar para as prateleiras devolve cada peça ao lugar', pg.locator('[data-grade] .peca:visible').count() == len(pecas))
    pg.goto(B + '/pecas/?busca=cruzes'); prova('busca pelo endereço, com plural', 0 < pg.locator('[data-plana] .peca').count() < len(pecas))
    pg.click('[data-estante-limpar]'); prova('limpar a busca volta tudo e limpa o endereço', 'busca' not in pg.url and pg.locator('[data-grade] .peca:visible').count() == len(pecas))
    if direto:
        pg.goto(B + '/pecas/#comprar'); pg.locator('[data-por-direto]').first.click(); pg.wait_for_selector('dialog.sacola[open]')
        prova('pôr na sacola direto do cartão', pg.locator('.linha').count() == 1 and pg.inner_text('[data-conta]') == '1'); pg.click('.sacola__fechar')
    com_nome = [k for k, v in vende.items() if v.get('nome')]
    if com_nome:
        pg.goto(B + '/'); pg.fill('#grave-nome', 'João'); pg.locator('.grava a').first.click(); pg.wait_for_selector('[data-compra]')
        prova('o nome escrito na primeira página chega na peça', pg.input_value('#c-nome') == 'JOÃO')
    prova('nenhum erro de JavaScript', not erros, erros); b.close()
print('vitrine:', 'tudo certo' if not ruins else f'{ruins} falha(s)'); sys.exit(1 if ruins else 0)
