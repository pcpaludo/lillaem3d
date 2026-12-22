# Instagram da Lilla

O feed é a estante: cada post é um vão, com a peça, o nome e o preço na etiqueta. 1080x1440.

- `pronto/feed/`: os posts, uma pasta por post, imagens na ordem do carrossel.
- `pronto/reels/`: os vídeos (1080x1920, com trilha própria) e as capas. As capas servem para a grade.
- `pronto/stories/` e `pronto/destaques/`: stories e capas de destaque, para publicar pelo celular.
- `fotos/`: as peças no formato do vão, para montar post novo.
- `feed.py`: a lista de posts. Post novo é uma linha: `post('10-caveira', peca('caveira', 'Caveira porta-joias', 'Para anel, brinco e moeda', 50))`. Depois: `python3 feed.py 10`.
- `destaques.py`: stories e capas de destaque.

- `pronto/quadradas/`: todas as peças em 1080x1080, para o catálogo do WhatsApp e o Google.
- `legendas.md`: legendas, datas, nome, bio e o que já foi publicado.

Regras: legenda começa com peça e preço. Fale direto (fazemos, entregamos), sem "dá para" nem "a gente vê se". Sinop entra no máximo uma vez por post, na linha de entrega ou numa hashtag. Sem prazo de "mesmo dia", sem personagem nem escudo de time. A tabela de chaveiros vem de `fonte/dados/faixas.json`.
