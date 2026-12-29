#!/usr/bin/env python3
"""배치도·동호배치표 → 동별 호 라인·승강기홀 자료(site.json)와 세대 자료(units.json)"""
import json, math, os, sys
import numpy as np
from scipy import ndimage as nd
from units import rects
HERE = os.path.dirname(os.path.abspath(__file__)); K = .43   # 배치도 1화소 = 0.43m (84A·84B 외곽 치수로 맞춤)
RAW = json.load(open(f'{HERE}/units_raw.json')); RAW.update(json.load(open(f'{HERE}/units2.json')))   # units2: plans/ 에서 옮긴 97A~218
OPS = {'I': lambda w, h: [1, 0, 0, 1, 0, 0], 'FX': lambda w, h: [-1, 0, 0, 1, w, 0], 'FY': lambda w, h: [1, 0, 0, -1, 0, h], 'R': lambda w, h: [-1, 0, 0, -1, w, h], 'C': lambda w, h: [0, 1, -1, 0, h, 0], 'A': lambda w, h: [0, -1, 1, 0, 0, w], 'T': lambda w, h: [0, 1, 1, 0, 0, 0], 'N': lambda w, h: [0, -1, -1, 0, h, w]}
ap = lambda m, x, z: (m[0] * x + m[2] * z + m[4], m[1] * x + m[3] * z + m[5])
def rc(m, r): a, b = ap(m, r[0], r[1]), ap(m, r[0] + r[2], r[1] + r[3]); return [min(a[0], b[0]), min(a[1], b[1]), abs(a[0] - b[0]), abs(a[1] - b[1])]
DIR = {'N': (0, -1), 'S': (0, 1), 'E': (1, 0), 'W': (-1, 0)}
def dr(m, d): x, z = DIR[d]; v = (m[0] * x + m[2] * z, m[1] * x + m[3] * z); return next(k for k, q in DIR.items() if abs(q[0] - v[0]) + abs(q[1] - v[1]) < .1)
px = lambda P, dx=0, dy=0: [((x + dx) * K, (y + dy) * K) for x, y in P]
W59 = 23.42; H59 = 13.3; D59 = 3.2     # 59B(왼쪽)와 59A(오른쪽)가 맞물린 한 벌
def core(rects_): return rects_
# 59B·59A 한 벌의 승강기홀: 벌 좌표(m)
C59 = dict(hall=[[8.95, -.6, 4.2, 6.35], [13.1, -2.9, 2.05, 3.4], [6.85, .6, 2.15, 2.05], [12.17, 5.6, 1.15, .2]], ev=[[13.25, .62, 1.95, 1.98, 'W'], [13.25, 2.7, 1.95, 1.95, 'W']], st=[[8.95, -2.9, 4.1, 2.15, 'E']])
def mod(op, X, Z):
    """한 벌을 뒤집거나 돌려 놓는다 → (59B 자리, 59A 자리, 홀)"""
    m = OPS[op](W59, H59); m = m[:4] + [m[4] + X, m[5] + Z]; b, a = RAW['59B'], RAW['59A']
    pb = rc(m, [0, 0, b['w'] / 100, b['h'] / 100]); pa = rc(m, [9.91, D59, a['w'] / 100, a['h'] / 100])
    return (op, pb[0], pb[1]), (op, pa[0], pa[1]), dict(hall=[rc(m, r) for r in C59['hall']], ev=[rc(m, r[:4]) + [dr(m, r[4])] for r in C59['ev']], st=[rc(m, r[:4]) + [dr(m, r[4])] for r in C59['st']])
B = {}
def bl(b, th, c, lines, cores): B[b] = dict(th=th, c=c, lines=lines, cores=cores)
sh = lambda C, dx, dz: dict(hall=[[r[0] + dx, r[1] + dz, r[2], r[3]] for r in C['hall']], ev=[[r[0] + dx, r[1] + dz, *r[2:]] for r in C['ev']], st=[[r[0] + dx, r[1] + dz, *r[2:]] for r in C['st']])
# 평면 자료가 없는 타입: 배치도에서 잰 외곽선(화소) → 빈 집. [외곽선, 현관(변 방향, 좌표m 범위), 남향 여부]
SHELL = {}
def shell(name, P, door, view, area): SHELL[name] = dict(P=P, door=door, view=view, area=area)

