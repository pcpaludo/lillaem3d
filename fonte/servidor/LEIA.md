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
