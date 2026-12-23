# Vaso e chaveiro em 3D (experimento de 23/12/2026)

Página de teste, num HTML só. Não faz parte do build do site e nada aqui vai para `site/`.

- `pagina.js`: o vaso (`montaVaso`) e o chaveiro com nome (`montaPlaca`), em WebGL2 puro, sem biblioteca.
- `pagina.html`: marcação e estilo de cada seção. `montar.py` embute fontes e fotos e gera `index.html`.

Para levar ao site, separar `montaVaso` e `montaPlaca` em arquivos próprios em `fonte/js/`, porque a política de segurança só aceita script de arquivo.
