# Estúdio de fotos da Lilla

Faz a foto de produto a partir da foto de celular: recorta a peça de verdade e põe sobre papel nas cores da marca, com luz e sombra. A peça não muda, só o fundo e a luz.

- `recortes/`: cada peça em fundo transparente (WebP). Serve também para anúncio, cartão ou catálogo.
- `recorte.py`: cria um recorte novo. Ex.: `python3 recorte.py foto.jpg vaso branco .2 .1 .8 .9`
- `finais.py`: a lista `C` diz, para cada foto do site, o recorte, a cor do papel, o tamanho e o ângulo da câmera. `python3 finais.py escultura` refaz só essa.
- `borda.py`: cenas de prateleira (Jesus sentado na beira e o grupo dos religiosos na mesma escala).
- `nichos.py`: fotos quadradas da estante da página inicial. `ig_nicho.py`: fotos do formato do Instagram.

`pitch` é o quanto a câmera olhava para baixo, em graus: 15 a 25 para foto de frente, 40 a 55 para foto tirada de cima, `deitado=True` para peça deitada. É isso que faz a sombra parecer certa.

Depois de trocar uma foto do site, rode `fonte/ferramentas/capas/gerar.py` e `fonte/build.py`.
