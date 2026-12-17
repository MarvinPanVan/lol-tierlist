"""One run from raw files to tiers.json.  python3 pipeline/update.py

Inputs (pipeline/):
  data/opgg_{global,euw,kr,na}_{e,d,m}_{role}.csv   OP.GG Emerald+ / Diamond+ / Master+ per region (champion,win,pick,ban)
  data/prev/opgg_global_e_{role}_<prev>.csv   OP.GG Global Emerald+ of the previous patch
  data/samples.json                           OP.GG 'Total analyzed samples' per dataset (= 10 x matches)
  data/lolalytics_global_e_{role}.csv         Lolalytics Emerald+ (letters only)
  data2/ugg_{d,m}.txt  data2/blitz_d.txt  data2/dpm_d.txt  data2/log_d.csv  data2/moba_highelo.json
  patch.json                                  patch numbers, next patch preview, champions changed this patch
Output: tiers.json (roles + _meta) with a score, ± and tier for every rank x region view, printed summary incl. backtest.
Check: python3 pipeline/scripts/verify_views.py
"""
import os, re, json, glob, math
import numpy as np, pandas as pd
from scipy.stats import spearmanr
os.chdir(os.path.dirname(os.path.abspath(__file__)))

ROLES = ['top', 'jungle', 'mid', 'adc', 'support']
ROLEMAP = {'top': 'top', 'jungle': 'jungle', 'mid': 'mid', 'middle': 'mid', 'adc': 'adc', 'bottom': 'adc', 'support': 'support',
           'utility': 'support', 'T': 'top', 'J': 'jungle', 'M': 'mid', 'B': 'adc', 'S': 'support'}
P = json.load(open('patch.json', encoding='utf-8'))
SAMPLES = json.load(open('data/samples.json'))
SPEC = 0.4          # one-trick correction: points per ln-unit of pick rate below 2%
TAU_FLOOR = 0.35    # never assume the true spread between champions is below 0.35 points
# A region's list (EUW, KR, NA) is pulled toward the all-regions value of its rank, not toward 0, and only moves away from it
# as far as its own games carry. 0.5 points = how far a region's true value typically sits from the global one (measured
# 0.4 on 26.22; best value on the 26.23 test 0.45-0.6). Tested on 20 Nov 2026 against 26.22's region numbers (other games):
# error 0.83/1.42/2.16 -> 0.20/0.18/0.30 at Emerald+/Diamond+/Master+, 90% ranges hold 92-94% instead of 84-90%.
TAU_REGION = 0.5
# 'All regions' = the Global block alone: every server at its real share of games (Marvin, 15 Nov 2026). The old mix
# (Global .5 + EUW .2 + KR .2 + NA .1) counted EUW, KR and NA twice, because Global already holds them (~52% of its games).
VIEW_W = {'glob': 1, 'euw': 0, 'kr': 0, 'na': 0}
# Global block per rank: OP.GG Emerald+; Diamond+ from OP.GG, U.GG, Blitz, dpm.lol and League of Graphs (half weight); Master+ from OP.GG and U.GG
GBLK = {'e': [('g', 1)], 'd': [('d_op', 1), ('U.GG|D', 1), ('Blitz|D', 1), ('dpm.lol|D', 1), ('League of Graphs|D', .5)], 'm': [('m_op', 1), ('U.GG|M', 1)]}
REGK = {'e': {'euw': 'euw', 'kr': 'kr', 'na': 'na'}, 'd': {'euw': 'euwd', 'kr': 'krd', 'na': 'nad'}, 'm': {'euw': 'euwm', 'kr': 'krm', 'na': 'nam'}}
PICKK = {'e': 'g', 'd': 'd_op', 'm': 'm_op'}   # pick rate used for the one-trick correction and the Z/P rules

def slug(s): return re.sub(r'[^a-z0-9]', '', s.lower())
SPECIAL = {'monkeyking': 'Wukong', 'nunu': 'Nunu & Willump', 'nunuwillump': 'Nunu & Willump', 'renata': 'Renata Glasc'}
NAMES = {}
for f in glob.glob('data/opgg_*.csv') + glob.glob('data/prev/*.csv'):
    for c in pd.read_csv(f).champion: NAMES[slug(c)] = c
def nm(s): k = slug(s); return SPECIAL.get(k, NAMES.get(k, s))

def opgg(ds, role, prev=None):
    f = f'data/prev/{ds}_{role}_{prev}.csv' if prev else f'data/{ds}_{role}.csv'
    if not os.path.exists(f): return None
    d = pd.read_csv(f).drop_duplicates('champion').set_index('champion')
    key = f'{ds}_{prev}' if prev else ds
    d['n'] = d.pick / 100 * SAMPLES[key] / 10
    return d

def deltas(d, weights=None):
    w = d.pick if weights is None else weights
    m = (d.win * w).sum() / w.sum()
    return d.win - m

def fit_tau2(delta, n):
    ok = n >= 300
    v = 2500 / n[ok]
    t2 = float((delta[ok] ** 2).mean() - v.mean())
    return max(TAU_FLOOR ** 2, t2)

def shrink(delta, n, tau2):
    v = 2500 / n
    k = tau2 / (tau2 + v)
    return delta * k, np.sqrt(tau2 * v / (tau2 + v))

def spec(pick): return SPEC * math.log(max(1.0, 2 / pick)) if pick and pick > 0 else SPEC * math.log(2 / 0.3)

# ---------- third-party site files ----------
rows = []
for line in open('data2/ugg_d.txt'):
    c, r, t, w, p, b, g = line.strip().split(';'); rows.append(('U.GG', 'D', ROLEMAP[r], nm(c), t, float(w), float(p), float(b), int(g)))
for line in open('data2/ugg_m.txt'):
    c, r, t, w, p, b, g = line.strip().split(';'); rows.append(('U.GG', 'M', ROLEMAP[r], nm(c), t, float(w), float(p), float(b), int(g)))
for line in open('data2/dpm_d.txt'):
    x = line.strip().split(';'); c, r = x[1].split('|')
    rows.append(('dpm.lol', 'D', ROLEMAP[r], nm(c), x[3], float(x[4].strip('%')), float(x[6].strip('%')), np.nan, int(x[7].replace('.', ''))))
for line in open('data2/blitz_d.txt'):
    t, rest = line.strip().split('=', 1)
    for it in rest.split():
        c, r, w = it.split('/'); rows.append(('Blitz', 'D', ROLEMAP[r], nm(c), t, float(w), np.nan, np.nan, np.nan))
for i, line in enumerate(open('data2/log_d.csv')):
    if i == 0: continue
    c, r, t, pop, w, b = line.strip().split(';'); rows.append(('League of Graphs', 'D', ROLEMAP[r], nm(c), t, float(w), float(pop), float(b), np.nan))