# ── 104·105·106 ──
p = mod('R', 30.98, 18.9); q = mod('A', 40.9, 35.2)
C104 = dict(hall=[[7.0, 19.3, 14.1, 1.95], [19.6, 21.2, 1.5, .62], [13.4, 16.9, 1.75, 2.5]], ev=[[8.8, 17.05, 2.05, 2.05, 'S'], [10.95, 17.05, 2.05, 2.05, 'S']], st=[[15.2, 16.95, 4.4, 2.15, 'W']])
shell('49', [(3.5, 21.4), (10.75, 21.4), (10.75, 32.2), (3.5, 32.2)], ('N', 8.1, 9.2), 'S', 49)
bl(104, 35.3, (146, 342), [('49', ('S', 0, 0), [(2, 16)]), ('49', ('S', 7.0, 0), [(2, 16)]), ('59A', ('I', 17.72, 19.41), [(2, 16)]), ('59A', p[1], [(2, 35)]), ('59B', p[0], [(2, 35)]), ('59A', q[1], [(2, 35)]), ('59B', q[0], [(2, 35)])], [C104, p[2], q[2]])
p = mod('I', 5.8, 16.8); q = mod('A', 31.1, 40.44)
C105 = dict(hall=[[33.65, 23.75, 2.35, 5.3], [29.35, 26.3, 4.4, 1.9]], ev=[[29.4, 28.35, 2.0, 2.05, 'N'], [31.55, 28.35, 2.0, 2.05, 'N']], st=[[29.4, 23.85, 4.15, 2.25, 'E']])
bl(105, 35.2, (154, 552), [('59B', p[0], [(2, 22)]), ('59A', p[1], [(2, 34)]), ('84B', ('T', 29.0, 14.6), [(2, 35)]), ('84A', ('T', 33.88, 25.58), [(2, 35)]), ('59A', q[1], [(2, 34)]), ('59B', q[0], [(2, 27)])], [p[2], C105, q[2]])
C106a = dict(hall=[[14.4, 22.8, 2.65, 6.75], [11.55, 27.2, 2.9, 2.35]], ev=[[17.15, 22.85, 2.0, 2.0, 'W'], [17.15, 24.95, 2.0, 2.0, 'W']], st=[[11.7, 22.7, 2.5, 4.3, 'S']])
C106b = dict(hall=[[39.7, 28.05, 8.6, 1.6], [45.95, 29.6, 2.35, 7.9]], ev=[[43.65, 29.85, 2.0, 2.05, 'E'], [43.65, 32.05, 2.0, 2.05, 'E']], st=[[48.45, 30.25, 4.5, 2.35, 'W']])
bl(106, 35.2, (285, 548), [('84B', ('I', 2.6, 22.6), [(2, 35)]), ('84A', ('I', 13.38, 27.48), [(2, 35)]), ('84A', ('FX', 28.14, 27.48), [(2, 35)]), ('84B', ('T', 41.3, 18.9), [(2, 35)]), ('84A', ('T', 46.18, 34.1), [(2, 35)])], [C106a, C106b])
# ── 103·107 ──
P97B = ('I', 4.88, 20.0); P97A = ('I', 15.98, 25.21)
CW = dict(hall=[[13.4, 24.4, 8.9, 3.85]], ev=[[16.65, 22.05, 2.0, 2.05, 'S'], [18.8, 22.05, 2.0, 2.05, 'S']], st=[[14.05, 19.8, 2.35, 4.35, 'S']])
CE = dict(hall=[[42.5, 29.1, 5.0, 3.3], [44.6, 31.3, 2.95, 8.05], [44.6, 39.3, 1.05, 3.8], [42.1, 41.75, 2.6, 1.35]], ev=[[42.3, 32.6, 2.05, 2.05, 'E'], [42.3, 34.8, 2.05, 2.05, 'E']], st=[[42.1, 37.1, 2.3, 4.45, 'S']])   # 172 평면에 그려진 승강로 자리에 맞춘다
E3 = [('84C', ('R', 31.88, 19.83)), ('84B', ('R', 45.6, 20.9)), ('84A', ('T', 45.82, 35.7))]
bl(103, 35.3, (284, 335), [('97B', P97B, [(2, 26), (29, 32)]), ('97A', P97A, [(2, 32)]), (*E3[0], [(2, 34)]), (*E3[1], [(2, 34)]), (*E3[2], [(2, 34)])], [CW, CE])
d7 = (-1.6, -1.95)
bl(107, 35.2, (432, 548), [('97B', ('I', P97B[1] + d7[0], P97B[2] + d7[1]), [(2, 26), (29, 35)]), ('97A', ('I', P97A[1] + d7[0], P97A[2] + d7[1]), [(2, 35)])] + [(t, (o, x + d7[0], z + d7[1]), [(2, 34)] if t != '84A' else [(2, 35)]) for t, (o, x, z) in E3], [sh(CW, *d7), sh(CE, *d7)])
# ── 101·102 ──
P97C = ('I', 2.15, 26.38); P97D = ('R', 17.42, 9.97); P111A = ('A', 19.78, 39.83); P136A = ('I', 32.21, 11.88); P136B = ('R', 16.21, 8.81); P151 = ('I', 32.03, 24.54)
CX = dict(hall=[[19.6, 24.95, 12.8, 3.7], [32.4, 24.95, 7.5, 2.15], [38.3, 27.0, 1.6, 1.7], [19.6, 28.6, 7.7, 4.0], [24.3, 32.5, 3.0, 7.1], [35.8, 22.7, 1.65, 2.4]], ev=[[26.3, 22.6, 2.05, 2.1, 'S'], [28.45, 22.6, 2.05, 2.1, 'S'], [30.6, 22.6, 2.05, 2.1, 'S']], st=[[27.6, 28.85, 2.4, 4.5, 'N']])
bl(102, 36.3, (432, 335), [('97C', P97C, [(2, 35)]), ('97D', P97D, [(2, 35)]), ('136A', P136A, [(2, 26), (29, 33)]), ('151', P151, [(2, 33)]), ('111A', P111A, [(2, 33)])], [CX])
bl(101, 36.3, (586, 317), [('97C', P97C, [(2, 15)]), ('136B', P136B, [(2, 15)]), ('136A', P136A, [(2, 15)]), ('151', P151, [(2, 15)]), ('111A', P111A, [(2, 15)])], [CX])
# ── 108 ──
P111B = ('R', 16.05, 12.72); P111C = ('A', 33.09, 15.71); P111C2 = ('T', 33.09, 30.67); P111B2 = ('FX', 16.05, 33.55)
C108 = dict(hall=[[20.6, 29.6, 4.3, 3.75], [24.8, 27.45, 5.4, 8.1], [24.8, 30.05, 13.0, 2.6], [35.25, 25.95, 2.55, 9.4]], ev=[[30.4, 27.75, 2.05, 2.1, 'S'], [30.4, 32.85, 2.05, 2.1, 'N']], st=[[32.65, 25.95, 2.4, 3.9, 'S']])
bl(108, 36, (567, 532), [('111B', P111B, [(2, 26), (29, 33)]), ('111C', P111C, [(3, 33)]), ('111C', P111C2, [(3, 33)]), ('111B', P111B2, [(2, 35)])], [C108])
# ── 109 ──
C109 = dict(hall=[[24.7, 28.4, 9.0, 4.55], [30.75, 32.9, 2.8, 2.6]], ev=[[26.4, 33.1, 2.0, 2.1, 'N'], [28.55, 33.1, 2.0, 2.1, 'N']], st=[[33.85, 30.55, 4.5, 2.7, 'W']])
bl(109, 36.3, (671, 527), [('84B', ('FY', 15.5, 20.1), [(2, 15)]), ('84B', ('T', 26.4, 19.2), [(2, 15)]), ('84B', ('A', 26.4, 33.5), [(2, 15)])], [C109])
# 펜트하우스와 공용층: 두 라인을 합친 외곽
def uni(names):
    from shapely.geometry import Polygon  # noqa
