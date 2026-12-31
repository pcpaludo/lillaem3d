# Lilla em 3D: site

Site da Lilla em 3D, impressão 3D sob encomenda em Sinop, MT. Publicado em https://lillaem3d.com.br pelo Cloudflare Pages: cada envio para a branch `main` publica sozinho, em 1 a 2 minutos.

A ideia do site é uma estante: cada peça num vão colorido, com etiqueta de preço, e um vão vazio para a ideia de quem visita. Em cima dela fica o palco, onde a pessoa monta um vaso em 3D, vê a prévia, dá o ok e ele se imprime. O feed do Instagram usa o desenho da estante.

## O dia a dia

| Quero... | Onde mexer |
|---|---|
| Colocar ou mudar um preço | `fonte/dados/pecas.json`: campo `preco` da peça. Peça com preço precisa também de `artigo`, `pedir` e `material` (copie de outra que já tem) |
| Colocar uma peça nova | Foto 4:5 em `fonte/img/`, um item em `pecas.json` e depois `python3 fonte/ferramentas/capas/gerar.py` para a imagem que aparece ao compartilhar o link |
| Mudar a ordem das peças | A ordem dos itens em `pecas.json`. As novas vão sozinhas para o começo da prateleira |
| Marcar peça nova | Campo `novo` com a data de entrada (`"2026-12-29"`). A etiqueta "Nova" sai sozinha depois de 45 dias, no próximo build |
| Preço de kit | `preco` com o número e `preco_texto` com o que aparece ("3 por R$ 34,90") |
| Mudar os tipos (Religiosos, Casa, Mesa e games...) | `grupos` em `pecas.json`: `/pecas/`, os filtros e as portas da página inicial mudam juntos |
| Trocar as peças da página inicial | `fonte/paginas/inicio.html`: linhas `{% nicho ... %}` (estante) e `{% pecas ... %}` (grade) |
| Incluir ou tirar uma cor | `fonte/dados/cores.json`. A seção "Escolha a cor" muda sozinha |
| Pôr outra peça no "Escolha a cor" | Uma linha em `fonte/ferramentas/estudio/tons.py`, rodar `python3 tons.py nome` e acrescentar em `vitrine`, no `cores.json` |
| Chegou pedido do vaso montado no site | `fonte/ferramentas/vaso/LEIA.md`: do link do pedido ao arquivo de impressão |
| Chegou pedido de chaveiro com nome | `fonte/ferramentas/chaveiro/LEIA.md` |
| Trocar os vasos prontos de `/vaso/` | `fonte/dados/vasos.json` |
| Mudar uma resposta | `fonte/dados/duvidas.json` |
| Ajustar o simulador ou a tabela de chaveiros | `fonte/dados/faixas.json` |
| Preço, prazo, frete ou peças da loja (botão Comprar) | `fonte/dados/loja.json`. O guia inteiro está em `fonte/servidor/LEIA.md` |
| Ligar, testar ou desligar a loja | Campo `modo` em `loja.json`: `desligada`, `teste` ou `ligada` |
| Pôr as peças no Google Shopping e no catálogo do Instagram | `fonte/CATALOGO.md` |
| Ver e andar com os pedidos | https://lillaem3d.com.br/painel/ (com a loja ligada) |

Depois de qualquer mudança:

1. `python3 fonte/build.py` (precisa de Python 3.9+ e Pillow 11.3+: `pip install pillow`). A primeira vez leva alguns minutos por causa das fotos; as seguintes, meio minuto.
2. Confira: `cd site && python3 -m http.server 8000` e abra http://localhost:8000
3. `git add -A && git commit -m "..." && git push` na branch `main`.
4. Mexeu na loja? Antes de publicar, rode `fonte/ferramentas/loja/prova.sh`.

## Como está organizado