# METAsrc was read until 26.23 and dropped on 20 Nov 2026 (Marvin): its letters followed pick rate (r 0.94) and not win
# rate (r -0.18), its win rates matched OP.GG at only 0.42, and it was never scored.
SITE = pd.DataFrame(rows, columns=['site', 'rank', 'role', 'c', 'tier', 'win', 'pick', 'ban', 'games'])
MOBA = json.load(open('data2/moba_highelo.json'))
# OP.GG's three hardest matchups per champion (tier list Counter column), Emerald+ and Diamond+. Stopgap until the Riot data has enough games.
CTR = json.load(open('data/opgg_counters.json')) if os.path.exists('data/opgg_counters.json') else {'e': {}, 'd': {}}
# entries: [opponent, games, wins of this champion]; stored as [opponent, win rate, games]
CTR = {rk: {r: {nm(c): [[nm(x[0]), round(100 * x[2] / x[1], 1), x[1]] for x in cs] for c, cs in v.items()} for r, v in CTR.get(rk, {}).items()} for rk in ['e', 'd']}
# OP.GG matchups from each champion's full counters page, Global Emerald+ ("e") and Diamond+ ("d"). Per "role|champion":
# o = [games, wins] over all its matchups; h / g = up to 5 hardest / easiest opponents with 150+ games, as
# [opponent index, games, wins, clear]. Ranked by the matchup's difference from the champion's own win rate, shrunk by
# sample size (empirical Bayes per role and rank, like the tier list), so a 150-game fluke cannot top the list.
# clear = 1 when the raw difference is at least 1.64 standard errors (otherwise the site greys it out).
MU = json.load(open('data/opgg_matchups.json', encoding='utf-8')) if os.path.exists('data/opgg_matchups.json') else {}
# Lane matchups, compared with what the champion should win against an opponent that strong in general:
# expected = own win rate - (opponent's own win rate - 50). Measured on 26.22 data: a matchup's gap moves almost one for one
# with the opponent's general strength (slope -0.95 to -1.03 in every role), so the raw "hardest" list was mostly just the
# strongest champions of the role. What is left after taking that out is the matchup itself.
MUF = json.load(open('data/opgg_matchups_full.json', encoding='utf-8')) if os.path.exists('data/opgg_matchups_full.json') else {}
def _own(rk, role, c):   # the champion's own win rate in the role, from OP.GG's matchup totals
    o = MU.get(rk, {}).get('m', {}).get(f'{role}|{c}', {}).get('o')
    if o: return 100 * o[1] / o[0]
    L = MUF.get(rk, {}).get(f'{role}|{c}')
    return 100 * sum(w for _, n, w in L) / sum(n for _, n, w in L) if L else None
_MU_T2 = {}
def _mu_t2(rk, role):   # spread of the real matchup effects in this role (empirical Bayes, pairs with 300+ games)
    if (rk, role) not in _MU_T2:
        dl = []
        for k, L in MUF.get(rk, {}).items():
            r, a = k.split('|'); wa = _own(rk, role, a) if r == role else None
            if wa is None: continue
            for op, n, w in L:
                wb = _own(rk, role, op)
                if n >= 300 and wb is not None: d = 100 * w / n - wa + (wb - 50); dl.append(d * d - 2500 / n)
        _MU_T2[(rk, role)] = max(sum(dl) / len(dl), 1) if dl else 1
    return _MU_T2[(rk, role)]
def matchups(rk, role, c):   # -> {o: own win rate, h/g: [[opponent, win rate, games, clear, expected], ...]} (5 each, 150+ games)
    L, wa = MUF.get(rk, {}).get(f'{role}|{c}'), _own(rk, role, c)
    if not L or wa is None: return None
    t2, rows = _mu_t2(rk, role), []
    for op, n, w in L:
        wb = _own(rk, role, op)
        if n < 150 or wb is None: continue
        r, ex, v = 100 * w / n, wa - (wb - 50), 2500 / n
        rows.append([nm(op), round(r, 1), n, 1 if abs(r - ex) >= 1.64 * math.sqrt(v) else 0, round(ex, 1), (r - ex) * t2 / (t2 + v)])
    rows.sort(key=lambda x: x[5])
    return {'o': round(wa, 1), 'h': [x[:5] for x in rows[:5] if x[5] < 0], 'g': [x[:5] for x in rows[::-1][:5] if x[5] > 0]}
# OP.GG build page, Global Emerald+, per "role|champion": [spells, rune pages, core builds, boots, starting items], everything
# OP.GG's overview shows. Pick and win rates come x10 (runes: per mille, same thing). Skills: [max order, 15 levels, pick %, win %, games].
BST = json.load(open('data/opgg_build_stats.json', encoding='utf-8')) if os.path.exists('data/opgg_build_stats.json') else {}
SKL = json.load(open('data/opgg_skills.json', encoding='utf-8')) if os.path.exists('data/opgg_skills.json') else {}
# OP.GG matchup builds: for each champion and its 6 most common opponents, the build used in that matchup
# ({"role|champ": {opponent: {n: games, sp, rn, bo, co, st: [[option, % of games], ...]}}}), plus Riot's champion traits
VSB = json.load(open('data/opgg_vs_builds.json', encoding='utf-8')) if os.path.exists('data/opgg_vs_builds.json') else {}
_dd = json.load(open('data/ddragon_champions.json', encoding='utf-8')) if os.path.exists('data/ddragon_champions.json') else {}
TRAITS = _dd.get('traits', {})
TYPE_NAME = {'magic': 'magic-damage champions', 'physical': 'physical-damage champions', 'ranged': 'ranged champions',
             'melee': 'melee champions', 'tank': 'tanks', 'fighter': 'fighters', 'mage': 'mages', 'assassin': 'assassins',
             'marksman': 'marksmen', 'support': 'supports'}
def ctypes(name):   # Riot's data only: class tags, range over 325 = ranged, damage type when one rating beats the other by 2+
    t = TRAITS.get(name)
    if not t: return set()
    tags, rng, atk, mag = t
    out = {'ranged' if rng > 325 else 'melee'} | {x.lower() for x in tags}
    if mag >= atk + 2: out.add('magic')
    elif atk >= mag + 2: out.add('physical')
    return out
def switches(role, c, kind, key, base):
    # matchups where players clearly take this option more than usual: at least 10 points above its usual share and 3 standard
    # errors (binomial, matchup games). If every such opponent shares a type the others mostly lack, name the type.
    V = VSB.get(f'{role}|{c}') or {}
    up, rest = [], []
    for opp, m in V.items():
        L = {}
        for o, sh in m.get(kind, []):
            k_ = ','.join(map(str, o)) if isinstance(o, list) else str(o); L[k_] = L.get(k_, 0) + (sh or 0)
        sh, n = L.get(key), m.get('n') or 0
        if sh is None or not n: rest.append(opp); continue
        d, p0 = sh - base, max(base, 1) / 100
        if d >= 10 and d / 100 / math.sqrt(p0 * (1 - p0) / n) >= 3: up.append((opp, sh, n, d))
        elif d < 3: rest.append(opp)
    if not up: return None
    up.sort(key=lambda x: -x[3]); typ = None
    if rest and len(up) >= 2:   # a type needs at least two opponents behind it
        best = 0
        for t in TYPE_NAME:
            if all(t in ctypes(o) for o, *_ in up):
                sc = 1 - sum(t in ctypes(o) for o in rest) / len(rest)
                if sc >= .5 and sc > best: best, typ = sc, t
    return [TYPE_NAME.get(typ), [[nm(o), round(sh, 1), n] for o, sh, n, _ in up[:2]]]
