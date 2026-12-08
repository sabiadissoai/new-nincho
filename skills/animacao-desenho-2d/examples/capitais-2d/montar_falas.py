# Monta audio/falas.json: ordem das falas, pausas e velocidade (narrador um pouco mais rápido).
import json, os
clips = json.load(open('audio/clips.json'))
ORDEM = [('tome', 0.25), ('n1', 0.28), ('n2', 0.22), ('n3', 0.22), ('djoao', 0.2), ('n4', 0.3), ('bonifacio', 0.12),
         ('n5', 0.4), ('cruls', 0.2), ('n6', 0.3), ('eleitor', 0.2), ('jk', 0.12), ('n7', 0.3), ('candango', 0.2), ('n8', 0.3)]
VEL = {k: 1.14 for k in clips if k.startswith('n')}
VEL['tome'] = 1.2  # cabe no espaço reservado (0,25–2,35 s)
SLOT_TOME = 2.1  # se a fala do Tomé ainda não existir, reserva o tempo dela
def palavras(k):
    out = []
    for w in clips[k]['words']:
        if w['type'] == 'word': out.append([w['text'], w['start'], w['end']])
    return out
def fala_util(pal):
    ws, dentro = [], False
    for p in pal:
        if p[0].startswith('['): dentro = True
        if not dentro: ws.append(p)
        if p[0].endswith(']'): dentro = False
    return ws
t, falas = 0.0, []
for k, gap in ORDEM:
    t += gap
    if k not in clips:
        t += SLOT_TOME
        continue
    pal = palavras(k); u = fala_util(pal); v = VEL.get(k, 1.0)
    dur = (u[-1][2] - max(0, u[0][1] - 0.04)) / v
    quem = 'narrador' if k.startswith('n') else k
    falas.append({'id': k, 'arquivo': f'{k}.mp3', 'inicio': round(t, 3), 'quem': quem, 'efeito': 'nenhum', 'volume': 1.0, 'velocidade': v, 'palavras': pal})
    print(f'{k:10s} {t:6.2f} → {t + dur:6.2f}')
    t += dur
DUR = round(t + 0.6, 2)
json.dump({'duracao': DUR, 'falas': falas}, open('audio/falas.json', 'w'), ensure_ascii=False, indent=1)
print('duração', DUR)
