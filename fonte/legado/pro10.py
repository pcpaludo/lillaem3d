"""12/12: vídeo da vila acesa (luminária que troca de cor) no topo do site, no lugar da foto. Roda depois do pro9."""
P = '/home/claude/lilla/project/Main.dc.html'
s = open(P, encoding='utf-8').read()
old_img = s[s.index('<img src="/_blob/5d80a70fd4cb2fc72bbfb53b4e069a18"'):]
old_img = old_img[:old_img.index('>') + 1]
style = old_img[old_img.index('style="') + 7:]
style = style[:style.index('"')]
video = ('<video class="herovid" src="/_blob/vilaluzes0000000000000000000000mp4" poster="/_blob/vilaluzes0000000000000000000000jpg" '
         'autoplay muted loop playsinline preload="auto" width="576" height="720" '
         'aria-label="Vídeo da vila na montanha impressa em 3D, acesa por dentro e trocando de cor: vermelho, branco, amarelo e verde" '
         f'style="{style}"></video>')
assert s.count(old_img) == 1
s = s.replace(old_img, video)
old_cap = '<span style="font-size: 13px; color: #6B4A5A">Peça feita por nós</span>'
assert s.count(old_cap) == 1
s = s.replace(old_cap, '<span style="font-size: 13px; color: #6B4A5A">Luminária que troca de cor</span>')
open(P, 'w', encoding='utf-8').write(s)
print('pro10 ok')