# OP.GG synergies (bot lane): an ADC's 10 most played supports and a support's 10 most played ADCs, [position, partner,
# games, wins]. Each duo is compared with the champion's own win rate and pulled toward it by sample size (tau fitted per
# role like the matchups); clear = a gap of 1.64+ standard errors. Partners with 300+ games only.
SYN = json.load(open('data/opgg_synergy.json', encoding='utf-8')) if os.path.exists('data/opgg_synergy.json') else {}
DUO_PART = {'adc': 'SUPPORT', 'support': 'ADC'}
# Duos the same way: expected = own win rate + (partner's own win rate in its role - 50). The raw list was mostly the
# strongest supports (slope +0.8 to +0.9 on partner strength); this shows who works best with this champion in particular.
_WIN = {}
def _role_win(role):
    if role not in _WIN: _WIN[role] = {nm(c): float(w) for c, w in opgg('opgg_global_e', role)['win'].items()}
    return _WIN[role]
_DUO_T2 = {}
def _duo_t2(role):
    if role not in _DUO_T2:
        part, dl = DUO_PART[role], []
        pw = _role_win(part.lower())
        for k, rows in SYN.items():
            if not k.startswith(role + '|'): continue
            wa = _role_win(role).get(nm(k.split('|')[1]))
            if wa is None: continue
            dl += [(100 * w / n - wa - (pw[nm(p_)] - 50)) ** 2 - 2500 / n for pos, p_, n, w in rows if pos == part and n >= 300 and nm(p_) in pw]
        _DUO_T2[role] = max(sum(dl) / len(dl), 1) if dl else 1
    return _DUO_T2[role]
def duos(role, c, win):   # -> {o: own win rate, l: [[partner, win rate, games, clear, expected], ...]} best match first
    part, rows = DUO_PART.get(role), SYN.get(f'{role}|{c}')
    if not part or not rows or win is None: return None
    t2, pw, L = _duo_t2(role), _role_win(part.lower()), []
    for pos, p_, n, w in rows:
        if pos != part or n < 300 or nm(p_) not in pw: continue
        r, ex, v = 100 * w / n, win + (pw[nm(p_)] - 50), 2500 / n
        L.append([nm(p_), round(r, 1), n, 1 if abs(r - ex) >= 1.64 * math.sqrt(v) else 0, round(ex, 1), (r - ex) * t2 / (t2 + v)])
    L.sort(key=lambda x: -x[5])
    return {'o': round(win, 1), 'l': [x[:5] for x in L]} if L else None
# OP.GG runes page: up to 5 rune pages (the build page only shows 2), same format as the build page's
RNP = json.load(open('data/opgg_rune_pages.json', encoding='utf-8')) if os.path.exists('data/opgg_rune_pages.json') else {}
# OP.GG trends page: win rate by game length, buckets under 25, 25-30, 30-35, 35-40 and 40+ minutes. OP.GG gives no game
# counts per bucket, so they are estimated from the game lengths in our own Riot matches (Diamond+, remakes left out).
GLEN = json.load(open('data/opgg_game_length.json', encoding='utf-8')) if os.path.exists('data/opgg_game_length.json') else {}
def _gl_shares():
    import glob
    d = [json.loads(l)['d'] for f in glob.glob('data/riot/matches_*.jsonl') for l in open(f, encoding='utf-8')]
    d = [x / 60 for x in d if x >= 900]
    if len(d) < 500: return [.38, .33, .21, .06, .02]
    b = [0] * 5
    for m in d: b[0 if m < 25 else 1 if m < 30 else 2 if m < 35 else 3 if m < 40 else 4] += 1
    return [x / len(d) for x in b]
GL_SHARE = _gl_shares()
def game_length(role, c, n, win):
    v = GLEN.get(f'{role}|{c}')
    if not v or len(v) != 5 or not n or win is None: return None
    rows = [[ln, round(r, 1), round(n * sh), 1 if abs(r - win) >= 1.64 * math.sqrt(2500 / (n * sh)) else 0] for (ln, r), sh in zip(v, GL_SHARE)]
    # short games (under 25) against long ones (35+, weighted by how many games they have)
    ls = GL_SHARE[3] + GL_SHARE[4]; late = (v[3][1] * GL_SHARE[3] + v[4][1] * GL_SHARE[4]) / ls; d = late - v[0][1]
    lim = max(2, 1.64 * math.sqrt(2500 / (n * GL_SHARE[0]) + 2500 / (n * ls)))
    return {'b': rows, 'v': 'late' if d >= lim else 'early' if -d >= lim else 'flat', 'd': round(d, 1), 'w': round(win, 1)}
def build(role, c):
    v = BST.get(f'{role}|{c}')
    if not v: return None
    sp, rn, co, bo, st = v
    rp = [x for x in (RNP.get(f'{role}|{c}') or []) if x[6] and x[6] >= 10 and x[7] is not None]
    if rp: rn = rp
    tot = rn[0][5] / (rn[0][6] / 1000) if rn and rn[0][6] else None   # games of this champion in this role
    p = lambda x: round(x / 10, 1)
    b = {'sp': [[ids, p(pk), p(w), round(pk / 1000 * tot) if tot else None] for ids, pk, w in sp],
         'rn': [[k, ps, ss, m3, s2, g, p(pk), p(w)] for k, ps, ss, m3, s2, g, pk, w in rn],
         'co': [[ids, p(pk), p(w), g] for ids, pk, w, g in co],
         'bo': [[i, p(pk), p(w), g] for i, pk, w, g in bo],
         'st': [[ids, p(pk), p(w), g] for ids, pk, w, g in st]}
    vs = {}
    for kind, opts, keyf in [('sp', b['sp'], lambda o: ','.join(map(str, o[0]))), ('rn', b['rn'], lambda o: str(o[0])),
                             ('bo', b['bo'], lambda o: str(o[0])), ('st', b['st'], lambda o: ','.join(map(str, o[0]))),
                             ('co', b['co'], lambda o: ','.join(map(str, o[0])))]:
        if not opts: continue
        share = {}
        for o in opts: share[keyf(o)] = share.get(keyf(o), 0) + (o[6] if kind == 'rn' else o[1])   # rune pages: per keystone
        for k_ in share:
            if k_ == keyf(opts[0]): continue
            sw = switches(role, c, kind, k_, share[k_])
            if sw: vs[f'{kind}:{k_}'] = sw
    if vs: b['vs'] = vs
    s = SKL.get(f'{role}|{c}')
    if s and s[0]:   # max order (OP.GG repeats it on some pages), first three levels, % of games with exactly this 15-level order
        mx = ''.join(dict.fromkeys(s[0]))
        if 'R' in mx and s[1].find('R') >= 5: mx = mx.replace('R', '')   # R is only a normal skill if taken before level 6 (Udyr)
        b['sk'] = [mx, s[1][:3], s[2], s[4]]
    return b
