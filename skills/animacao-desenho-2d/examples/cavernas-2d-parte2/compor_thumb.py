from PIL import Image, ImageDraw, ImageFont
import os
D = os.path.dirname(os.path.abspath(__file__))
F = os.path.join(D, '../../../engine/fontes/InterDisplay-Black.otf')
im = Image.open(os.path.join(D, 'render/capa.png')).convert('RGB')
W, H = im.size
d = ImageDraw.Draw(im)
def linha(txt, y, tam, cor, contorno=14):
    f = ImageFont.truetype(F, tam)
    w = d.textlength(txt, font=f)
    while w > W - 80:
        tam -= 4; f = ImageFont.truetype(F, tam); w = d.textlength(txt, font=f)
    d.text(((W - w) / 2, y), txt, font=f, fill=cor, stroke_width=contorno, stroke_fill='black')
linha('FIZ FOGO', 140, 190, '#ffd60a')
linha('COM GELO', 340, 190, '#8fe3ff')
# selo parte 2
f = ImageFont.truetype(F, 70)
txt = 'PARTE 2'
w = d.textlength(txt, font=f)
x0, y0 = (W - w) / 2 - 40, 570
d.rounded_rectangle([x0, y0, x0 + w + 80, y0 + 110], 30, fill='#e63946', outline='black', width=8)
d.text((x0 + 40, y0 + 14), txt, font=f, fill='white')
linha('NA ERA DAS CAVERNAS', 710, 70, 'white', 10)
os.makedirs(os.path.join(D, '../render'), exist_ok=True)
im.save(os.path.join(D, '../render/thumb.png'))
im.convert('RGB').save(os.path.join(D, '../render/thumb.jpg'), quality=92)
