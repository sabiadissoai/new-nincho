# Foto de perfil 1080x1080 (segura para corte em círculo): cena 3D + anel com o nome do canal.
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
import math, os
D = os.path.dirname(os.path.abspath(__file__))
F = '/usr/share/fonts/opentype/inter/'
S = 1080
def cena(n):
    im = Image.open(os.path.join(D, 'render', 'quadros', f'cena0{n}_meio.png')).convert('RGB')
    im = ImageEnhance.Color(im).enhance(1.25)
    return ImageEnhance.Contrast(im).enhance(1.06)
def circulo(sz, margem=0):
    m = Image.new('L', (sz * 4, sz * 4), 0)
    ImageDraw.Draw(m).ellipse((margem * 4, margem * 4, (sz - margem) * 4 - 1, (sz - margem) * 4 - 1), fill=255)
    return m.resize((sz, sz), Image.LANCZOS)
def anel_texto(img, texto, raio, centro_ang, fonte, cor, borda, espaco=1.0):
    d = ImageDraw.Draw(img)
    larg = [d.textlength(c, font=fonte) for c in texto]
    total = sum(larg) * espaco
    ang_total = total / raio
    a = math.radians(centro_ang) + ang_total / 2
    for c, w in zip(texto, larg):
        da = (w * espaco) / raio
        th = a - da / 2
        x, y = S / 2 + raio * math.cos(th), S / 2 + raio * math.sin(th)
        t = Image.new('RGBA', (240, 240), (0, 0, 0, 0))
        ImageDraw.Draw(t).text((120, 120), c, font=fonte, fill=cor, anchor='mm', stroke_width=borda, stroke_fill='#111111')
        t = t.rotate(math.degrees(math.pi / 2 - th), resample=Image.BICUBIC)
        img.alpha_composite(t, (int(x - 120), int(y - 120)))
        a -= da
def montar(n, com_nome, saida):
    base = Image.new('RGBA', (S, S), '#ffd60a')
    BAND = 128 if com_nome else 46
    inner = S - 2 * BAND
    sc = cena(n).resize((inner + 40, inner + 40), Image.LANCZOS).crop((20, 10, inner + 20, inner + 10))
    # anel: azul escuro com borda amarela
    d = ImageDraw.Draw(base)
    d.ellipse((0, 0, S - 1, S - 1), fill='#1f3b73')
    d.ellipse((10, 10, S - 11, S - 11), outline='#ffd60a', width=12)
    d.ellipse((BAND - 14, BAND - 14, S - BAND + 13, S - BAND + 13), fill='#ffd60a')
    base.paste(sc, (BAND, BAND), circulo(inner))
    if com_nome:
        anel_texto(base, 'FATOS GLOBAL', S / 2 - BAND / 2 - 4, 90, ImageFont.truetype(F + 'InterDisplay-Black.otf', 86), '#ffd60a', 7, 1.04)
        # estrelinhas dos lados
        for ang in (200, 340):
            x, y = S / 2 + (S / 2 - BAND / 2 - 4) * math.cos(math.radians(ang)), S / 2 + (S / 2 - BAND / 2 - 4) * math.sin(math.radians(ang))
            pts = [(x + (26 if k % 2 == 0 else 11) * math.cos(math.radians(-90 + k * 36)), y + (26 if k % 2 == 0 else 11) * math.sin(math.radians(-90 + k * 36))) for k in range(10)]
            d.polygon(pts, fill='#ffffff', outline='#111111')
    base.convert('RGB').save(saida, quality=95)
montar(2, True, os.path.join(D, 'perfil_fatos_global.png'))
montar(2, False, os.path.join(D, 'perfil_fatos_global_sem_nome.png'))
montar(1, True, os.path.join(D, 'perfil_fatos_global_v2.png'))
print('ok')