# OP.GG Emerald+ builds per champion and role: {role: {champ: {c0, c1: core builds, b0: boots, s0: starter, as [[item id, name], ...]}}}
BUILDS = json.load(open('data/opgg_builds.json', encoding='utf-8')) if os.path.exists('data/opgg_builds.json') else {}

# tiers: the same rules for every role and view, no hand edits (Marvin chose this on 15 Nov 2026).
# Z uses fixed win rate points. S to D are cut in units of the role's own spread (sd = pick-weighted standard deviation of
# the scores of the regular picks, pick >= 1.5%), because roles differ a lot: support runs from +2 to -7, top only from +2
# to -3. The lines come from the all-regions list of each rank (the most games) and are used for its single-region lists
# too, so small noisy lists don't get tighter lines. Picks under 1.5% get their letter by the same lines plus a rare flag;
# the site lists them in their own "Rarely played" row. Exception (Marvin, 15 Nov 2026): a champion's main role (the role
# where it is picked most in Global Emerald+, the same for every view) always stays in the main list, so Taric support or
# Rek'Sai jungle are listed like any other pick and only off-role picks go to the rare row.
TIER_Z = [('S', 1.25), ('A', .45), ('B', 0), ('C', -.6)]   # S from 1.25 spreads (Marvin, 20 Nov 2026: S = the best picks, not just good; was 1.0)
Z_SPREADS = 1.6   # Z also needs 1.6 of the role's spreads (Marvin, 20 Nov 2026): a flat +1.8 gave wide roles many 'outliers' (6 in Master+ jungle) and support none
def tier(v, pk, allpos, zcheck, sd, main=False):   # -> (letter, rare)
    if v is None: return None, 0
    rare = 1 if pk < 1.5 and not main else 0
    if zcheck and pk >= 2 and v / sd >= Z_SPREADS: return 'Z', 0   # +1.8, every region +1.5, 2%+ pick, and 1.6 spreads above average
    z = v / sd
    for t, cut in TIER_Z:
        if z >= cut and (t != 'S' or allpos): return t, rare
    return 'D', rare
def role_spread(rows):   # rows: [(score, pick)]; pick-weighted sd of the regular picks
    W = [(v, p) for v, p in rows if v is not None and p is not None and p >= 1.5]
    w = sum(p for _, p in W); m = sum(v * p for v, p in W) / w
    return math.sqrt(sum(p * (v - m) ** 2 for v, p in W) / w)

out, meta_tau, prev_cmp, SPREAD, EXG, EXP = {}, {}, [], {}, {}, {}
MAIN = {}   # champion -> its main role: highest pick rate in Global Emerald+
for _r in ROLES:
    for _c, _p in opgg('opgg_global_e', _r).pick.items():
        if _c not in MAIN or _p > MAIN[_c][1]: MAIN[_c] = (_r, float(_p))
MAIN = {c: r for c, (r, _) in MAIN.items()}
RANK_OF = {'E': 'E', 'D': 'D', 'M': 'M'} | {k: rk.upper() for rk in 'edm' for k in REGK[rk].values()}
# Last patch is the starting point for champions this patch did not change, at every rank (OP.GG Global). How far a champion
# truly moves between patches is fitted once per rank over all roles: per role it is mostly noise (Master+ fits ran from 0.17
# to 0.96 on 26.23). Backtest 26.22 -> 26.23 (other games): error 0.06 / 0.16 / 0.40 with last patch vs 1.8 without it.
SC2 = {}
for rk in 'edm':
    acc = []
    for r in ROLES:
        cu, pv = opgg(f'opgg_global_{rk}', r), opgg(f'opgg_global_{rk}', r, P['prev_patch_code'])
        if cu is None or pv is None: continue
        dc, dp = deltas(cu), deltas(pv)
        for c in cu.index:
            if c in pv.index and c not in P['changed_this_patch'] and cu.n[c] >= 1000 and pv.n[c] >= 1000:
                acc.append((dc[c] - dp[c]) ** 2 - 2500 / cu.n[c] - 2500 / pv.n[c])
    if len(acc) >= 30: SC2[rk] = max(0.03, float(np.mean(acc)))
