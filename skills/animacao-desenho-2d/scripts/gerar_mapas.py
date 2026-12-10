# Gera mapas.json (params do mapa2d) a partir dos contornos Natural Earth (domínio público).
# Uso: python3 -I gerar_mapas.py <pasta com os .geojson> <pasta do projeto>
import json, sys, math

S, P = sys.argv[1], sys.argv[2]
C = json.load(open(S + '/ne_50m_admin_0_countries.geojson'))['features']
E = json.load(open(S + '/ne_50m_admin_1_states_provinces.geojson'))['features']


def dp(pts, tol):
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy)
    dmax, idx = -1, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        d = abs(dy * x - dx * y + b[0] * a[1] - b[1] * a[0]) / L if L > 1e-12 else math.hypot(x - a[0], y - a[1])
        if d > dmax:
            dmax, idx = d, i
    if dmax > tol:
        return dp(pts[:idx + 1], tol)[:-1] + dp(pts[idx:], tol)
    return [a, b]


def simplifica(r, tol):
    m = len(r) // 2  # anel fechado: simplifica as duas metades
    return dp(r[:m + 1], tol)[:-1] + dp(r[m:], tol)


def area(r):
    return abs(sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))) / 2


def aneis(geom):
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    return [p[0] for p in polys]


def proj(lon0, lon1, lat0, lat1, largura):
    s = largura / (lon1 - lon0)
    cx, cy = (lon0 + lon1) / 2, (lat0 + lat1) / 2
    return s, (lat1 - lat0) * s, (lambda lo, la: [round((lo - cx) * s, 3), round(-(la - cy) * s, 3)])


def conv(geom, f, tol, minA, box):
    out = []
    for r in aneis(geom):
        xs = [q[0] for q in r]; ys = [q[1] for q in r]
        if max(xs) < box[0] or min(xs) > box[1] or max(ys) < box[2] or min(ys) > box[3]:
            continue
        if area(r) < minA:
            continue
        rr = simplifica(r, tol)
        if len(rr) >= 4:
            out.append([f(*q) for q in rr])
    return out


# ---- mapa 1: Atlântico (Brasil, Portugal, África) ----
box = (-80, 8, -38, 48); s, D, f = proj(*box, 12.0)
reg = []
for ft in C:
    n = ft['properties']['ADMIN']
    pts = conv(ft['geometry'], f, 0.12, 0.6, box)
    if not pts:
        continue
    if n == 'Brazil':
        r = {'nome': 'BRASIL', 'pontos': pts, 'cor': '#4caf50', 'opacidade': 0.55, 'linha': 6, 'tracejado': False, 'tamRotulo': 0.7}
    elif n == 'Portugal':
        r = {'nome': 'PORTUGAL', 'pontos': pts, 'cor': '#e63946', 'opacidade': 0.6, 'linha': 5, 'tracejado': False, 'tamRotulo': 0.42, 'rotulo': f(-8.5, 44.3)}
    else:
        r = {'pontos': pts, 'cor': '#c8b48a', 'opacidade': 0.35, 'linha': 2.5, 'tracejado': False}
    reg.append(r)
reg.sort(key=lambda r: 'nome' in r)
atl = {'largura': 12.0, 'profundidade': round(D, 2), 'resolucao': 2048, 'mar': '#8ecae6', 'grade': True, 'regioes': reg,
       'textos': [{'pos': f(-28, 8), 'texto': 'OCEANO ATLÂNTICO', 'tam': 0.42, 'cor': '#1d4e89', 'italico': True},
                  {'pos': f(0, 20), 'texto': 'ÁFRICA', 'tam': 0.45, 'cor': '#6b4f2a'},
                  {'pos': f(1, 45.5), 'texto': 'EUROPA', 'tam': 0.36, 'cor': '#6b4f2a'}],
       'rosa': {'pos': f(-72, 38), 'tam': 0.75},
       'rota': [f(-9.4, 38.6), f(-16, 28), f(-24, 15), f(-30, 2), f(-36, -10), f(-39.1, -16.4)]}
