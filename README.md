# Lilla em 3D: site

Site da Lilla em 3D, impressão 3D sob medida em Sinop, MT. Publicado em https://lillaem3d.com.br pelo Cloudflare Pages: cada envio para a branch `main` publica sozinho, em 1 a 2 minutos.

## Como está organizado

- `fonte/`: tudo o que se edita.
  - `site.json`: nome, WhatsApp, Instagram, endereço do site e os links curtos (`/whatsapp`, `/zap`, `/cartao`).
  - `paginas/`: uma página por arquivo (`inicio`, `materiais`, `reposicao`, `brindes`, `como-pedir`, `404`). O bloco no topo de cada arquivo tem o título e a descrição que aparecem no Google.
  - `partes/`: pedaços que se repetem (cabeçalho, rodapé, faixa de chamada, simulador, formulário "Monte seu pedido", ícones e o `_headers`).
  - `dados/faixas.json`: premissas do simulador de preço.
  - `dados/duvidas.json`: perguntas frequentes.
  - `dados/pecas.json`: peças da galeria (foto, nome e texto).
  - `img/`: fotos originais, na proporção 4:5.
  - `css/lilla.css`, `js/site.js` e `js/simulador.js`.
  - `fontes/`: as letras do site (Fraunces e DM Sans), com as licenças.
  - `legado/`: o site antigo, de uma página só, guardado só como referência.
- `site/`: o site pronto, gerado pelo build. Não edite aqui, porque é refeito a cada build.
- `wrangler.toml`: diz ao Cloudflare Pages que a pasta publicada é `site/`.

## Editar e publicar

1. Edite os arquivos em `fonte/`.
2. Monte o site: `python3 fonte/build.py` (precisa de Python 3 e do Pillow: `pip install pillow`).
3. Confira no navegador: `cd site && python3 -m http.server 8000` e abra http://localhost:8000
4. Envie para a branch `main`: `git add -A && git commit -m "..." && git push`.

## Marcações usadas nas páginas

- `{{nome}}`: valores do `site.json` e do bloco do topo da página.
- `{% parte nome chave=valor %}`: insere `fonte/partes/nome.html`.
- `{% wa Mensagem %}`: link do WhatsApp com a mensagem pronta.
- `{% foto nome alt="..." tam="..." %}`: foto de `fonte/img/nome.jpg`, em WebP e JPG, em dois tamanhos.
- `{% icone nome %}`: ícone de `partes/icones.html`.
- `{% galeria %}`, `{% duvidas inicio %}` ou `{% duvidas todas %}`, `{% bolinhas 2 %}` e `{% dados_simulador %}`.

## Simulador de preço

Usa a mesma conta da calculadora de preços da Lilla (filamento, máquina, falhas, trabalho e lucro, arredondado de R$ 5 em R$ 5; a partir de 10 peças iguais entra o lucro de brinde. O site não tem pedido mínimo (`minimo_pedido` em 0)). As premissas ficam em `fonte/dados/faixas.json`: preço do kg de cada material, custos da impressora e, para cada tamanho, os gramas e as horas de uma peça simples e de uma peça cheia. Ao rodar o build, ele mostra a tabela de faixas para 1 peça, para conferir. Só os preços finais vão para a página.

## Regras do conteúdo

- Não prometer peça pronta no mesmo dia, nem refazer ou ajustar defeito (o que existe é a prévia antes de imprimir).
- Não usar personagens, escudos de clubes ou marcas de terceiros.
- Não citar o programa de fatiamento.
- Só fotos reais de peças feitas pela Lilla. Nada de avaliações ou números inventados.
- Contatos oficiais: WhatsApp (66) 99209-6109 e Instagram @lillaem3d.