for role in ROLES:
    base = opgg('opgg_global_e', role)
    comp = {}          # name -> dict(raw delta, shrunk, sd, n)
    def add(key, d, label):
        if d is None: return
        dl = deltas(d); t2 = fit_tau2(dl, d.n); s, sd = shrink(dl, d.n, t2)
        meta_tau[f'{label}|{role}'] = round(math.sqrt(t2), 2)
        comp[key] = pd.DataFrame({'raw': dl, 'sh': s, 'sd': sd, 'n': d.n, 'pick': d.pick, 'ban': d.ban, 'win': d.win})
    add('g', base, 'OP.GG Global E+'); add('euw', opgg('opgg_euw_e', role), 'OP.GG EUW E+')
    add('kr', opgg('opgg_kr_e', role), 'OP.GG KR E+'); add('na', opgg('opgg_na_e', role), 'OP.GG NA E+')
    add('m_op', opgg('opgg_global_m', role), 'OP.GG Master+'); add('d_op', opgg('opgg_global_d', role), 'OP.GG Diamond+')
    add('euwd', opgg('opgg_euw_d', role), 'OP.GG EUW Diamond+'); add('euwm', opgg('opgg_euw_m', role), 'OP.GG EUW Master+')
    for rg in ['kr', 'na']:
        add(f'{rg}d', opgg(f'opgg_{rg}_d', role), f'OP.GG {rg.upper()} Diamond+'); add(f'{rg}m', opgg(f'opgg_{rg}_m', role), f'OP.GG {rg.upper()} Master+')
    add('prev', opgg('opgg_global_e', role, P['prev_patch_code']), 'OP.GG Global E+ prev')
    add('prev_d', opgg('opgg_global_d', role, P['prev_patch_code']), 'OP.GG Global D+ prev')
    add('prev_m', opgg('opgg_global_m', role, P['prev_patch_code']), 'OP.GG Global M+ prev')
    EXG[role] = comp['g'].copy() if 'g' in comp else None   # this patch alone, before last patch is mixed in (worked example)
    # last patch as the starting point for champions this patch did not change (OP.GG Global at every rank):
    # prior = last patch's shrunk value, prior variance = true patch-to-patch change of that rank + last patch's own uncertainty
    EXP[role] = comp['prev'].copy() if 'prev' in comp else None
    for cur, prv, rk in [('g', 'prev', 'e'), ('d_op', 'prev_d', 'd'), ('m_op', 'prev_m', 'm')]:
        if cur not in comp or prv not in comp or rk not in SC2: continue
        g, pv = comp[cur], comp[prv]; meta_tau[f'patch change {rk.upper()}+|{role}'] = round(math.sqrt(SC2[rk]), 2)
        for c in [c for c in g.index if c in pv.index and c not in P['changed_this_patch']]:
            v = 2500 / g.loc[c, 'n']; mu = pv.loc[c, 'sh']; pvar = SC2[rk] + pv.loc[c, 'sd'] ** 2
            post = (g.loc[c, 'raw'] / v + mu / pvar) / (1 / v + 1 / pvar)
            g.loc[c, 'sh'] = post; g.loc[c, 'sd'] = math.sqrt(1 / (1 / v + 1 / pvar))
    dref = comp['d_op']
    # third-party Diamond+/Master+ sites (deltas against their own role mean; counts from the site or OP.GG Diamond+)
    for (site, rk), g in SITE[SITE.role == role].groupby(['site', 'rank']):
        g = g.drop_duplicates('c').set_index('c')
        w = g.pick if g.pick.notna().all() else dref.pick.reindex(g.index).fillna(0.3)
        dl = deltas(g, w)
        n = g.games if g.games.notna().all() else dref.n.reindex(g.index).fillna(300)
        n = n.clip(lower=50)
        t2 = fit_tau2(dl, n); s, sd = shrink(dl, n, t2)
        meta_tau[f'{site} {rk}+|{role}'] = round(math.sqrt(t2), 2)
        comp[f'{site}|{rk}'] = pd.DataFrame({'raw': dl, 'sh': s, 'sd': sd, 'n': n})
    bestf = f'data/lolalytics_best_{role}.csv'
    best = pd.read_csv(bestf).drop_duplicates('champion').set_index('champion') if os.path.exists(bestf) else None
    lolal = pd.read_csv(f'data/lolalytics_global_e_{role}.csv').set_index('champion') if os.path.exists(f'data/lolalytics_global_e_{role}.csv') else None

    def val(key, c, f='sh'):
        d = comp.get(key)
        return float(d.loc[c, f]) if d is not None and c in d.index else None
    def avg(pairs):  # [(value, weight)] -> weighted mean ignoring None
        pr = [(v, w) for v, w in pairs if v is not None]
        return sum(v * w for v, w in pr) / sum(w for _, w in pr) if pr else None

    # list a champion in a role if it has real presence there: 0.6%+ pick in Global Emerald+, or 1.5%+ in any one view
    # (Marvin, 6 Dec 2026: Karthus ADC was 2% of EUW Master+ games and missing, only 0.59% in Global Emerald+), and data in
    # 4 of 5 consensus sets. Where such a pick is under 1.5% it gets the rare flag like any other, so it sits in Off-role picks.
    cov = lambda c: sum(c in comp[k].index for k in ['g', 'euw', 'kr', 'na', 'm_op'])
    vpick = lambda c: max([float(comp[k].loc[c, 'pick']) for k in ['g', 'euw', 'kr', 'na', 'd_op', 'euwd', 'krd', 'nad', 'm_op', 'euwm', 'krm', 'nam']
                           if k in comp and c in comp[k].index and 'pick' in comp[k].columns] or [0])
    champs = [c for c in base.index if (base.loc[c, 'pick'] >= 0.6 or vpick(c) >= 1.5) and cov(c) >= 4]
    res = []
    AUX = {}
    for c in champs:
        e = {'c': c}
        pick = float(base.loc[c, 'pick']); ban = float(base.loc[c, 'ban'])
        e['pick'] = round(pick, 2); e['ban'] = round(ban, 2)
        e['wr'] = round(float(base.loc[c, 'win']), 2); e['games'] = int(base.loc[c, 'n'])
        # Lolalytics: best players on the champion (last 7 days) vs the Emerald+ average on it
        if best is not None and c in best.index and best.loc[c, 'best_games'] >= 1500:
            e['mx'] = round(float(best.loc[c, 'best_delta']), 1); e['mxw'] = round(float(best.loc[c, 'best_win']), 1)
        else: e['mx'] = e['mxw'] = None
        # every rank x region view, all scored the same way:
        #   All regions = the Global block of that rank (OP.GG Global, plus the other sites at Diamond+/Master+), minus the one-trick correction
        #   one region  = that region's OP.GG numbers pulled toward the all-regions value (TAU_REGION), minus the one-trick correction
        # S and Z also need every region on side: each region's own value (the pulled one, before the one-trick correction)
        # above average for S and at +1.5 or more for Z. The raw region numbers were used until 20 Nov 2026; this early in a
        # patch they swing by +-2 from luck, which decided 26 of 38 S/Z calls.
        V = {}; PEN = {}   # PEN: what the one-trick estimate takes off per view, so the side card can show the score without it (Marvin, 6 Dec 2026)
        for rk in 'edm':
            blk = GBLK[rk]
            b = avg([(val(k, c), w) for k, w in blk]); bsd = avg([(val(k, c, 'sd'), w) for k, w in blk])   # errors treated as fully correlated (sites share games)
            reg = {}
            for rg, k in REGK[rk].items():
                if val(k, c) is None or not val(k, c, 'n') > 0: continue   # a 0.00% pick row has no games behind it
                raw, v = val(k, c, 'raw'), 2500 / val(k, c, 'n')
                if b is None: reg[rg] = (val(k, c), val(k, c, 'sd'))
                else:
                    w = TAU_REGION ** 2 / (TAU_REGION ** 2 + v + bsd ** 2)
                    reg[rg] = (b + w * (raw - b), math.sqrt((1 - w) ** 2 * bsd ** 2 + w * w * v + (1 - w) ** 2 * TAU_REGION ** 2))
            pk = val(PICKK[rk], c, 'pick'); pk = pick if pk is None else pk
            if b is not None:
                s_ = round(b - spec(pk), 2); se_ = round(1.64 * bsd, 2); rv = [x for x, _ in reg.values()]
                V[rk.upper()] = [s_, se_, None]; PEN[rk.upper()] = round(spec(pk), 2); AUX[(c, rk.upper())] = (pk, all(x > 0 for x in rv), s_ >= 1.8 and all(x >= 1.5 for x in rv))
            for rg, k in REGK[rk].items():
                if rg not in reg: continue
                pk2 = val(k, c, 'pick'); est, sd = reg[rg]
                s2 = round(est - spec(pk2), 2)
                V[k] = [s2, round(1.64 * sd, 2), None]; PEN[k] = round(spec(pk2), 2); AUX[(c, k)] = (pk2, est > 0, s2 >= 1.8 and est >= 1.5)
        e['v'] = V
        if any(x >= .05 for x in PEN.values()): e['pen'] = {k: x for k, x in PEN.items() if x >= .05}
        e['score'], e['se'], e['t'] = V['E']   # Emerald+, all regions: the default view (homepage, link previews, history)
        e['g'] = None if val('g', c, 'raw') is None else round(val('g', c, 'raw'), 2)   # raw Global Emerald+, for the history chart
        # games, pick, ban and win rate per dataset, so the site can show the numbers of the view you are in
        st = {}
        for k, ck in [('g', 'g'), ('euw', 'euw'), ('kr', 'kr'), ('na', 'na'), ('dia', 'd_op'), ('m', 'm_op'), ('euwd', 'euwd'), ('euwm', 'euwm'),
                      ('krd', 'krd'), ('krm', 'krm'), ('nad', 'nad'), ('nam', 'nam')]:
            dd = comp.get(ck)
            if dd is not None and c in dd.index:
                r = dd.loc[c]
                st[k] = [int(r.n), round(float(r.pick), 2), None if pd.isna(r.ban) else round(float(r.ban), 1), round(float(r.win), 2)]
        e['st'] = st
        # previous patch (Global Emerald+), both shrunk
        pv, gv = val('prev', c), val('g', c)
        e['tr'] = None if pv is None or gv is None else round(gv - pv, 2)
        # facts behind a move, no guessing: this patch's change from the patch notes, last patch's pick rate,
        # and how big the raw change is against normal sampling noise (z; under 1.64 it could be chance)
        e['ch'] = P.get('changes', {}).get(c)
        # changed items in the champion's most common OP.GG builds (Emerald+): two core builds and the boots, not starter items
        bd = BUILDS.get(role, {}).get(c) or {}
        own = {name for key in ['c0', 'c1', 'b0'] for _, name in bd.get(key, [])}
        e['it'] = [[name, kind, text] for name, (kind, text, slot) in P.get('item_changes', {}).items() if slot != 'starter' and name in own] or None
        # the same for next patch's preview items, for the "yours" recap (only while the next patch is a preview)
        _nn = P.get('notes', {}).get(P.get('next', {}).get('patch'), {})
        e['nxi'] = [[x['c'], x['kind'], x['short']] for x in _nn.get('items', []) if _nn.get('status') == 'preview' and x.get('slot') != 'starter' and x['c'] in own] or None
        e['pk0'] = None if val('prev', c, 'pick') is None else round(val('prev', c, 'pick'), 2)
        e['wr0'] = None if val('prev', c, 'win') is None else round(val('prev', c, 'win'), 2)   # last patch's win rate, Global Emerald+ (patch notes page)
        rg, rp = val('g', c, 'raw'), val('prev', c, 'raw')
        e['trz'] = None if rg is None or rp is None else round((rg - rp) / math.sqrt(2500 / val('g', c, 'n') + 2500 / val('prev', c, 'n')), 1)
        if pv is not None and c not in P['changed_this_patch']:
            prev_cmp.append((role, c, val('prev', c, 'raw'), pv, val('g', c, 'raw'), float(comp['prev'].loc[c, 'n']), float(comp['g'].loc[c, 'n']), float(comp['prev'].loc[c, 'sd'])))
        # site letters at Diamond+
        sites = {}
        for site in ['U.GG', 'Blitz', 'dpm.lol', 'League of Graphs']:
            s = SITE[(SITE.site == site) & (SITE['rank'] == 'D') & (SITE.role == role) & (SITE.c == c)]
            sites[site] = s.tier.iloc[0] if len(s) else None
        mt = None
        for t, cs in MOBA.get(role, {}).items():
            if c in cs: mt = t
        # a site not read again this patch (patch.json stale_sites) shows no letter, so an old patch's letter never sits next to this patch's numbers
        STALE = set(P.get('stale_sites', []))
        sites['Mobalytics experts'] = None if 'Mobalytics experts' in STALE else mt
        e['sites'] = sites
        e['ll'] = None if 'Lolalytics' in STALE else (lolal.loc[c, 'tier'] if lolal is not None and c in lolal.index else None)
        e['ctr'] = CTR['e'].get(role, {}).get(c); e['ctr_d'] = CTR['d'].get(role, {}).get(c)
        e['mu'] = matchups('e', role, c); e['mud'] = matchups('d', role, c)
        e['bd'] = build(role, c)
        e['gl'] = game_length(role, c, val('g', c, 'n'), val('g', c, 'win'))
        e['duo'] = duos(role, c, val('g', c, 'win'))
        res.append(e)
    # second pass: tiers per view, in units of this role's spread in the all-regions list of that rank
    for K in 'EDM':
        SPREAD.setdefault(role, {})[K] = round(role_spread([(e['v'][K][0], AUX[(e['c'], K)][0]) for e in res if K in e['v']]), 3)
    for e in res:
        for k in e['v']:
            e['v'][k][2:] = list(tier(e['v'][k][0], *AUX[(e['c'], k)], SPREAD[role][RANK_OF[k]], MAIN.get(e['c']) == role))
        if MAIN.get(e['c']) == role: e['main'] = 1   # its main role: never in the rare row, even under 1.5% pick
        e['t'], e['rare'] = e['v']['E'][2], e['v']['E'][3]
    out[role] = res