PH = {'218': dict(b=102, lines=(3, 4), f=(35, 35), pl={35: ('218', 'A', 34.0, 13.72)}), '172': dict(b=107, lines=(3, 4), f=(35, 35), pl={35: ('172', 'I', 30.62, 18.93)}),
      '200': dict(b=108, lines=(1,), f=(34, 35), pl={34: ('200', 'R', 16.19, 12.8), 35: ('200^', 'R', 16.17, 12.7)}), '202': dict(b=108, lines=(2, 3), f=(35, 35), pl={35: ('202', 'T', 32.8, 17.46)})}
CO = [('작은도서관-2', 102, (3, 4), 34, ('136A', '151')), ('청소년도서관', 108, (2, 3), 2, ('111C', '111C-')), ('경로당-2', 108, (2, 3), 34, ('111C', '111C-'))]
from shapely.geometry import Polygon, box as sbox, LineString, Point
from shapely.ops import unary_union
import matplotlib; matplotlib.use('Agg')
def clean(P, t=.02):
    P = [tuple(round(v, 3) for v in p) for p in P]
    if P[0] == P[-1]: P = P[:-1]
    ch = True
    while ch:
        ch = False
        for i in range(len(P)):
            a, b, c = P[i - 1], P[i], P[(i + 1) % len(P)]
            if abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-3: P.pop(i); ch = True; break
    return P
