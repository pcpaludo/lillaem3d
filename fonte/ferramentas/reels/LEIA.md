# Reels da Lilla

Os vídeos do Instagram, em que a peça se imprime dentro do vão. Precisa de Python com OpenCV, Playwright com o Chrome e ffmpeg.

- `reel_cores.py`: a mesma peça trocando de cor. Roda sozinho e grava o vídeo e a capa em `fonte/instagram/pronto/reels/`. A ordem das cores é `ORD`, em `cores_arte.py`. Para outra peça, troque `escultura` por outro recorte de `../estudio/recortes/`.
- `reels.py`: o motor (vão, etiqueta, bico da impressora, passagem de uma cena para outra). Os reels "projeto a peça" e "peças com preço" saíram dele.
- `som.py`: a trilha, feita aqui mesmo, sem música de terceiros.
- `capa_precos.py`: a capa do reel "peças com preço", tirada de um quadro do vídeo. Em imagem religiosa, use só quadro com a figura inteira, nunca pela metade.
- `reel_cruz.py`: reel com filmagem de verdade (celular) em tela cheia, etiqueta com o texto e o vão da estante no fim. Precisa dos quadros da filmagem já ampliados e do `roteiro.json`, que ficam fora do repositório. Serve de modelo para a próxima peça filmada.