- `fonte/`: tudo o que se edita.
  - `site.json`: nome, WhatsApp, Instagram, link do Google e endereços curtos: `/whatsapp`, `/zap`, `/cartao`, `/insta` e `/avaliar` (abre a avaliação no Google).
  - `paginas/`: `inicio`, `pecas`, `vaso`, `religiosos`, `presentes`, `reposicao`, `brindes`, `materiais`, `como-pedir` e `404`. O bloco no topo de cada arquivo tem o título e a descrição do Google, a imagem de compartilhamento (`capa`) e a mensagem padrão do WhatsApp daquela página.
  - `partes/`: pedaços que se repetem. `peca.html` é o modelo da página de cada peça, `ideia.html` é o vão vazio, `vaso.html` é o palco e `chaveiro.html` é o chaveiro com nome.
  - `dados/`: peças, cores, dúvidas, simulador e loja (`loja.json`, e `previas.json` com o lugar do nome em cada foto).
  - `servidor/`: a parte da loja que roda no Cloudflare (preço, frete, Pix, cartão, pedidos e painel). Tem um `LEIA.md` próprio.
  - `img/`: fotos em 4:5. `nicho-*.jpg` são as quadradas da estante da página inicial. `previa-foto` e `previa-modelo` são o par da comparação e precisam ter o mesmo enquadramento.
  - `capas/` e `icones/`: gerados por `ferramentas/capas/gerar.py`.
  - `css/lilla.css`, `js/site.js`, `js/simulador.js`, `js/cores.js` (a peça que muda de cor), `js/vaso.js` e `js/chaveiro.js` (os desenhos em 3D, com a base comum em `js/palco3d.js`; o vaso usa também `js/vaso-forma.js`, a conta da forma, e `js/vaso2d.js`, o desenho para computador sem placa de vídeo) e `fontes/` (Fraunces e DM Sans, com as licenças).
- `site/`: o site pronto. Não edite aqui, porque é refeito a cada build.
- `fonte/instagram/`: artes do Instagram, reels e o gerador, no mesmo desenho do site. Tem um `LEIA.md` próprio.
- `functions/`: a porta de entrada do servidor da loja. Só chama `fonte/servidor/app.js`.
- `fonte/ferramentas/loja/`: as provas da loja, com serviços de mentira. `fonte/ferramentas/nome/`: a foto sem o nome, para a prévia.
- `fonte/ferramentas/estudio/`: o estúdio que transforma foto de celular em foto de produto, com os recortes das peças. Tem um `LEIA.md` próprio.
- `fonte/legado/`: o primeiro site, de uma página só, guardado como referência.
- `.cache/`: fotos já convertidas (não vai para o repositório).
- `wrangler.toml`: diz ao Cloudflare Pages que a pasta publicada é `site/`.

O build cria uma página por peça em `/pecas/<slug>/`, o `sitemap.xml`, os dados estruturados (negócio, produto com preço, perguntas), as fotos em AVIF e JPG e a política de segurança do `_headers`.

## Marcações usadas nas páginas

- `{{nome}}`: valores do `site.json` e do bloco do topo da página.
- `{% parte nome chave=valor %}`: insere `fonte/partes/nome.html`.
- `{% wa Mensagem %}`: link do WhatsApp com a mensagem pronta.
- `{% foto nome alt="..." tam="..." %}`: foto de `fonte/img/nome.jpg` em vários tamanhos.
- `{% nicho slug foto=nicho-nome %}`: vão da estante, com o preço embaixo.
- `{% pecas todas %}`, `{% pecas fe %}` ou `{% pecas slug-1,slug-2 %}`: cartões de peça.
- `{% prateleiras %}` e `{% filtros %}`: a página `/pecas/` separada por tipo. `{% tipos fe=foto casa=foto %}`: as portas por tipo da página inicial.
- `{% dados_vaso %}`, `{% preco_vaso 5-90-50-55-20 %}`, `{% vasos_prontos %}`, `{% dados_chaveiro %}` e `{% tintas base Amarelo %}`: as partes em 3D. A página que usa precisa de `vaso: sim` ou `chaveiro: sim` no topo, e de `topo: noite` para o cabeçalho escuro.
- `{% se_loja %}...{% senao %}...{% fim %}`: um texto com a loja aberta e outro com ela desligada. `{% prazo pronta %}` e `{% vendedor nome %}`: prazo e dados de quem vende, tirados de `loja.json`. `{% copia arquivo %}`: leva um arquivo de `fonte/img/` como está e devolve o endereço dele.
- `{% loja_balcao %}`, `{% loja_menu %}` e `{% loja_nomes %}`: a primeira tela com as peças que vendem pelo site, as prateleiras do topo e as peças com nome gravado, tiradas de `loja.json`. Campo de página terminado em `_loja` (`topo_loja`, `descricao_loja`) vale no lugar do campo de mesmo nome com a loja aberta.
- `{% duvidas todas %}`, `{% paleta Preto %}`, `{% vitrine %}`, `{% icone nome %}`, `{% bolinhas 2 %}`, `{% total_pecas %}`, `{% ate_cm media %}`, `{% tabela_chaveiro %}`, `{% faixa ... %}` e `{% dados_simulador %}`.

