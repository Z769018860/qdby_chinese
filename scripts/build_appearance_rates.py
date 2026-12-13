#!/usr/bin/env python3
"""Build the data behind the two leaderboard tabs "角色近期出场率" and "命轮近期出场率":
data/morimens/eremora/rates/aw.json and wheel.json.

Source: the per-season usage datasets (data/morimens/eremora/usage/<folder>, gzip-base64-chunked
v1/v2).  They carry, for every player of the Top 2000, the waves and the lineups of each battle:
members (with Enlightenment), wheels, covenants, the team's key token and its creations.

Counting unit is one lineup row: (uid, wave, clear type, difficulty, member set) de-duplicated,
exactly like the page's flatten().  The denominator of a season is its number of lineup rows.

Per season and per character / wheel we store the appearance count, its rank inside the season,
the aggregate Enlightenment (or wheel stack) distribution, and the Top 10 breakdown used when a
row is expanded:
  awakeners  full 4-member lineup, the wheels / covenants that character wears, the team's key
             token and the team's creations
  wheels     the characters carrying it, the other wheels of the same team, covenants, key token
             and creations
Creations skip the other Awakeners' Dimensional Images, the Rusted Key and the four season rings.

Usage: python3 scripts/build_appearance_rates.py [--min-season 68] [--max-seasons 10]
"""
import collections, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from dzone_usage import load_records  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / 'data/morimens'
E = D / 'eremora'
OUT = E / 'rates'

FOLDERS = {69: '69-postbug-gzip'}          # settled post-bug board of season 69
for _n in range(70, 80):
    FOLDERS[_n] = f'{_n}-local-gzip'
FOLDERS[68] = '68-local-gzip'

RING_ZH = {'AEQUOR': '深海戒指', 'CARO': '血肉戒指', 'CHAOS': '混沌戒指', 'ULTRA': '超维戒指'}
RING_EN = {'AEQUOR': 'Aequor Ring', 'CARO': 'Caro Ring', 'CHAOS': 'Chaos Ring', 'ULTRA': 'Ultra Ring'}
RING_REALM = {'Chaos Ring': 'CHAOS', 'Aequor Ring': 'AEQUOR', 'Caro Ring': 'CARO', 'Ultra Ring': 'ULTRA'}
RING_NAMES = set(RING_REALM)
DIMENSIONAL = ('dimensional image:', '维度影像')
SKIP_CREATIONS = {'rusted key', '锈蚀钥匙'}

norm = lambda s: str(s or '').strip().lower()
# three wheels were renamed in SKeyDB after these usage snapshots were taken
WHEEL_ALIAS = {
    'heart of a knight': "a knight's vow",
    'the living cage': 'living cage',
    'compass to false north': 'the errant compass',
}


def char_key(m):
    return str(m.get('ingameId') or m.get('canonicalName') or m.get('name') or '')


def is_useful_creation(name, own_names):
    """Keep the team's real creations: drop the other Awakeners' Dimensional Images,
    the Rusted Key and the four season rings (they are shown as the season's ring instead)."""
    clean = str(name or '').replace('"', '').strip()
    low = clean.lower()
    if low in SKIP_CREATIONS or clean in RING_NAMES:
        return False
    if low.startswith(DIMENSIONAL):
        who = clean.split(':', 1)[1].strip() if ':' in clean else ''
        return norm(who) in own_names
    return True


def flatten(records):
    seen, out = set(), []
    for r in records:
        uid = str(r.get('uid') or '')
        for w in r.get('waves') or []:
            for t in w.get('teams') or []:
                members = t.get('members') or []
                if not members:
                    continue
                ids = tuple(sorted(char_key(m) for m in members))
                key = (uid, w.get('wave'), t.get('clearType'), t.get('difficulty'), ids)
                if key in seen:
                    continue
                seen.add(key)
                out.append(t)
    return out


RANK_CAPS = [50, 200, 500, 1000, 2000]
SCORE_BANDS = 21   # 20 个分数区间 + 未知


