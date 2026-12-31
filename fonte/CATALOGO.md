# O catálogo no Google e na Meta

O build faz dois arquivos com as peças de botão Comprar, com o preço de `fonte/dados/loja.json`:

| Para | Endereço |
|---|---|
| Google (Shopping, lista grátis) | `https://lillaem3d.com.br/catalogo/google.xml` |
| Meta (catálogo do Instagram e do Facebook) | `https://lillaem3d.com.br/catalogo/meta.csv` |

Mudou preço, foto ou texto? Rode o build e publique. O Google e a Meta buscam o arquivo sozinhos, no horário que você marcar.

## Antes de cadastrar

1. **Loja ligada** (`modo` em `ligada`). Em teste, os arquivos começam com "LOJA EM TESTE" e ficam fechados para robô. Não cadastre assim.
2. **Dados de quem vende** preenchidos em `loja.json`. Eles aparecem em Trocas e devoluções.
3. **Uma compra de verdade** feita e devolvida, como manda o `fonte/servidor/LEIA.md`.
4. **Termos de uso.** O Google pede política de devolução, contato, pagamento seguro e termos de serviço no site. Os três primeiros já existem. A página de termos ainda não.
5. **Frete definido.** O Google exige frete no Brasil. O site calcula pelo CEP e o arquivo não leva valor, então o frete entra na conta do Merchant Center (passo 4 abaixo).

## Google Merchant Center

Use a mesma conta Google do Perfil da Empresa.

1. Entre em https://merchants.google.com e preencha os dados do negócio. País: Brasil. Moeda: real.
2. Informe o site `https://lillaem3d.com.br` e faça a verificação. O Google mostra as formas de provar que o site é seu. Se pedir um arquivo ou uma etiqueta no site, copie o código e peça para incluir aqui.
3. Configurações (engrenagem) > Fontes de dados > Adicionar origem de produtos > Adicionar produtos de um arquivo. Cole o endereço do `google.xml` e marque a busca diária.
4. Nas configurações de frete, crie o envio para o Brasil. O valor de lá não pode ser menor do que o cobrado no site. Compare com alguns CEPs no botão Calcular de uma peça.
5. Nas políticas de devolução, ponha 7 dias, devolução grátis, com o endereço `https://lillaem3d.com.br/trocas-e-devolucoes/`.
6. Espere a análise e veja a lista de problemas de cada peça.

## Meta: Instagram e Facebook

Precisa de Instagram comercial ligado a uma Página do Facebook e a um portfólio empresarial.

1. Entre em https://business.facebook.com/commerce e crie um catálogo de produtos vendidos online, em reais.
2. No catálogo, abra Origens de dados, escolha feed de dados, "Usar uma URL" e cole o endereço do `meta.csv`. Programe a busca uma vez por dia.
3. Nas configurações do portfólio, em Domínios, verifique `lillaem3d.com.br`. A Meta dá uma etiqueta, um arquivo ou um registro de DNS. O DNS fica no Cloudflare.
4. Ligue o catálogo ao Instagram e à Página, com a finalização da compra no site. A Meta analisa antes de liberar a marcação de produto nos posts.

Os nomes dos menus mudam de tempos em tempos. Vale o endereço do arquivo.

## Peça nova no catálogo

1. Ponha a peça à venda em `loja.json`. Só desenho próprio.
2. Em `fonte/catalogo.py`, na lista `FICHAS`, escreva título, cores e o número da categoria, tirado de https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt. Foto do catálogo não pode ter texto, preço nem selo.
3. Em `fonte/ferramentas/loja/prova_catalogo.py`, ponha o nome dela em `NOSSAS` e a categoria em `CATEGORIAS`.
4. Rode `python3 fonte/build.py` e `python3 fonte/ferramentas/loja/prova_catalogo.py`.

Peça com `"pausada": true` sai do catálogo no próximo build.

## O que o catálogo não leva, e por quê

- **Frete e prazo dos Correios:** dependem do CEP. Vai só o prazo de preparo, de `loja.json`.
- **Nota e avaliação:** só entram quando existirem de verdade.
- **Kit de 5:** usa a foto com três peças, porque ainda não há foto com cinco. Vale tirar uma.