## Simulador e tabela de chaveiros

Usam a mesma conta da calculadora de preços da Lilla (filamento, máquina, falhas, trabalho e lucro, arredondado de R$ 5 em R$ 5; a partir de 10 peças iguais entra o lucro de brinde). As faixas foram conferidas com as peças que já têm preço, para o simulador não desmentir a vitrine. Ao rodar o build, ele mostra a tabela para 1 peça. Só os preços finais vão para a página, nunca os custos.

## As partes em 3D

WebGL2 puro, sem biblioteca: 19 KB no vaso e 9 KB no chaveiro. O desenho só roda enquanto aparece na tela e enquanto algo se mexe. Em computador sem placa de vídeo (aceleração desligada, acesso remoto) ou lento demais, a mesma impressão é desenhada num canvas comum, com a mesa e o cabeçote em imagem: muda forma, cor e nome do mesmo jeito. Se o 3D demorar mais de 3 segundos para ligar, ou ligar e não desenhar nada, o desenho leve entra no lugar. Sem JavaScript fica uma imagem parada. **Antes de publicar mudança em `fonte/js`, rode `python3 fonte/ferramentas/vaso/conferir.py`:** ele abre o site como um cliente e confere se o vaso e o chaveiro aparecem. Quem desligou as animações do aparelho vê a peça pronta, e ela imprime se a pessoa apertar o botão. A cena usa medidas reais, e a mesa tem os 25,6 cm da impressora. A política de segurança do site barra script dentro do HTML, então tudo fica em arquivo.

## Regras do conteúdo

- Não prometer peça pronta no mesmo dia, nem refazer ou ajustar defeito (o que existe é a prévia antes de imprimir). A única exceção é a página Trocas e devoluções, que diz o que a lei manda na venda pela internet.
- À venda com botão Comprar, só peça de desenho próprio. As de modelo do MakerWorld continuam pelo WhatsApp.
- Não usar personagens, escudos de clubes ou marcas de terceiros.
- Não citar o programa de fatiamento.
- Só fotos reais de peças feitas pela Lilla. Pode trocar o fundo e a luz, não a peça. Montagem precisa ser avisada.
- Peça de modelo que não permite venda entra como `"exemplo": true`: sem preço e com o botão "Quero algo parecido".
- Peça que só existe na medida do cliente entra como `"sob_medida": true`. O chaveiro usa `"tabela": "chaveiro"`: a etiqueta mostra o preço do lote de 10, tirado da mesma tabela da página de brindes.
- Imagem que não é foto de peça nossa entra com `"ilustrativa": true`, e a página avisa "Imagem ilustrativa". As que existem são chaveiros e engrenagem, feitas em `fonte/ferramentas/imagens3d/`, e o vaso, tirada do próprio desenho em 3D. Quando sair o primeiro vaso da impressora, trocar pela foto.
- Falar direto: "fazemos", "entregamos", "respondemos". Nada de "dá para fazer", "a gente vê se dá" ou "costuma".
- Sinop aparece uma vez na abertura, uma na entrega e uma no rodapé. Não repetir em títulos e parágrafos.
- Não citar o nome de quem atende nem de ninguém da equipe.
- As cores ficam à vista na página inicial, sem número que pareça limite. A cor simulada precisa ser avisada.
- Nada de avaliações, prazos ou números inventados.
- A flor da marca usa sempre #BEABC9, #9479B0 e #4E1A33. Em fundo colorido, vai dentro do círculo creme.
- Contatos oficiais: WhatsApp (66) 99209-6109 e Instagram @lillaem3d.
