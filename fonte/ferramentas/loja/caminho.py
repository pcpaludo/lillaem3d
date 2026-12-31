"""Compra inteira no celular e no computador, com fotos de cada tela."""
import sys,os
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8788'; pasta='/tmp/passos'; os.makedirs(pasta,exist_ok=True)
[os.remove(f'{pasta}/{f}') for f in os.listdir(pasta)]
def roda(b,nome,vp,movel):
    c=b.new_context(viewport=vp,device_scale_factor=2 if movel else 1,is_mobile=movel,has_touch=movel,reduced_motion='reduce',locale='pt-BR',permissions=['clipboard-read','clipboard-write']); pg=c.new_page(); erros=[]
    pg.on('console',lambda m: erros.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: erros.append('JS '+str(e)))
    n=[0]
    def foto(t,cheia=True): n[0]+=1; pg.wait_for_timeout(350); pg.screenshot(path=f'{pasta}/{nome}-{n[0]:02d}-{t}.png',full_page=cheia)
    pg.goto(base+'/?teste=paulo-e-lidice'); pg.goto(base+'/pecas/cruz-florida-com-nome/')
    pg.fill('#c-nome','Maria Clara'); pg.fill('#c-cep','78005370'); pg.click('[data-frete] button'); pg.wait_for_selector('.calcula__lista'); foto('peca')
    pg.click('[data-por]'); pg.wait_for_selector('dialog.sacola[open]'); foto('sacola',False)
    pg.click('dialog.sacola .sacola__fechar'); pg.goto(base+'/pecas/porta-controle-de-parede/'); pg.locator('[name="selo"]').nth(2).select_option('luz'); foto('selos',False)
    pg.click('.compra [type=submit]'); pg.wait_for_url('**/finalizar/'); pg.wait_for_timeout(900); foto('fechar-vazio')
    pg.click('[data-exemplo]'); pg.wait_for_selector('[name=envio]'); pg.wait_for_timeout(600); foto('fechar-cheio')
    pg.click('#fechar [type=submit]'); pg.wait_for_url('**/pedido/**'); pg.wait_for_selector('.pix'); foto('pix')
    link=pg.url; pg.click('[data-acao=copiar]'); pg.wait_for_timeout(200); assert pg.evaluate('navigator.clipboard.readText()').startswith('TESTE '), 'copiar'
    pg.click('[data-acao=simular]'); pg.wait_for_selector('.caminho'); foto('pago')
    pg.goto(base+'/painel/'); pg.wait_for_selector('.ficha-pedido'); foto('painel'); pg.click('[data-ver]'); pg.wait_for_selector('.janela[open]'); foto('ficha',False)
    pg.click('.janela [data-ir=producao]'); pg.wait_for_timeout(600); pg.click('.janela [data-ir=pronto]'); pg.wait_for_timeout(600); pg.click('.janela [data-ir=enviado]'); pg.wait_for_selector('.pergunta[open]'); pg.fill('.pergunta input','AB123456789BR'); foto('rastreio',False); pg.click('.pergunta [value=sim]'); pg.wait_for_timeout(700); foto('enviado-painel',False)
    pg.goto(link); pg.wait_for_selector('.rastreio'); foto('enviado')
    print(nome,'erros no console:',[e for e in erros if 'favicon' not in e][:6]); c.close(); return link
with sync_playwright() as p:
    b=p.chromium.launch(); roda(b,'cel',{'width':390,'height':844},True); roda(b,'pc',{'width':1280,'height':860},False); b.close()