def mkshell(name, P, door, view, area, blockers=()):
    """외곽선 안쪽에 벽 30cm를 두른 빈 집. 바깥 공기에 닿는 긴 변마다 창을 낸다"""
    xs, ys = [p[0] for p in P], [p[1] for p in P]; ox, oy = min(xs), min(ys); G = .1; T = 3
    W, H = max(xs) - ox, max(ys) - oy; nx, ny = round(W / G), round(H / G); po = Polygon(P)
    M = np.zeros((ny, nx), bool)
    from shapely import contains_xy
    X, Y = np.meshgrid(ox + (np.arange(nx) + .5) * G, oy + (np.arange(ny) + .5) * G); M = contains_xy(po, X, Y)
    IN = nd.binary_erosion(np.pad(M, T + 1), np.ones((2 * T + 1, 2 * T + 1)))[T + 1:-T - 1, T + 1:-T - 1]; ring = M & ~IN
    cm = lambda r: [round(r[0] * G * 100, 1), round(r[1] * G * 100, 1), round(r[2] * G * 100, 1), round(r[3] * G * 100, 1)]
    ops = []; ol = [[round(x - ox, 3), round(y - oy, 3)] for x, y in P]; area_s = sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P))); s = 1 if area_s > 0 else -1
    # 문
    d, a, b = door[:3]; c = door[3] if len(door) > 3 else min(ys); hv = 'h' if d in 'NS' else 'v'; lo = (d in 'NW'); base = (c - (oy if hv == 'h' else ox)) * 100; A = (a - (ox if hv == 'h' else oy)) * 100
    c0, c1 = (base, base + 30) if lo else (base - 30, base); ops.append(['E', hv, round(A, 1), round(A + (b - a) * 100, 1), round(c0, 1), round(c1, 1), '0', '-', '-' if lo else '+'])
    for i in range(len(P)):
        p, q = P[i], P[(i + 1) % len(P)]; L = math.hypot(q[0] - p[0], q[1] - p[1]); 
        if L < 2: continue
        n = ((q[1] - p[1]) / L * s, -(q[0] - p[0]) / L * s); m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        o = 'N' if n[1] < -.5 else 'S' if n[1] > .5 else 'E' if n[0] > .5 else 'W'
        seg = LineString([(p[0] + n[0] * .5, p[1] + n[1] * .5), (q[0] + n[0] * .5, q[1] + n[1] * .5)]); fr = seg.difference(unary_union(blockers)) if blockers else seg
        for g in getattr(fr, 'geoms', [fr]):
            if g.length < 1.9: continue
            (x0, y0), (x1, y1) = g.coords[0], g.coords[-1]; h = abs(y0 - y1) < .01; u0, u1 = sorted((x0, x1) if h else (y0, y1)); O = ox if h else oy; k = max(1, round((u1 - u0) / 4.6)); w = (u1 - u0) / k
            for j in range(k):
                big = o == view; gap = min(.55, w * .16); a0, a1 = u0 + j * w + gap, u0 + (j + 1) * w - gap
                if not big: mid = (a0 + a1) / 2; hw = min(1.0, (a1 - a0) / 2); a0, a1 = mid - hw, mid + hw
                e = (p[1] - oy if h else p[0] - ox) * 100; lo2 = o in 'NW'; ops.append(['F' if big else 'W', 'h' if h else 'v', round((a0 - O) * 100, 1), round((a1 - O) * 100, 1), round(e if lo2 else e - 30, 1), round(e + 30 if lo2 else e, 1), '-' if lo2 else '+', '-', '-'])
    for o2 in ops: # 벽에서 개구부를 뺀다
        r = [o2[2], o2[4], o2[3] - o2[2], o2[5] - o2[4]] if o2[1] == 'h' else [o2[4], o2[2], o2[5] - o2[4], o2[3] - o2[2]]; r = [round(v / 10) for v in r]; ring[max(0, r[1]):r[1] + r[3], max(0, r[0]):r[0] + r[2]] = False
    rs = [cm(r) for r in rects(IN, 4)]; big = max(rs, key=lambda r: r[2] * r[3])
    return dict(w=round(W * 100, 1), h=round(H * 100, 1), walls=[cm(r) for r in rects(ring, 2)], shafts=[], ops=ops, rooms=[dict(n='평면 자료 대기', m='conc2', r=rs, a=round(float(IN.sum()) * G * G, 1))], f=[], x=[], z=[], k=[], rail=[], st=[], t=[], o=[0, 0], ol=ol, sh=area), (ox, oy)