# ---------- next patch flags ----------
for role, L in out.items():
    flags = {}
    for name, txt, kind in P['next']['roles'].get(role, []):
        for n in [x.strip() for x in name.split(',')]: flags[n] = (kind, txt)
    for e in L:
        f = flags.get(e['c']); e['nx'] = f[0] if f else None; e['nxt'] = f[1] if f else None

# ---------- notes, written from the numbers (the same view scores the site shows) ----------
from decimal import Decimal, ROUND_HALF_UP
def fx(v, nd=1):  # same as JavaScript's toFixed, which the site uses for pick rates
    return str(Decimal(v).quantize(Decimal(1).scaleb(-nd), rounding=ROUND_HALF_UP)) if nd else str(Decimal(v).quantize(Decimal(1), rounding=ROUND_HALF_UP))
def f1(v):  # same rounding as the site (Math.round), so notes and numbers match
    r = math.floor(v * 10 + .5) / 10; return ('+' if r > 0 else '−' if r < 0 else '') + f'{abs(r):.1f}'
LV = {'S+': 6, 'S': 5, 'S-': 4.5, 'A+': 4.3, 'A': 4, 'A-': 3.7, 'B+': 3.3, 'B': 3, 'B-': 2.7, 'C': 2, 'D': 1}
RKN = {'e': 'Emerald+', 'd': 'Diamond+', 'm': 'Master+'}
VN = {rk.upper(): RKN[rk] for rk in RKN} | {k: f'{rg.upper()} {RKN[rk]}' for rk in REGK for rg, k in REGK[rk].items()}
ALLV = [k for rk in 'edm' for k in [rk.upper()] + list(REGK[rk].values())]
def no_games(v):   # the views a champion has no games in, named short: "KR" when a region is missing at every rank (6 Dec 2026 review:
    # Nilah's note said "every rank and region" with no KR numbers at all)
    miss = [k for k in ALLV if k not in v]
    if not miss: return ''
    regs = [rg for rg in ('euw', 'kr', 'na') if all(REGK[rk][rg] in miss for rk in 'edm')]
    rest = [VN[k] for k in miss if not any(k == REGK[rk][rg] for rg in regs for rk in 'edm')]
    return ' No games in ' + ' or '.join([rg.upper() for rg in regs] + rest) + '.'