def rank_idx(rank):
    try:
        r = int(rank)
    except (TypeError, ValueError):
        return 5
    if r <= 0:
        return 5
    for i, cap in enumerate(RANK_CAPS):
        if r <= cap:
            return i
    return 5


def score_idx(score):
    try:
        v = float(score)
    except (TypeError, ValueError):
        return 20
    if v < 330:
        return 20
    if v >= 520:
        return 0
    return 1 + int((519 - v) // 10)


def bucket_of(rec):
    return rank_idx(rec.get('rank')) * SCORE_BANDS + score_idx(rec.get('score'))


def flat_bucket(cnt):
    return [x for b, c in sorted(cnt.items()) for x in (b, c)]


def main():
    min_season = 68
    max_seasons = 10
    if '--min-season' in sys.argv:
        min_season = int(sys.argv[sys.argv.index('--min-season') + 1])
    if '--max-seasons' in sys.argv:
        max_seasons = int(sys.argv[sys.argv.index('--max-seasons') + 1])

    man = json.loads((E / 'manifest.json').read_text(encoding='utf-8'))
    current = int(man.get('currentSeason') or max(FOLDERS))
    ring_by_season = {}
    period_by_season = {}
    for e in man.get('availableSeasons') or []:
        sid = e.get('seasonId')
        if sid and not e.get('snapshotId'):
            ring_by_season[sid] = e.get('ringRealm')
            period_by_season[sid] = e.get('periodShort') or e.get('period')
    for e in man.get('availableSeasons') or []:
        if e.get('snapshotId') == '69-postbug':
            period_by_season[69] = e.get('periodShort') or e.get('period')

    seasons = [s for s in range(min_season, current + 1) if s in FOLDERS]
    seasons = seasons[-max_seasons:]

    # name pools from the game's tier pool (english -> chinese + portrait)
    kinds = json.loads((D / 'game/tier-pool.json').read_text(encoding='utf-8'))['kinds']
    aw_pool = {norm(i['en']): i for i in kinds['awakener']}
    wheel_pool = {norm(i['en']): i for i in kinds['wheel']}
    cov_pool = {norm(i['en']): i for i in kinds['covenant']}
    posse_pool = {norm(i['en']): i for i in kinds['posse']}
    relic_pool = {norm(i['en']): i for i in kinds['relic']}
    # the client RelicConfig (2.7.0) is the authoritative Chinese name of a creation, looked up by ingame id:
    # the D-Zone English table still carries older names for the same id (150663 Crystal Globe -> 冰域晶核)
    relic_zh_by_id = {}
    rzp = D / 'game/relic-zh-270.json'
    if rzp.exists():
        relic_zh_by_id = {str(k): v for k, v in (json.loads(rzp.read_text(encoding='utf-8')).get('relics') or {}).items()}

    chars, char_idx = [], {}
    wheels, wheel_idx = [], {}
    covs, cov_idx = [], {}
    tokens, token_idx = [], {}
    creas, crea_idx = [], {}

    def idx_of(store, index, key, row):
        i = index.get(key)
        if i is None:
            i = len(store)
            index[key] = i
            store.append(row)
        return i

    DIFFS = ['threatC', 'threatB', 'threatA', 'threatS', 'threatSS', 'threatSSS', 'threatDown']
    SCOPES = ['all'] + DIFFS

    char_rows = {}    # (season, scope) -> Counter(ci): players who fielded it (own or assist)
    char_asst = {}    # (season, scope) -> Counter(ci): players who used it as an assist (borrowed)
    char_pot = {}     # (season, scope) -> {ci: Counter(potency)}
    char_det = {}     # (season, scope) -> {ci: {a,w,c,t,r}}
    wheel_rows = {}
    wheel_asst = {}
    wheel_stack = {}
    wheel_det = {}
    season_players = {}
    ring_votes = {}
    char_bucket = {}   # (season, scope) -> {ci: Counter(bucket)}
    char_asst_bucket = {}
    wheel_bucket = {}
    wheel_asst_bucket = {}
    den_bucket = {}    # (season, scope) -> Counter(bucket): players per bucket

    for season in seasons:
        idx, doc = load_records(FOLDERS[season])
        rec_by_uid = {str(r.get('uid')): r for r in (doc.get('records') or []) if r.get('uid')}
        # one player counts once per season: de-duplicate their lineup rows first
        by_uid_all, seen_rows = {}, set()
        for r in doc.get('records') or []:
            uid = str(r.get('uid') or '')
            if not uid:
                continue
            for w in r.get('waves') or []:
                for t in w.get('teams') or []:
                    members = t.get('members') or []
                    if not members:
                        continue
                    ids = tuple(sorted(char_key(m) for m in members))
                    key = (uid, w.get('wave'), t.get('clearType'), t.get('difficulty'), ids)
                    if key in seen_rows:
                        continue
                    seen_rows.add(key)
                    by_uid_all.setdefault(uid, []).append(t)

        # one pass per difficulty: the board is filtered by the difficulty select, so each scope
        # needs its own counts, ranks and Top 10 breakdowns
        for scope in SCOPES:
            if scope == 'all':
                by_uid = by_uid_all
            else:
                by_uid = {}
                for uid, teams in by_uid_all.items():
                    sub = [t for t in teams if t.get('difficulty') == scope]
                    if sub:
                        by_uid[uid] = sub
            if not by_uid:
                continue
            sk = (season, scope)
            season_players[sk] = len(by_uid)

            def blank():
                return {'a': collections.Counter(), 'w': collections.Counter(), 'c': collections.Counter(),
                        't': collections.Counter(), 'r': collections.Counter()}
            cc = collections.Counter()
            ca = collections.Counter()
            cb = collections.defaultdict(collections.Counter)
            cab = collections.defaultdict(collections.Counter)
            pot = collections.defaultdict(collections.Counter)
            det = collections.defaultdict(blank)
            wc = collections.Counter()
            wa = collections.Counter()
            wb = collections.defaultdict(collections.Counter)
            wab = collections.defaultdict(collections.Counter)
            wst = collections.defaultdict(collections.Counter)
            wdet = collections.defaultdict(blank)
            rv = collections.Counter()

            for uid, teams in by_uid.items():
                bkt = bucket_of(rec_by_uid.get(uid) or {})
                den_bucket.setdefault(sk, collections.Counter())[bkt] += 1
                loc = {}   # ci -> this player's usage, merged over every lineup of the season
                wl = {}    # wi -> this player's usage of that wheel
                for t in teams:
                    members = t.get('members') or []
                    pairs = []
                    for m in members:
                        ck = char_key(m)
                        if not ck:
                            continue
                        info = aw_pool.get(norm(m.get('canonicalName') or m.get('name')), {})
                        ci = idx_of(chars, char_idx, ck, [
                            ck, m.get('canonicalName') or m.get('name') or ck,
                            info.get('zh') or m.get('canonicalName') or ck,
                            info.get('img') or '', m.get('realm') or '', m.get('role') or ''])
                        pairs.append((ci, m))
                    if not pairs:
                        continue
                    combo = tuple(sorted({ci for ci, _ in pairs}))
                    # raw creations of this lineup: drop the Rusted Key and the season rings (rings are shown per season)
                    raw_creas, seen_c = [], set()
                    for c in t.get('creations') or []:
                        nm = c.get('name')
                        if not nm:
                            continue
                        clean = nm.replace('"', '').strip()
                        if clean in RING_NAMES:
                            rv[clean] += 1
                            continue
                        if norm(clean) in SKIP_CREATIONS:
                            continue
                        key = str(c.get('id') or nm)
                        if key in seen_c:
                            continue
                        seen_c.add(key)
                        base = clean.rstrip('+').strip()
                        info = relic_pool.get(norm(base))
                        zh = relic_zh_by_id.get(key) or (info or {}).get('zh') or base
                        if clean.endswith('+') and not zh.endswith('+'):
                            zh += '+'
                        raw_creas.append((key, nm, clean, zh, (info or {}).get('img') or ''))
                    # the wheel tab has no single owning Awakener: it drops every Dimensional Image
                    creas_no_dim = [idx_of(creas, crea_idx, key, [key, nm, zh, img]) for key, nm, clean, zh, img in raw_creas
                                    if not clean.lower().startswith(DIMENSIONAL)]
                    token = t.get('token') or {}
                    ti = None
                    if token.get('name'):
                        key = str(token.get('id') or token.get('name'))
                        info = posse_pool.get(norm(token.get('name')))
                        ti = idx_of(tokens, token_idx, key, [key, token.get('name'), (info or {}).get('zh') or token.get('name'), (info or {}).get('img') or ''])
                    team_wheels, team_covs = [], []
                    for ci, m in pairs:
                        e = loc.get(ci)
                        if e is None:
                            e = loc[ci] = {'a': set(), 'w': set(), 'c': set(), 't': set(), 'r': set(),
                                           'own': 0, 'as': 0, 'pot': 0}
                        if m.get('borrowed'):
                            e['as'] = 1
                        else:
                            e['own'] = 1
                        e['pot'] = max(e['pot'], m.get('potencyLevel') or 0)
                        e['a'].add(combo)
                        for w in m.get('wheels') or []:
                            nm = w.get('name')
                            if not nm:
                                continue
                            key = str(w.get('id') or nm)
                            info = wheel_pool.get(WHEEL_ALIAS.get(norm(nm), norm(nm)))
                            wi = idx_of(wheels, wheel_idx, key, [key, nm, (info or {}).get('zh') or nm, (info or {}).get('img') or ''])
                            e['w'].add(wi)
                            if wi not in team_wheels:
                                team_wheels.append(wi)
                            x = wl.get(wi)
                            if x is None:
                                x = wl[wi] = {'st': 0, 'a': set(), 'w': set(), 'c': set(), 't': set(), 'r': set(), 'as': 0}
                            x['st'] = max(x['st'], w.get('level') or 0)
                            x['a'].add(ci)
                            if m.get('borrowed'):
                                x['as'] = 1
                        for v in m.get('covenants') or []:
                            nm = v.get('name')
                            if not nm:
                                continue
                            key = str(v.get('id') or nm)
                            info = cov_pool.get(norm(nm))
                            vi = idx_of(covs, cov_idx, key, [key, nm, (info or {}).get('zh') or nm, (info or {}).get('img') or ''])
                            e['c'].add(vi)
                            if vi not in team_covs:
                                team_covs.append(vi)
                        if ti is not None:
                            e['t'].add(ti)
                        # only this Awakener's own Dimensional Image counts as a creation of its lineups
                        own = {norm(chars[ci][1]), norm(m.get('canonicalName') or m.get('name'))}
                        for key, nm, clean, zh, img in raw_creas:
                            if clean.lower().startswith(DIMENSIONAL):
                                who = clean.split(':', 1)[1].strip() if ':' in clean else ''
                                if norm(who) not in own:
                                    continue
                            e['r'].add(idx_of(creas, crea_idx, key, [key, nm, zh, img]))
                    for wi in team_wheels:
                        x = wl[wi]
                        x['w'] |= {o for o in team_wheels if o != wi}
                        x['c'] |= set(team_covs)
                        if ti is not None:
                            x['t'].add(ti)
                        x['r'] |= set(creas_no_dim)
                # merge this player into the season totals: one count per player, not per lineup row
                for ci, e in loc.items():
                    cc[ci] += 1
                    cb[ci][bkt] += 1
                    if e['as']:
                        ca[ci] += 1
                        cab[ci][bkt] += 1
                    pot[ci][e['pot']] += 1
                    d = det[ci]
                    for k, col in (('a', 'a'), ('w', 'w'), ('c', 'c'), ('t', 't'), ('r', 'r')):
                        for item in e[k]:
                            d[col][item] += 1
                for wi, x in wl.items():
                    wc[wi] += 1
                    wb[wi][bkt] += 1
                    if x['as']:
                        wa[wi] += 1
                        wab[wi][bkt] += 1
                    wst[wi][x['st']] += 1
                    d = wdet[wi]
                    for k in ('a', 'w', 'c', 't', 'r'):
                        for item in x[k]:
                            d[k][item] += 1

            char_rows[sk] = cc
            char_bucket[sk] = cb
            char_asst_bucket[sk] = cab
            char_asst[sk] = ca
            char_pot[sk] = pot
            char_det[sk] = det
            wheel_rows[sk] = wc
            wheel_bucket[sk] = wb
            wheel_asst_bucket[sk] = wab
            wheel_asst[sk] = wa
            wheel_stack[sk] = wst
            wheel_det[sk] = wdet
            if scope == 'all':
                ring_votes[season] = rv
            print(f'season {season} [{scope}]: {len(by_uid)} players / {len(cc)} awakeners / {len(wc)} wheels')

    # ---- payload helpers -------------------------------------------------
    def pack_detail(det_season, mapping):
        out = {}
        for key, d in det_season.items():
            packed = {}
            for k in ('w', 'c', 't', 'r'):
                top = d[k].most_common(10)
                if top:
                    packed[k] = [[i, n] for i, n in top]
            combos = d['a'].most_common(10)
            if combos:
                if isinstance(combos[0][0], tuple):
                    packed['a'] = [[n, list(c)] for c, n in combos]      # full lineups
                else:
                    packed['a'] = [[i, n] for i, n in combos]            # single entity (wheel tab: carriers)
            if packed:
                out[mapping(key)] = packed
        return out

    def build(scope):
        # ---- awakeners ---------------------------------------------------
        aw_n = [[] for _ in chars]
        aw_s = [[] for _ in chars]
        aw_p = [[] for _ in chars]
        aw_e = [[0] * 16 for _ in chars]
        aw_d = [[] for _ in chars]
        aw_nb = [[] for _ in chars]
        aw_ab = [[] for _ in chars]
        for season in seasons:
            sk = (season, scope)
            cc = char_rows.get(sk) or collections.Counter()
            asst = char_asst.get(sk) or collections.Counter()
            pot = char_pot.get(sk) or {}
            det = char_det.get(sk) or {}
            order = sorted(cc.items(), key=lambda kv: (-kv[1], kv[0]))
            rank = {ci: i + 1 for i, (ci, _) in enumerate(order)}
            for ci in range(len(chars)):
                aw_n[ci].append(cc.get(ci, 0))
                aw_nb[ci].append(flat_bucket((char_bucket.get(sk) or {}).get(ci) or {}))
                aw_ab[ci].append(flat_bucket((char_asst_bucket.get(sk) or {}).get(ci) or {}))
                aw_s[ci].append(asst.get(ci, 0))
                aw_p[ci].append(rank.get(ci) or None)
                for lv, n in (pot.get(ci) or {}).items():
                    if 0 <= lv < 16:
                        aw_e[ci][lv] += n
                entry = det.get(ci)
                aw_d[ci].append(pack_detail({ci: entry}, lambda x: x).get(ci, {}) if entry else {})
        # a character only exists from the season it first shows up in: earlier seasons are left out of
        # its total rate and its rank, so a late release is not penalised by the seasons before it
        aw_b = [next((i for i, v in enumerate(aw_n[ci]) if v), 0) for ci in range(len(chars))]

        aw_payload = {
            'v': 2,
            'kind': 'awakener',
            'scope': scope,
            'generatedAt': man.get('updatedAt'),
            'seasons': [],
            'chars': chars,
            'rows': [],
        }
        aw_payload['db'] = [flat_bucket(den_bucket.get((s, scope)) or {}) for s in seasons]
        for season in seasons:
            ring = ring_by_season.get(season)
            if not ring:
                votes = ring_votes.get(season)
                if votes:
                    ring = RING_REALM.get(votes.most_common(1)[0][0])
            realm = str(ring).upper() if ring else ''
            aw_payload['seasons'].append({
                'id': season,
                'zh': f'第{season}期',
                'en': f'S{season}',
                'period': period_by_season.get(season),
                'ring': realm,
                'ringZh': RING_ZH.get(realm, '无戒指（早期）') if realm else '无戒指（早期）',
                'ringEn': RING_EN.get(realm, 'No ring') if realm else 'No ring',
                'players': season_players.get((season, scope)) or 0,
            })
        for ci in range(len(chars)):
            if not any(aw_n[ci]):
                continue
            aw_payload['rows'].append({'i': ci, 'b': aw_b[ci], 'n': aw_n[ci], 'as': aw_s[ci],
                                       'p': aw_p[ci], 'e': aw_e[ci], 'd': aw_d[ci],
                                       'nb': aw_nb[ci], 'ab': aw_ab[ci]})

        # ---- wheels ------------------------------------------------------
        wh_n = [[] for _ in wheels]
        wh_s = [[] for _ in wheels]
        wh_p = [[] for _ in wheels]
        wh_e = [[0] * 16 for _ in wheels]
        wh_d = [[] for _ in wheels]
        wh_nb = [[] for _ in wheels]
        wh_ab = [[] for _ in wheels]
        for season in seasons:
            sk = (season, scope)
            wc = wheel_rows.get(sk) or collections.Counter()
            asst = wheel_asst.get(sk) or collections.Counter()
            st = wheel_stack.get(sk) or {}
            det = wheel_det.get(sk) or {}
            order = sorted(wc.items(), key=lambda kv: (-kv[1], kv[0]))
            rank = {wi: i + 1 for i, (wi, _) in enumerate(order)}
            for wi in range(len(wheels)):
                wh_n[wi].append(wc.get(wi, 0))
                wh_nb[wi].append(flat_bucket((wheel_bucket.get(sk) or {}).get(wi) or {}))
                wh_ab[wi].append(flat_bucket((wheel_asst_bucket.get(sk) or {}).get(wi) or {}))
                wh_s[wi].append(asst.get(wi, 0))
                wh_p[wi].append(rank.get(wi) or None)
                for lv, n in (st.get(wi) or {}).items():
                    if 0 <= lv < 16:
                        wh_e[wi][lv] += n
                entry = det.get(wi)
                wh_d[wi].append(pack_detail({wi: entry}, lambda x: x).get(wi, {}) if entry else {})
        wh_b = [next((i for i, v in enumerate(wh_n[wi]) if v), 0) for wi in range(len(wheels))]

        wh_payload = {
            'v': 2,
            'kind': 'wheel',
            'scope': scope,
            'generatedAt': man.get('updatedAt'),
            'seasons': aw_payload['seasons'],
            'chars': chars,
            'wheels': wheels,
            'covs': covs,
            'tokens': tokens,
            'creas': creas,
            'rows': [],
        }
        for wi in range(len(wheels)):
            if not any(wh_n[wi]):
                continue
            wh_payload['rows'].append({'i': wi, 'b': wh_b[wi], 'n': wh_n[wi], 'as': wh_s[wi],
                                       'p': wh_p[wi], 'e': wh_e[wi], 'd': wh_d[wi],
                                       'nb': wh_nb[wi], 'ab': wh_ab[wi]})

        wh_payload['db'] = [flat_bucket(den_bucket.get((s, scope)) or {}) for s in seasons]
        # the awakener payload needs the gear pools too (expansion shows wheels/covenants/tokens/creations)
        aw_payload['wheels'] = wheels
        aw_payload['covs'] = covs
        aw_payload['tokens'] = tokens
        aw_payload['creas'] = creas
        return aw_payload, wh_payload

    OUT.mkdir(parents=True, exist_ok=True)
    for scope in SCOPES:
        aw_payload, wh_payload = build(scope)
        if not aw_payload['rows'] and not wh_payload['rows']:
            print(f'scope {scope}: no data, skipped')
            continue
        suffix = '' if scope == 'all' else '-' + scope
        for name, payload in (('aw', aw_payload), ('wheel', wh_payload)):
            dest = OUT / f'{name}{suffix}.json'
            dest.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
            print(f'{dest.name}: {len(payload["rows"])} rows, {dest.stat().st_size:,} bytes')


if __name__ == '__main__':
    main()
