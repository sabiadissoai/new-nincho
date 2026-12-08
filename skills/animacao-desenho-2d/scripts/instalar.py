#!/usr/bin/env python3
"""Instala o estilo "desenho 2D no mundo 3D" num pack world3d (idempotente: pode rodar de novo sem estragar).

Uso (da raiz do pack):  python3 .claude/skills/animacao-desenho-2d/scripts/instalar.py [raiz_do_pack]

O que faz:
  1. copia assets/bonecos2d.js, assets/paisagens3d.js e assets/detalhados.js da skill para <pack>/assets/scenery/
     (se faltarem ou estiverem diferentes);
  1b. copia os arquivos de assets/pack/ (motor e helpers com tudo LISO/arredondado: sem facetas) por cima dos do pack,
     guardando os originais em _arquivo/antes-skill/;
  2. acrescenta os imports deles em <pack>/assets/scenery/index.js;
  3. ensina o validador (tools/validar.mjs) a contar boneco2d como personagem e as linhas do tempo dele como ação/fala.
Só mexe no motor (engine/) para trocar pelas versões lisas de assets/pack/ (com cópia dos originais).
"""
import shutil
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
raiz = Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
if not (raiz / 'engine' / 'player.js').exists():
    sys.exit(f'Não achei o pack world3d em {raiz} (falta engine/player.js).')

# 1. assets (bonecos 2D e paisagens 3D)
for nome in ('bonecos2d.js', 'paisagens3d.js', 'detalhados.js', 'eragelo.js'):
    src = SKILL / 'assets' / nome
    dst = raiz / 'assets' / 'scenery' / nome
    if not dst.exists() or dst.read_bytes() != src.read_bytes():
        shutil.copyfile(src, dst)
        print(f'asset {nome} copiado')
    else:
        print(f'asset {nome} já estava igual')

# 1b. versões lisas (sem facetas) do motor e dos helpers
PACK = SKILL / 'assets' / 'pack'
for src in sorted(p for p in PACK.rglob('*') if p.is_file()) if PACK.exists() else []:
    rel = src.relative_to(PACK)
    dst = raiz / rel
    if dst.exists() and dst.read_bytes() == src.read_bytes():
        continue
    if dst.exists():
        bak = raiz / '_arquivo' / 'antes-skill' / rel
        bak.parent.mkdir(parents=True, exist_ok=True)
        if not bak.exists():
            shutil.copyfile(dst, bak)
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dst)
    print(f'{rel} atualizado')

# 2. imports
idx = raiz / 'assets' / 'scenery' / 'index.js'
s = idx.read_text(encoding='utf8')
mudou = False
if "import './bonecos2d.js';" not in s:
    s = s.replace("import './generico.js';", "import './generico.js';\nimport './bonecos2d.js';")
    mudou = True
if "import './paisagens3d.js';" not in s:
    s = s.replace("import './bonecos2d.js';", "import './bonecos2d.js';\nimport './paisagens3d.js';")
    mudou = True
if "import './detalhados.js';" not in s:
    s = s.replace("import './paisagens3d.js';", "import './paisagens3d.js';\nimport './detalhados.js';")
    mudou = True
if "import './eragelo.js';" not in s:
    s = s.replace("import './detalhados.js';", "import './detalhados.js';\nimport './eragelo.js';")
    mudou = True
if mudou:
    idx.write_text(s, encoding='utf8')
    print('imports adicionados em assets/scenery/index.js')

# 3. validador
val = raiz / 'tools' / 'validar.mjs'
v = val.read_text(encoding='utf8')
if 'b2d' not in v:
    trocas = [
        ("""    const chars = c.personagens || [];
    if (objs.some((o) => (o.movimentos || []).length) || chars.some((p) => (p.movimentos || []).length)) kinds.add('movimento');""",
         """    const chars = c.personagens || [];
    // bonecos 2D (asset boneco2d) contam como personagens; anda/corre/gestos/emotes/expressoes contam como ação e fala como fala
    const b2d = objs.filter((o) => o.asset === 'boneco2d');
    const temLista = (o, k) => Array.isArray(o.params?.[k]) && o.params[k].length > 0;
    if (objs.some((o) => (o.movimentos || []).length) || chars.some((p) => (p.movimentos || []).length)) kinds.add('movimento');"""),
        ("""    const fala = chars.some((p) => (p.acoes || []).some((a) => a.clip === 'talk'));""",
         """    if (b2d.some((o) => ['anda', 'corre', 'gestos', 'emotes', 'expressoes'].some((k) => temLista(o, k)))) kinds.add('ação');
    const fala = chars.some((p) => (p.acoes || []).some((a) => a.clip === 'talk')) || b2d.some((o) => temLista(o, 'fala'));"""),
        ("kinds: [...kinds], chars: chars.length,", "kinds: [...kinds], chars: chars.length + b2d.length,"),
    ]
    ok = all(a in v for a, _ in trocas)
    if ok:
        for a, b in trocas:
            v = v.replace(a, b)
        val.write_text(v, encoding='utf8')
        print('validador ajustado para bonecos 2D')
    else:
        print('AVISO: o validador desta versão do pack é diferente; não ajustei. Bonecos 2D podem gerar avisos falsos de "sem personagens".')
else:
    print('validador já conhecia bonecos 2D')
print('pronto')
