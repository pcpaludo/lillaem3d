# A loja do site

O que existe: botão Comprar em cinco peças, nome aparecendo na foto, sacola, frete por CEP, Pix na nossa página, cartão na página do Mercado Pago, página do pedido para o cliente e painel de pedidos em `/painel/`. Tudo roda no Cloudflare Pages, sem mensalidade e sem servidor próprio.

## Os três modos (`fonte/dados/loja.json`, campo `modo`)

| Modo | O que acontece |
|---|---|
| `desligada` | O site fica como antes: só WhatsApp. As páginas da loja nem são criadas |
| `teste` | Tudo funciona, com a faixa amarela. Sem as chaves, o pagamento é de mentira, o frete é de exemplo e os pedidos somem em até 3 dias. No endereço principal a loja em teste não aceita pedido |
| `ligada` | Venda de verdade. O build não deixa ligar sem os dados de quem vende |

## Para vender de verdade

1. **Dados de quem vende**, em `loja.json`: nome, CPF ou CNPJ, endereço e e-mail. Aparecem em Trocas e devoluções (Decreto 7.962/2013).
2. **Banco de pedidos.** No Cloudflare: Storage & databases > D1 > Create, nome `lillaem3d-pedidos`. O número (ID) dele vai no `wrangler.toml`, no trecho que já está lá comentado. As tabelas se criam sozinhas.
3. **Chaves**, em Workers & Pages > lillaem3d > Settings > Variables and Secrets, sempre como **Secret**. Quem digita é o Paulo. Nunca vão para o repositório.

| Nome | O que é | Onde pegar |
|---|---|---|
| `MP_ACCESS_TOKEN` | Chave do Mercado Pago (Access Token de produção) | mercadopago.com.br/developers > Suas integrações > a aplicação > Credenciais de produção |
| `MP_WEBHOOK_SECRET` | Assinatura dos avisos de pagamento | Na mesma aplicação: Webhooks. Endereço `https://lillaem3d.com.br/api/mercadopago`, evento Pagamentos |
| `SUPERFRETE_TOKEN` | Chave da SuperFrete | web.superfrete.com > Integrações |
| `PAINEL_SENHA` | Senha do painel, com 10 letras ou mais | Inventar uma, que não seja de outro lugar |
| `LOJA_CEP` | CEP de onde sai a encomenda (opcional; sem ele vale o CEP geral de Sinop) | |

4. `modo` em `ligada`, `python3 fonte/build.py`, e publicar na `main`.
5. Fazer uma compra de verdade, pequena, com um e-mail que **não** seja o da conta do Mercado Pago (ele recusa pagar a si mesmo), e devolver depois.

## O dia a dia

| Quero... | Onde |
|---|---|
| Mudar preço | `loja.json` **e** `pecas.json`. O build recusa se os dois não baterem |
| Parar de vender uma peça por um tempo | Painel > Peças > Pausada: o Comprar vira WhatsApp na hora. Para sempre, `"pausada": true` nela, em `loja.json` |
| Contar o estoque das prontas | Painel > Peças. Baixa quando o pedido é pago e volta quando é cancelado ou devolvido. Vazio vende sem contar |
| Cupom de desconto | Painel > Cupons. Sai das peças, nunca da entrega. O uso conta quando o pedido é pago |
| Vendas do mês e planilha | Painel > Resumo |
| Mudar prazo | `prazo_pronta` e `prazo_encomenda`, em dias úteis |
| Cobrar a entrega em Sinop | `sinop.entregar` |
| Pôr uma peça nova à venda | Um item em `produtos` com o mesmo nome (slug) do `pecas.json`. Só desenho próprio: as do MakerWorld são de uso pessoal |
| Vender, ou parar de vender, o vaso e o chaveiro com nome do simulador | `sob_medida`, em `loja.json`. O preço sai de `faixas.json`, o mesmo do simulador |
| Prévia do nome em outra peça | `fonte/ferramentas/nome/placas.py` |
| Devolver dinheiro | No Mercado Pago. O pedido muda sozinho para Devolvido |

## Avisos e etiqueta

Tudo aqui é opcional e fica desligado sem a chave. As chaves entram no Cloudflare, em Workers & Pages > lillaem3d > Settings > Variables and Secrets, como **Secret**. Quem digita é o Paulo.