UN = {}
for k, u in RAW.items(): UN[k] = u
# 먼저 자리를 정한 뒤, 빈 집은 이웃(코어·옆 세대)에 가린 변을 빼고 창을 낸다
def polyOf(t, op, X, Z):
    if op == 'S': return Polygon([(x + X, z + Z) for x, z in SHELL[t]['P']])
    u = RAW[t]; m = OPS[op](u['w'] / 100, u['h'] / 100); m = m[:4] + [m[4] + X, m[5] + Z]; return Polygon([ap(m, x, z) for x, z in u['ol']])
def corePoly(c): return unary_union([sbox(r[0], r[1], r[0] + r[2], r[1] + r[3]) for r in c['hall'] + [e[:4] for e in c['ev']] + [s[:4] for s in c['st']]]).buffer(.2, join_style=2).buffer(.5, join_style=2).buffer(-.5, join_style=2)
org = {}
OUT = {}
for b, d in B.items():
    P = [polyOf(t, *pl) for t, pl, _ in d['lines']]; C = [corePoly(c) for c in d['cores']]; d['P'], d['C'] = P, C
    for i, (t, pl, _) in enumerate(d['lines']):
        if pl[0] != 'S': continue
        s = SHELL[t]; nm = s.get('same', t)
        if nm in UN: continue
        bk = [q.buffer(-.02) for j, q in enumerate(P) if j != i] + [q.buffer(.05) for q in C]
        # 이웃이 이 동에만 있을 수 있으므로 자기 좌표로 옮긴다
        from shapely.affinity import translate
        UN[nm], org[t] = mkshell(nm, s['P'], s['door'], s['view'], s['area'], [translate(q, -pl[1], -pl[2]) for q in bk])
        d.setdefault('dx', 0)
for t, s in SHELL.items():
    xs, ys = [p[0] for p in s['P']], [p[1] for p in s['P']]; org[t] = (min(xs), min(ys))
# 펜트하우스·공용층: 두 라인을 합친 빈 집
def shifted(b, t): i = next(i for i, l in enumerate(B[b]['lines']) if l[0] == t); return B[b]['P'][i]
site = {}
for b, d in B.items():
    L = []
    for i, (t, pl, fl) in enumerate(d['lines']):
        nm = SHELL[t].get('same', t) if t in SHELL else t; op, X, Z = pl
        if op == 'S':
            ox, oz = org[t]; X += ox; Z += oz; op = 'FY' if 'same' in SHELL[t] else 'I'
        L.append([i + 1, nm, op, round(X * 100, 1), round(Z * 100, 1), fl])
    site[b] = dict(th=d['th'], c=[round((d['c'][0] - 410) * K, 2), round((d['c'][1] - 452) * K, 2)], R=round((78 if b in (103, 104, 105, 106, 107) else 72) * K, 2), L=L)