geo = {'atl': {'box': box, 'escala': s}}

# ---- mapa 2: Brasil com os 27 estados coloridos por região ----
box2 = (-76, -32, -35, 7); s2, D2, f2 = proj(*box2, 12.0)
REG = {'N': ['AC', 'AM', 'RR', 'RO', 'PA', 'AP', 'TO'], 'NE': ['MA', 'PI', 'CE', 'RN', 'PB', 'PE', 'AL', 'SE', 'BA'],
       'CO': ['MT', 'MS', 'GO', 'DF'], 'SE': ['SP', 'RJ', 'MG', 'ES'], 'S': ['PR', 'SC', 'RS']}
COR = {'N': '#7fbf6a', 'NE': '#f4a259', 'CO': '#e9c46a', 'SE': '#5fa8d3', 'S': '#b388eb'}
sig2reg = {sg: k for k, v in REG.items() for sg in v}
viz = []
for ft in C:
    if ft['properties']['ADMIN'] == 'Brazil':
        continue
    pts = conv(ft['geometry'], f2, 0.06, 0.3, box2)
    if pts:
        viz.append({'pontos': pts, 'cor': '#c8b48a', 'opacidade': 0.3, 'linha': 2.5, 'tracejado': False})
sts = []
for ft in E:
    p = ft['properties']
    if p.get('adm0_a3') != 'BRA':
        continue
    sg = p.get('postal') or p.get('iso_3166_2', '').split('-')[-1]
    pts = conv(ft['geometry'], f2, 0.04, 0.002, box2)
    sts.append({'nome': '', 'sigla': sg, 'pontos': pts, 'cor': COR[sig2reg.get(sg, 'CO')], 'opacidade': 0.6,
                'linha': 3, 'tracejado': False, 'tamRotulo': 0.26})
br = [ft for ft in C if ft['properties']['ADMIN'] == 'Brazil'][0]
contorno = {'pontos': conv(br['geometry'], f2, 0.04, 0.3, box2), 'linha': 9, 'tracejado': False, 'corLinha': '#2b1d0e', 'terra': False}
bra = {'largura': 12.0, 'profundidade': round(D2, 2), 'resolucao': 2048, 'mar': '#8ecae6', 'grade': True,
       'regioes': viz + sts + [contorno],
       'textos': [{'pos': f2(-61, -4.5), 'texto': 'NORTE', 'tam': 0.55, 'cor': '#1b4d1b'},
                  {'pos': f2(-41.5, -8.2), 'texto': 'NORDESTE', 'tam': 0.4, 'cor': '#7a3c06'},
                  {'pos': f2(-54.5, -14.5), 'texto': 'CENTRO-OESTE', 'tam': 0.36, 'cor': '#6b5207'},
                  {'pos': f2(-45.5, -19.2), 'texto': 'SUDESTE', 'tam': 0.34, 'cor': '#0d3d5c'},
                  {'pos': f2(-52, -27.5), 'texto': 'SUL', 'tam': 0.38, 'cor': '#4a2a7a'},
                  {'pos': f2(-36, -22), 'texto': 'OCEANO ATLÂNTICO', 'tam': 0.3, 'cor': '#1d4e89', 'italico': True}],
       'rosa': {'pos': f2(-36, 3), 'tam': 0.7}}
geo['bra'] = {'box': box2, 'escala': s2}
json.dump({'atlantico': atl, 'brasil': bra, 'geo': geo}, open(P + '/mapas.json', 'w'), separators=(',', ':'))
print('Atlântico', round(D, 2), 'm, pontos', sum(len(q) for r in reg for q in r['pontos']))
print('Brasil', round(D2, 2), 'm, estados', len(sts), 'pontos', sum(len(q) for r in viz + sts for q in r['pontos']))