def note(e):
    v = {k: x[0] for k, x in e['v'].items()}; ts = [x[2] for x in e['v'].values()]
    ng = no_games(v); nv = f'all {len(ts)} views with games' if ng else 'every rank and region'
    lo, hi = min(v.values()), max(v.values())
    sure = {k: x[0] for k, x in e['v'].items() if x[1] <= 1}   # 'Mixed' only compares views with enough games
    lo_k, hi_k = (min(sure, key=sure.get), max(sure, key=sure.get)) if sure else (None, None)
    out = []
    ev_ = [v[k] for k in ['euw', 'kr', 'na'] if k in v]
    nz = ts.count('Z')
    if all(t in 'ZS' for t in ts) and nz: out.append((10, (f'Outlier (Z) in all {len(ts)} rank and region views' + ('' if not ng else ' with games') + '.' if nz == len(ts) else f'S or better in all {len(ts)} rank and region views' + ('' if not ng else ' with games') + f', an outlier (Z) in {nz} of them.') + ng))
    elif all(e['v'].get(k, [0, 0, ''])[2] == 'Z' for k in 'EDM'): out.append((10, f'Outlier at every rank: {f1(v["E"])} in Emerald+, {f1(v["D"])} in Diamond+, {f1(v["M"])} in Master+.'))
    elif e['t'] == 'Z' and ev_: out.append((10, f'Outlier in Emerald+, ahead in every region there ({f1(min(ev_))} to {f1(max(ev_))}).' if len(ev_) == 3 else f'Outlier in Emerald+, ahead in ' + ' and '.join(k.upper() for k in ['euw', 'kr', 'na'] if k in v) + f' there ({f1(min(ev_))} to {f1(max(ev_))}), no ' + ' or '.join(k.upper() for k in ['euw', 'kr', 'na'] if k not in v) + ' games.'))
    elif lo >= .5: out.append((7, f'Above average in {nv} ({f1(lo)} to {f1(hi)}).' + ng))
    elif hi <= -.5: out.append((7, f'Below average in {nv} ({f1(lo)} to {f1(hi)}).' + ng))
    elif sure and sure[hi_k] - sure[lo_k] >= 1.8 and sure[hi_k] > .3 and sure[lo_k] < -.3: out.append((8, f'Mixed: {f1(sure[hi_k])} in {VN[hi_k]}, {f1(sure[lo_k])} in {VN[lo_k]}.'))
    E, D, M = v.get('E'), v.get('D'), v.get('M')
    if E is not None and D is not None and M is not None and not any(t.startswith('Outlier at every rank') for _, t in out):
        ranks = f'{f1(E)} in Emerald+, {f1(D)} in Diamond+, {f1(M)} in Master+.'
        if M - E >= .8: out.append((7, (('Less bad the higher the rank: ' if max(D, M) < 0 else 'Gets better with rank: ') if D >= E else 'Best in Master+: ') + ranks))
        elif E - M >= .8: out.append((7, (('Even worse the higher the rank: ' if E < 0 else 'Falls off with rank: ') if D <= E else 'Drops in Master+: ') + ranks))
    if e['pick'] >= 8 and e['score'] <= -.3: out.append((9, f'Very popular ({fx(e["pick"])}% pick in Emerald+) and still losing.'))
    elif e['pick'] >= 5 and e['score'] >= 1: out.append((8, f'Popular ({fx(e["pick"])}% pick in Emerald+) and still winning.'))
    elif e['pick'] < 1.5: out.append((8, f'Rarely picked ({fx(e["pick"])}% in Emerald+). Rare picks are often played by mains, so expect less if you are new to it.'))
    # EUW Diamond+ and Master+ against all regions at the same ranks (EUW is the site's home server)
    if all(k in v for k in ['euwd', 'euwm', 'D', 'M']):
        ev, hb = (v['euwd'] + v['euwm']) / 2, (v['D'] + v['M']) / 2
        if abs(ev - hb) >= 1: out.append((6, f'{"Better" if ev > hb else "Worse"} on EUW in Diamond+ and Master+ ({f1(ev)} vs {f1(hb)} in all regions).'))
    sl = {k: x for k, x in e['sites'].items() if x in LV and k in TRUST}
    if len(sl) >= 3:
        a, b = max(sl, key=lambda k: LV[sl[k]]), min(sl, key=lambda k: LV[sl[k]])
        if LV[sl[a]] - LV[sl[b]] >= 3: out.append((5, f'Sites disagree: {a} gives {sl[a]}, {b} gives {sl[b]}.'))
    if e.get('tr') is not None and abs(e['tr']) >= 1:
        out.append((6, f'{"Up" if e["tr"] > 0 else "Down"} {f1(e["tr"]).lstrip("+−")} points in Global Emerald+ since {P["prev_patch"]}.'))
    if e.get('mx') is not None and e['mx'] >= 6:
        out.append((7, f'Rewards mastery: the best players on it win {fx(e["mxw"], 0)}%, {fx(e["mx"])} points above the Emerald+ average on it.'))
    if e['se'] >= .8: out.append((4, 'Small sample, so treat the tier as rough.'))
    out.sort(key=lambda x: -x[0])
    return ' '.join(t for _, t in out[:2])
# ---------- site grading (rank correlation of letters with win rate vs popularity, Diamond+) ----------
grade = []
ref = {}
for role in ROLES:
    d = opgg('opgg_global_d', role); dl = deltas(d)
    for c in d.index: ref[(role, c)] = (float(dl[c]), math.log(float(d.loc[c, 'pick'])))
for site in ['U.GG', 'Blitz', 'dpm.lol', 'League of Graphs', 'Mobalytics experts']:
    tv, wr, lp, sd_, od = [], [], [], [], []
    if site == 'Mobalytics experts':
        for role, ts in MOBA.items():
            for t, cs in ts.items():
                for c in cs:
                    if (role, c) in ref: tv.append({'S': 3, 'A': 2, 'B': 1}[t]); wr.append(ref[(role, c)][0]); lp.append(ref[(role, c)][1])
        corr_num = None
    else:
        s = SITE[(SITE.site == site) & (SITE['rank'] == 'D')]
        for role, g in s.groupby('role'):
            g = g.drop_duplicates('c').set_index('c')
            w = g.pick if g.pick.notna().all() else pd.Series([1.0] * len(g), index=g.index)
            dl = deltas(g, w)
            for c, x in g.iterrows():
                if (role, c) in ref and x.tier in LV:
                    tv.append(LV[x.tier]); wr.append(ref[(role, c)][0]); lp.append(ref[(role, c)][1]); sd_.append(float(dl[c])); od.append(ref[(role, c)][0])
        corr_num = round(float(np.corrcoef(sd_, od)[0, 1]), 2) if len(sd_) > 10 else None
    grade.append([site, round(spearmanr(tv, wr).correlation, 2), round(spearmanr(tv, lp).correlation, 2), corr_num, len(tv)])

# notes: 'Sites disagree' only counts sites whose letters follow win rate (grade r >= 0.3). The Mobalytics expert list
# (and METAsrc, no longer read) rank mostly by popularity (r about 0 or below against win rate, 0.7 to 0.95 against pick rate), so their S is not a strength claim.
TRUST = {g[0] for g in grade if g[1] is not None and g[1] >= .3}
for L in out.values():
    for e in L: e['note'] = note(e)

