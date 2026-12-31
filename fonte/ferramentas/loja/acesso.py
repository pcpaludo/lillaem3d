"""axe em todas as telas da loja, no celular e no computador, e larguras apertadas sem rolagem de lado."""
import os,sys
from playwright.sync_api import sync_playwright
B=sys.argv[1]; AXE=open(os.environ.get('FERRAMENTAS','/home/claude/loja-ferramentas')+'/node_modules/axe-core/axe.min.js').read(); total=0
def ve(pg,nome):
    global total
    pg.evaluate(AXE) if False else pg.add_script_tag(content=AXE)
    r=pg.evaluate("async()=>{const r=await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']});return r.violations.map(v=>({id:v.id,i:v.impact,n:v.nodes.length,ex:v.nodes.slice(0,2).map(n=>n.target.join(' ')+' :: '+(n.any[0]||n.all[0]||n.none[0]||{}).message)}))}")
    larg=pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth"); total+=len(r)
    print(f"{nome:34s} {'ok' if not r else ''}{' ROLA DE LADO '+str(larg) if larg>0 else ''}"); [print('    ',x) for x in r]
with sync_playwright() as p:
    b=p.chromium.launch()
    for nome,vp in (('320',{'width':320,'height':640}),('390',{'width':390,'height':844}),('1280',{'width':1280,'height':860})):
        c=b.new_context(viewport=vp,is_mobile=vp['width']<700,has_touch=vp['width']<700,bypass_csp=True,reduced_motion='reduce',locale='pt-BR'); pg=c.new_page()
        for u in ('/','/pecas/','/pecas/cruz-florida-com-nome/','/pecas/mini-jesus-com-ovelhinha/','/pecas/porta-controle-de-parede/','/pecas/jesus-sentado/','/entrega-e-prazos/','/trocas-e-devolucoes/','/privacidade/','/pedido/','/pagamento-teste/'):
            pg.goto(B+u); pg.wait_for_timeout(500); ve(pg,nome+' '+u)
        pg.goto(B+'/finalizar/'); pg.wait_for_timeout(300); ve(pg,nome+' /finalizar/ vazia')
        pg.goto(B+'/pecas/estojo-com-nome/'); pg.fill('#c-nome','Maria Eduarda'); pg.click('[data-por]'); pg.wait_for_selector('dialog.sacola[open]'); ve(pg,nome+' sacola aberta'); pg.click('.sacola a.botao'); pg.wait_for_url('**/finalizar/'); pg.click('[data-exemplo]'); pg.wait_for_selector('[name=envio]'); pg.wait_for_timeout(400); ve(pg,nome+' /finalizar/ cheia')
        pg.fill('#f-email','x'); pg.fill('#f-cpf','111'); pg.click('#fechar [type=submit]'); pg.wait_for_timeout(300); ve(pg,nome+' /finalizar/ com erro'); pg.fill('#f-email','m@exemplo.com'); pg.fill('#f-cpf','52998224725')
        pg.click('#fechar [type=submit]'); pg.wait_for_selector('.pix'); ve(pg,nome+' pix')
        if pg.query_selector('[data-acao=simular]'): pg.click('[data-acao=simular]'); pg.wait_for_selector('.caminho'); ve(pg,nome+' pago')
        pg.goto(B+'/painel/'); pg.wait_for_timeout(700); ve(pg,nome+' painel')
        if pg.query_selector('[data-ver]'): pg.click('[data-ver]'); pg.wait_for_selector('.janela[open]'); ve(pg,nome+' ficha')
        c.close()
    b.close()
print('problemas:',total)
