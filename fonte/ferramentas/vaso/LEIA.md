# O vaso que o cliente monta no site

A página inicial e `/vaso/` deixam a pessoa escolher pétalas, torção, barriga, boca, altura e cor. O botão manda no WhatsApp um link como este, que abre exatamente o vaso dela:

    https://lillaem3d.com.br/vaso/#5-90-50-55-20-lilas
                                   │  │  │  │  │  └ cor
                                   │  │  │  │  └ altura em cm (10 a 25)
                                   │  │  │  └ boca (0 a 100)
                                   │  │  └ barriga (0 a 100)
                                   │  └ torção em graus (0 a 180)
                                   └ pétalas (3 a 9)

## Chegou um pedido

1. `python3 vaso_stl.py "<link do pedido>"` cria o STL em milímetros, oco, com parede e fundo prontos. Precisa só de numpy.
2. Imprimir com a base na mesa, camada de 0,20 mm, sem suporte, no filamento da cor pedida. A parede tem 1,26 mm, que são 3 linhas de 0,42.
3. Conferir gramas e horas antes do primeiro de cada tamanho. O preço do site saiu do PrusaSlicer com ajustes parecidos com os da A1, ainda sem impressão de teste.

## Arquivos

- `forma.py`: a conta da forma, em centímetros. É a mesma de `fonte/js/vaso-forma.js`. Mudou uma, mude a outra e o `preco_vaso` do `fonte/build.py`.
- `vaso_stl.py`: do código para o arquivo de impressão. Já desfaz o espelhamento entre a tela e a mesa.
- `fotos.py`: tira as imagens paradas com o próprio desenho do site (prateleira de `/vaso/`, imagem da vitrine, a reserva para página sem JavaScript e os recortes da mesa e do cabeçote, que o `vaso2d.js` usa em computador sem placa de vídeo). Mudou a mesa, o cabeçote ou a luz no `vaso.js`, rode `fotos.py recortes`.

## O que já foi conferido (23/12/2026)

- As 324 combinações dos extremos ficam com a parede a até 55 graus da vertical: não precisa de suporte.
- Os modelos fecham (sem furo na malha) e cabem na mesa de 25,6 cm. O maior tem 19 cm de largura.
- 13 formas fatiadas de verdade para calibrar o preço, que usa a conta do simulador:

| Vaso | Gramas | Tempo | Preço |
|---|---|---|---|
| 10 cm (4-100-50-55-10) | 29 | 1h15 | R$ 25 |
| 15 cm (4-100-50-55-15) | 61 | 1h55 | R$ 35 |
| 20 cm (5-90-50-55-20) | 108 | 2h50 | R$ 50 |
| 25 cm (4-100-50-55-25) | 157 | 3h25 | R$ 65 |
| 25 cm, o mais cheio (9-180-100-100-25) | 209 | 6h25 | R$ 80 |

Os números ficam em `fonte/dados/faixas.json`, em `vaso`.