def core_cells(b, lines=None):
    """홀·승강로·계단 둘레의 벽과 빈틈을 채운다 (cm)"""
    d = B[b] if lines is None else dict(B[b], lines=lines, P=[polyOf(t, *pl) for t, pl, _ in lines]); G = .05; allp = unary_union(d['P'] + d['C']); x0, z0, x1, z1 = allp.bounds; x0 -= .5; z0 -= .5; nx, nz = math.ceil((x1 - x0 + .5) / G), math.ceil((z1 - z0 + .5) / G)
    from shapely import contains_xy
    X, Y = np.meshgrid(x0 + (np.arange(nx) + .5) * G, z0 + (np.arange(nz) + .5) * G)
    un = contains_xy(unary_union(d['P']).buffer(.001), X, Y); hall = np.zeros_like(un); lift = hall.copy(); st = hall.copy()
    f = lambda M, r, e=0: M.__setitem__((slice(round((r[1] - e - z0) / G), round((r[1] + r[3] + e - z0) / G)), slice(round((r[0] - e - x0) / G), round((r[0] + r[2] + e - x0) / G))), True)
    for c in d['cores']:
        for r in c['hall']: f(hall, r)
        for r in c['ev']: f(lift, r)
        for r in c['st']: f(st, r)
    hall &= ~un; hall &= ~lift; hall &= ~st
    ops = []; doors = []
    # 세대 현관 앞을 홀까지 튼다
    for t, (op, X0, Z0), _ in d['lines']:
        nm = SHELL[t].get('same', t) if t in SHELL else t; u = UN[nm]
        if op == 'S': ox, oz = org[t]; X0 += ox; Z0 += oz; op = 'FY' if 'same' in SHELL[t] else 'I'
        m = OPS[op](u['w'] / 100, u['h'] / 100); m = m[:4] + [m[4] + X0, m[5] + Z0]
        o = next((o for o in u['ops'] if o[0] == 'E'), None)
        if o is None: continue
        r = [o[2], o[4], o[3] - o[2], o[5] - o[4]] if o[1] == 'h' else [o[4], o[2], o[5] - o[4], o[3] - o[2]]; r = rc(m, [v / 100 for v in r]); ok = False
        for dx, dz in ((0, -1), (0, 1), (1, 0), (-1, 0)):
            for s in range(1, 26):
                q = [r[0] + dx * (r[2] / 2) + dx * s * G, r[1] + dz * (r[3] / 2) + dz * s * G, r[2], r[3]]; cx, cz = r[0] + r[2] / 2 + dx * (r[2] / 2 + s * G), r[1] + r[3] / 2 + dz * (r[3] / 2 + s * G); i, j = int((cx - x0) / G), int((cz - z0) / G)
                if hall[j, i]:
                    a = [min(r[0] + r[2] / 2 - (r[2] / 2 if dz else 0), cx) if dz else min(r[0] + r[2] / 2 + dx * r[2] / 2, cx), min(r[1] + r[3] / 2 + dz * r[3] / 2, cz) if dz else r[1], r[2] if dz else abs(cx - r[0] - r[2] / 2 - dx * r[2] / 2) + G, abs(cz - r[1] - r[3] / 2 - dz * r[3] / 2) + G if dz else r[3]]
                    if dz: a[0] = r[0]
                    f(hall, a); hall &= ~un | False; ok = s * G; break
                if un[j, i] and s > 3: break
            if ok: break
        doors.append((t, ok))
    # 승강기 문: 승강로와 홀 사이 벽의 1.1m 개구부
    ev = []; sts = []
    for c in d['cores']:
        for (x, z, w, h, o) in c['ev']:
            dx, dz = DIR[o]; cx, cz = x + w / 2, z + h / 2; L = .55
            if dz: e = z + h if dz > 0 else z; c0, c1 = (e, e + .2) if dz > 0 else (e - .2, e); ops.append(['Y', 'h', cx - L, cx + L, c0, c1, '0', '-', '-'])
            else: e = x + w if dx > 0 else x; c0, c1 = (e, e + .2) if dx > 0 else (e - .2, e); ops.append(['Y', 'v', cz - L, cz + L, c0, c1, '0', '-', '-'])
            ev.append([x, z, w, h, o])
        for s in c['st']: sts.append(s)
    opm = np.zeros_like(un); 
    for o in ops: f(opm, [o[2], o[4], o[3] - o[2], o[5] - o[4]] if o[1] == 'h' else [o[4], o[2], o[5] - o[4], o[3] - o[2]])
    # 계단 입구는 열어 둔다: 입구 앞 벽 두께만큼 홀을 넓힌다
    for s in sts:
        x, z, w, h, o = s; dx, dz = DIR[o]; r = [x + .05, z + h, w - .1, .35] if dz > 0 else [x + .05, z - .35, w - .1, .35] if dz < 0 else [x + w, z + .05, .35, h - .1] if dx > 0 else [x - .35, z + .05, .35, h - .1]; f(hall, r)
    hall &= ~un; hall &= ~lift; hall &= ~st; hall &= ~opm
    free = hall | lift | st | opm; dil = nd.binary_dilation(free, np.ones((9, 9))) & ~un   # 20cm 벽
    whole = nd.binary_closing(np.pad(un | dil, 40), np.ones((25, 25)))[40:-40, 40:-40]; whole = nd.binary_fill_holes(whole) if b != 0 else whole
    fill = whole & ~un & ~free; wall = nd.binary_dilation(hall | opm | lift, np.ones((9, 9))) & fill; ps = fill & ~wall; ps = nd.binary_opening(ps, np.ones((3, 3))); wall = fill & ~ps
    # 1층: 세대가 없으므로 홀 둘레를 벽으로 막는다
    w1 = nd.binary_dilation(hall | opm | lift | st, np.ones((9, 9))) & ~free
    cm = lambda r: [round((r[0] * G + x0) * 100, 1), round((r[1] * G + z0) * 100, 1), round(r[2] * G * 100, 1), round(r[3] * G * 100, 1)]
    cw = lambda q: [round(v * 100, 1) if isinstance(v, (int, float)) else v for v in q]
    ct = [];
    import cv2
    hm = (whole & ~un) | free
    lab, n = nd.label(hm)
    outs = []
    for i in range(1, n + 1):
        M = lab == i
        if M.sum() * G * G < 1.2: continue
        cs, _ = cv2.findContours(np.kron(M.astype(np.uint8), np.ones((2, 2), np.uint8)), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE); P = np.ceil(max(cs, key=cv2.contourArea)[:, 0] / 2) * G + [x0, z0]; P = Polygon(P).simplify(.12).buffer(0); P = max(getattr(P, 'geoms', [P]), key=lambda q: q.area); outs.append([[round(a, 2), round(c, 2)] for a, c in clean(list(P.exterior.coords))])
    return dict(hall=[cm(r) for r in rects(hall, 12)], walls=[cm(r) for r in rects(wall, 6)], w1=[cm(r) for r in rects(w1, 6)], ps=[cm(r) for r in rects(ps, 20)], ops=[cw(o) for o in ops], ev=[cw(e) for e in ev], st=[cw(s) for s in sts], ol=outs), doors