| Nome | O que é | Onde pegar | Sem ela |
|---|---|---|---|
| `AVISO_CANAL` | Canal do aviso no celular | Inventar um nome secreto, de 16 a 64 letras, números, `-` ou `_`. No aplicativo ntfy (Android e iPhone), assinar o mesmo nome | Nenhum aviso no celular |
| `RESEND_API_KEY` | Chave do e-mail | resend.com > API Keys, com permissão só de enviar. Depois, ponha `"avisos_por_email": true` em `loja.json`, para a página de privacidade citar o Resend | Nenhum e-mail sai |
| `EMAIL_DE` | Quem assina o e-mail, assim: `Lilla em 3D <pedidos@lillaem3d.com.br>` | O domínio precisa estar verificado em resend.com > Domains | Nenhum e-mail sai |
| `EMAIL_DONOS` | E-mail dos donos, até cinco, separados por vírgula | | Os donos não recebem e-mail. O do cliente continua |
| `REMETENTE_NOME` | Nome de quem envia, como sai na etiqueta | | O botão da etiqueta fica apagado e diz o que falta |
| `REMETENTE_DOC` | CPF ou CNPJ de quem envia | | Igual |
| `REMETENTE_ENDERECO` | Endereço e telefone de quem envia, em uma linha: `{"rua":"","numero":"","complemento":"","bairro":"","cidade":"","uf":"","cep":"","telefone":""}` | | Igual. Só o complemento pode ficar vazio |

`SUPERFRETE_TOKEN` é a mesma chave do frete. Depois de mudar uma chave, publique o site de novo para ela valer.

**Avisos** (`extras/avisos.js`)

- Pedido pago: aviso no celular e e-mail para os donos, com o número, as peças e o valor. Não leva nome, telefone, endereço, CPF nem o nome gravado na peça.
- Quem comprou recebe e-mail em três momentos: pagamento confirmado, pedido enviado (com o rastreio, se ele foi digitado) e pedido entregue.
- Quem souber o nome do canal lê os avisos. Se ele vazar, troque o `AVISO_CANAL` e assine o novo no celular.
- Cada aviso sai uma vez só por pedido e por situação, com no máximo 4 segundos de espera. Se o serviço falhar, o pedido segue e o aviso não é repetido: a falha fica no registro do Cloudflare.
- Na loja em teste, o assunto começa com "Teste:". Pagamento de mentira não manda e-mail para desconhecido, só para endereço que esteja em `EMAIL_DONOS`.

**Etiqueta** (`extras/etiqueta.js`)

- O botão "Preparar etiqueta na SuperFrete" aparece na ficha do pedido pago que vai pelos Correios. Ele cria o envio no carrinho da SuperFrete e mostra o número. O painel nunca paga: confira os dados e pague no site deles.
- Cada pedido tem um envio só. Se a SuperFrete não responder, o painel pede para procurar o pedido no site deles antes de preparar de novo.
- **Confira o primeiro envio campo por campo.** A página oficial da rota do carrinho não deixa programa ler, então os nomes dos campos ainda não foram conferidos nela. O começo do `etiqueta.js` diz o que falta confirmar em superfrete.readme.io/reference/adicionar-frete-carrinho.

## Como funciona por dentro

- `functions/api/[[rota]].js` só chama `app.js`, onde estão todos os endereços.
- **O preço nunca vem do navegador.** `precos.js` refaz a conta com `dados.js` (feito pelo build) e recusa se o total não bater com o que a pessoa viu.
- `frete.js`: CEP pelo ViaCEP, com a BrasilAPI de reserva. A cotação da SuperFrete vale 30 minutos.
- `pagamento.js`: o aviso do Mercado Pago só serve de lembrete. O servidor consulta o pagamento lá e confere valor e pedido antes de marcar como pago. Se o aviso não chegar, a página do pedido pergunta sozinha.
- `pedidos.js`: situações `aguardando`, `pago`, `producao`, `pronto`, `enviado`, `entregue`, `cancelado` e `devolvido`. Aviso repetido, clique duplo e segundo pagamento são tratados.
- `painel.js`: senha, cookie assinado de 14 dias, seis tentativas a cada 15 minutos. Pedido sem pagamento há 7 dias é cancelado; cancelado há 90 dias perde os dados da pessoa.
- O CPF só é pedido para os Correios, não volta para a tela do cliente e aparece escondido no painel.

## Provar antes de publicar

`fonte/ferramentas/loja/prova.sh` sobe tudo com serviços de mentira e confere mais de cem casos: preço adulterado, CEP errado, pagamento falso, valor menor, cartão recusado, estorno, chute de senha. Depois faz a compra inteira no celular e no computador e passa a verificação de acessibilidade.
