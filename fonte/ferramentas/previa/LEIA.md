# Prévia 3D do topo do site

Scripts usados para gerar `fonte/img/salsicha-previa.jpg`: a prévia em 3D do cachorro salsicha, no mesmo ângulo da foto `fonte/img/salsicha-foto.jpg`. Os caminhos dentro dos scripts são os da sessão em que foram feitos (`/home/claude/salsicha/...`); ajuste antes de rodar de novo.

1. `parse3mf.c`: lê o objeto de um arquivo .3mf (já descompactado) e grava vértices e triângulos em binário.
2. `render.c`: rasterizador com z-buffer, compilado como biblioteca (`gcc -O3 -shared -fPIC -o librender.so render.c -lm`).
3. `cena.py`: carrega a peça, calcula as normais e monta a câmera.
4. `ajuste.py`: acha a câmera que deixa a silhueta da renderização igual à da foto (`camera.json` é o resultado).
5. `previa.py`: renderiza a peça em lilás sobre a mesa quadriculada, com sombra, no recorte quadrado usado no site.
6. `recorte2.py`: recorta a foto editada (fundo de estúdio) na mesma janela, completando o fundo quando a janela passa da foto.