# ---------- backtest: does last patch predict this patch for champions that were not changed? ----------
bt = pd.DataFrame(prev_cmp, columns=['role', 'c', 'prev_raw', 'prev_sh', 'cur_raw', 'n_prev', 'n_cur', 'sd_prev'])
bt = bt[bt.n_cur >= 1000]
r_raw = float(np.corrcoef(bt.prev_raw, bt.cur_raw)[0, 1])
mse_raw = float(((bt.cur_raw - bt.prev_raw) ** 2).mean()); mse_sh = float(((bt.cur_raw - bt.prev_sh) ** 2).mean()); mse_0 = float((bt.cur_raw ** 2).mean())
backtest = {'n': int(len(bt)), 'r': round(r_raw, 2), 'mse_raw': round(mse_raw, 3), 'mse_shrunk': round(mse_sh, 3), 'mse_zero': round(mse_0, 3)}
# does the ± hold up? Share of unchanged champions whose measured value this patch lands inside last patch's 90% range,
# widened by this patch's own sampling noise. If nothing but chance moved them this would be about 90%; the gap is real
# movement between patches (item and system changes, the meta), which the ± of one patch cannot know about.
half = 1.64 * np.sqrt(bt.sd_prev ** 2 + 2500 / bt.n_cur)
backtest['cover'] = round(100 * float(((bt.cur_raw - bt.prev_sh).abs() <= half).mean()))

# ---------- headline facts ----------
pop = [(r, e) for r in ROLES for e in out[r] if e['pick'] >= 5]
n_lose = 0
for r, e in pop:
    d = opgg('opgg_global_e', r)
    if float(d.loc[e['c'], 'win']) < 50: n_lose += 1
facts = {'n5': len(pop), 'n5_lose': n_lose, 'z': {r: [e['c'] for e in out[r] if e['t'] == 'Z'] for r in ROLES}}

# ---------- worked example for the method page: one real champion, Emerald+ all regions, step by step ----------
# The most-picked champion that is Z or S in Emerald+ and was not changed this patch (so the last-patch step shows too).
def worked_example():
    cands = [(e['pick'], r, e) for r in ROLES for e in out[r] if e['t'] in ('Z', 'S') and not e.get('rare') and e['c'] not in P['changed_this_patch']]
    if not cands: return None
    _, r, e = max(cands, key=lambda x: x[0]); c = e['c']; g0, pv = EXG.get(r), EXP.get(r)
    if g0 is None or c not in g0.index: return None
    raw, n, w = float(g0.loc[c, 'raw']), int(g0.loc[c, 'n']), float(g0.loc[c, 'win'])
    t2 = (meta_tau.get(f'OP.GG Global E+|{r}') or 0) ** 2
    alone = float(g0.loc[c, 'sh'])
    prior = float(pv.loc[c, 'sh']) if pv is not None and c in pv.index else None
    pen = round(spec(e['pick']), 2) if e['pick'] < 2 else 0
    sd = SPREAD[r]['E']; regs = {rg: e['v'][rg][0] for rg in ('euw', 'kr', 'na') if rg in e['v']}
    return {'c': c, 'role': r, 'win': round(w, 2), 'n': n, 'avg': round(w - raw, 2), 'raw': round(raw, 2), 'alone': round(alone, 2),
            'keep': round(t2 / (t2 + 2500 / n), 3) if t2 else None, 'prior': None if prior is None else round(prior, 2),
            'score': e['score'], 'pick': e['pick'], 'pen': pen, 'sd': sd, 'z': round(e['score'] / sd, 2) if sd else None,
            'tier': e['t'], 'regs': regs, 'se': e['se']}
EXAMPLE = worked_example()
out['_meta'] = {'patch': P['patch'], 'prev_patch': P['prev_patch'], 'next': P['next'], 'grade': grade, 'backtest': backtest,
                'tau': meta_tau, 'spread': SPREAD, 'facts': facts, 'weights': {'all_regions': VIEW_W}, 'example': EXAMPLE}
json.dump(out, open('tiers.json', 'w', encoding='utf-8'), ensure_ascii=False)

# ---------- counter-pick finder: for every champion X, who wins most against it in lane ----------
# From X's own full matchup list (OP.GG counters page, 150+ games), turned around: C's win rate against X. Ranked by C's
# gap to what an average opponent gets against X, pulled toward 0 by sample size (tau per role and rank, like the panel's
# matchups); clear = a gap of 1.96+ standard errors (CLEAR_CP). Written to counters.json, the site loads it when the finder opens.
# clear = 1.96 standard errors here, not 1.64 (Marvin, 6 Dec 2026): a champion is checked against 50+ opponents, so at 1.64 about
# 1 in 10 looks clear by luck alone and maybe a third of the coloured rows were luck; 1.96 halves that. The ban tip uses the same flag.
CLEAR_CP = 1.96
if MUF and MU:
    cdat = {}
    for rk, D_ in MUF.items():
        names, ix, res, by_role, base = [], {}, {}, {}, {}
        for k, Lm in D_.items():
            o_ = MU.get(rk, {}).get('m', {}).get(k, {}).get('o')
            if not o_: continue
            ox = o_[1] / o_[0]
            # what an average opponent wins against X (per mille): the line the ranking measures each pick against,
            # shown on the site as "vs average" so a 51% that is still below it doesn't look like a good pick (6 Dec 2026)
            base.setdefault(k.split('|')[0], {})[nm(k.split('|')[1])] = round(1000 * (1 - ox))
            by_role.setdefault(k.split('|')[0], []).append((k, [(op, n, w, 100 * ((n - w) / n - (1 - ox)), 2500 / n) for op, n, w in Lm]))
        for role, items in by_role.items():
            big = [(d, v) for _, L_ in items for *_, d, v in L_ if 2500 / v >= 300]
            t2 = max(sum(d * d - v for d, v in big) / len(big), 1) if big else 1
            for k, L_ in items:
                rows = sorted([(op, n, w, d * t2 / (t2 + v), 1 if abs(d) / math.sqrt(v) >= CLEAR_CP else 0) for op, n, w, d, v in L_], key=lambda x: -x[3])
                for op, *_ in rows:
                    if op not in ix: ix[op] = len(names); names.append(op)
                res.setdefault(role, {})[nm(k.split('|')[1])] = [[ix[op], round(1000 * (n - w) / n), n, cl] for op, n, w, _, cl in rows]
        cdat[rk] = {'names': [nm(x) for x in names], 'r': res, 'b': base}
    json.dump(cdat, open('counters.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# ---------- summary ----------
print('backtest', backtest)
print('facts', facts)
print('grade', grade)
taus = pd.Series(meta_tau); print('fitted spread (tau, points) median by dataset:'); print(taus.groupby(lambda k: k.split('|')[0]).median().round(2).to_string())
for r in ROLES:
    print(f'== {r}', ' | '.join(f"{t}: " + ', '.join(f"{e['c']} {e['score']:+.1f}" for e in sorted(out[r], key=lambda e: -e['score']) if e['t'] == t and not e.get('rare')) for t in 'ZSA'))