if __name__ == '__main__':
    tot = {}
    for b in sorted(site):
        c, dd = core_cells(b); site[b]['core'] = c; print(b, 'th', site[b]['th'], '홀', round(sum(r[2] * r[3] for r in c['hall']) / 1e4, 1), '벽', len(c['walls']), len(c['w1']), 'ps', len(c['ps']), '코어 외곽', [len(p) for p in c['ol']], '문', dd)
        for t, v in PH.items():
            if v['b'] == b:
                for f in v['pl']:
                    L = [l for i, l in enumerate(B[b]['lines']) if not any(q['b'] == b and i + 1 in q['lines'] and f in q['pl'] for q in PH.values())] + [(q['pl'][f][0], q['pl'][f][1:], None) for q in PH.values() if q['b'] == b and f in q['pl']]
                    c2, d2 = core_cells(b, L); site[b].setdefault('corex', {})[str(f)] = c2; print('  ', f, '층 문', d2)
        for _, t, *_r, fl in site[b]['L']: tot[t] = tot.get(t, 0) + sum(hi - lo + 1 for lo, hi in fl)
    print(tot, sum(tot.values()) + 4)
    json.dump(dict(B=site, PH={k: dict(b=v['b'], l=list(v['lines']), f=list(v['f']), pl={str(f): [q[0], q[1], round(q[2] * 100, 1), round(q[3] * 100, 1)] for f, q in v['pl'].items()}) for k, v in PH.items()}, CO=[[n, b, list(l), f] for n, b, l, f, _ in CO]), open(f'{HERE}/site_raw.json', 'w'), ensure_ascii=False)
    json.dump(UN, open(f'{HERE}/units_all.json', 'w'), ensure_ascii=False); print({k: (u['w'], u['h'], len(u['walls'])) for k, u in UN.items()})
