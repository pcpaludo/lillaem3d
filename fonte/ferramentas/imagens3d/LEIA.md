# Imagens feitas em 3D

As duas imagens do site que não são foto de peça: os chaveiros "Sua logo" (`fonte/img/chaveiros-logo.jpg`) e a engrenagem partida ao lado da nova (`fonte/img/peca-nova.jpg`). O site avisa "Imagem ilustrativa".

- Precisa do Python 3.13 com o Blender: `pip install bpy`.
- Os desenhos dos chaveiros vêm da fonte livre Font Awesome 6: `npm pack @fortawesome/fontawesome-free@6.7.2` e aponte `ICONES` para `webfonts/fa-solid-900.ttf`. A letra é a Poppins Bold.
- Prévia rápida: `python engrenagem.py --esc .4 --spp 24 --saida previa.png`. Final: `--esc 1 --spp 110`.
- Outra cor ou outro desenho: no fim de `chaveiros.py`, cada linha `chaveiro(...)` tem a cor do corpo, a cor do relevo e o ícone.
