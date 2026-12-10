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

    char_rows = {}   # season -> Counter(charIdx)
    char_pot = {}    # season -> {charIdx: Counter(potency)}
    char_det = {}    # season -> {charIdx: {a,w,c,t,r}}
    wheel_rows = {}
    wheel_stack = {}
    wheel_det = {}
    season_teams = {}
    season_samples = {}
    ring_votes = {}

    for si, season in enumerate(seasons):
        idx, doc = load_records(FOLDERS[season])
        rows = flatten(doc.get('records') or [])
        season_teams[season] = len(rows)
        season_samples[season] = int(idx.get('recordCount') or 0)
        cc = collections.Counter()
        pot = collections.defaultdict(collections.Counter)
        det = collections.defaultdict(lambda: {'a': collections.Counter(), 'w': collections.Counter(),
                                               'c': collections.Counter(), 't': collections.Counter(),
                                               'r': collections.Counter()})
        wc = collections.Counter()
        wst = collections.defaultdict(collections.Counter)
        wdet = collections.defaultdict(lambda: {'a': collections.Counter(), 'w': collections.Counter(),
                                                'c': collections.Counter(), 't': collections.Counter(),
                                                'r': collections.Counter()})
        rv = collections.Counter()
        for t in rows:
            members = t.get('members') or []
            ids = []
            for m in members:
                ck = char_key(m)
                if not ck:
                    continue
                info = aw_pool.get(norm(m.get('canonicalName') or m.get('name')), {})
                ci = idx_of(chars, char_idx, ck, [
                    ck, m.get('canonicalName') or m.get('name') or ck,
                    info.get('zh') or m.get('canonicalName') or ck,
                    info.get('img') or '', m.get('realm') or '', m.get('role') or ''])
                ids.append(ci)
            if not ids:
                continue
            combo = tuple(sorted(set(ids)))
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
                zh = (info or {}).get('zh') or base
                if clean.endswith('+'):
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
            # wheels / covenants of this lineup (team level, once each)
            team_wheels, team_covs = [], []
            seen_w, seen_v = set(), set()
            for m in members:
                ck = char_key(m)
                ci = char_idx.get(ck)
                if ci is None:
                    continue
                cc[ci] += 1
                pot[ci][m.get('potencyLevel') or 0] += 1
                my_w, my_v = [], []
                for w in m.get('wheels') or []:
                    nm = w.get('name')
                    if not nm:
                        continue
                    key = str(w.get('id') or nm)
                    info = wheel_pool.get(WHEEL_ALIAS.get(norm(nm), norm(nm)))
                    wi = idx_of(wheels, wheel_idx, key, [key, nm, (info or {}).get('zh') or nm, (info or {}).get('img') or ''])
                    my_w.append(wi)
                    if wi not in seen_w:
                        seen_w.add(wi)
                        team_wheels.append(wi)
                        wc[wi] += 1
                        wst[wi][w.get('level') or 0] += 1
                for v in m.get('covenants') or []:
                    nm = v.get('name')
                    if not nm:
                        continue
                    key = str(v.get('id') or nm)
                    info = cov_pool.get(norm(nm))
                    vi = idx_of(covs, cov_idx, key, [key, nm, (info or {}).get('zh') or nm, (info or {}).get('img') or ''])
                    my_v.append(vi)
                    if vi not in seen_v:
                        seen_v.add(vi)
                        team_covs.append(vi)
                d = det[ci]
                d['a'][combo] += 1
                for wi in my_w:
                    d['w'][wi] += 1
                for vi in my_v:
                    d['c'][vi] += 1
                if ti is not None:
                    d['t'][ti] += 1
                # only this Awakener's own Dimensional Image counts as a creation of its lineups
                own = {norm(chars[ci][1]), norm(m.get('canonicalName') or m.get('name'))}
                for key, nm, clean, zh, img in raw_creas:
                    if clean.lower().startswith(DIMENSIONAL):
                        who = clean.split(':', 1)[1].strip() if ':' in clean else ''
                        if norm(who) not in own:
                            continue
                    d['r'][idx_of(creas, crea_idx, key, [key, nm, zh, img])] += 1
            for wi in team_wheels:
                d = wdet[wi]
                for ci in combo:
                    d['a'][ci] += 1
                for oj in team_wheels:
                    if oj != wi:
                        d['w'][oj] += 1
                for vi in team_covs:
                    d['c'][vi] += 1
                if ti is not None:
                    d['t'][ti] += 1
                for cri in creas_no_dim:
                    d['r'][cri] += 1
        char_rows[season] = cc
        char_pot[season] = pot
        char_det[season] = det
        wheel_rows[season] = wc
        wheel_stack[season] = wst
        wheel_det[season] = wdet
        ring_votes[season] = rv
        print(f'season {season}: {len(rows)} lineup rows, {len(cc)} awakeners, {len(wc)} wheels')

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

    # ---- awakeners -------------------------------------------------------
    aw_n = [[] for _ in chars]
    aw_p = [[] for _ in chars]
    aw_e = [[0] * 16 for _ in chars]
    aw_d = [[] for _ in chars]
    for season in seasons:
        cc = char_rows[season]
        order = sorted(cc.items(), key=lambda kv: (-kv[1], kv[0]))
        rank = {ci: i + 1 for i, (ci, _) in enumerate(order)}
        for ci in range(len(chars)):
            aw_n[ci].append(cc.get(ci, 0))
            aw_p[ci].append(rank.get(ci) or None)
            for lv, n in (char_pot[season].get(ci) or {}).items():
                if 0 <= lv < 16:
                    aw_e[ci][lv] += n
            aw_d[ci].append(pack_detail({ci: char_det[season][ci]}, lambda x: x).get(ci, {}))

    aw_payload = {
        'v': 1,
        'kind': 'awakener',
        'generatedAt': man.get('updatedAt'),
        'seasons': [],
        'chars': chars,
        'rows': [],
    }
    for si, season in enumerate(seasons):
        ring = ring_by_season.get(season)
        if not ring:
            votes = ring_votes[season]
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
            'teams': season_teams[season],
            'players': season_samples.get(season) or 0,
        })
    for ci in range(len(chars)):
        if not any(aw_n[ci]):
            continue
        aw_payload['rows'].append({'i': ci, 'n': aw_n[ci], 'p': aw_p[ci], 'e': aw_e[ci], 'd': aw_d[ci]})

    # ---- wheels ----------------------------------------------------------
    wh_n = [[] for _ in wheels]
    wh_p = [[] for _ in wheels]
    wh_e = [[0] * 16 for _ in wheels]
    wh_d = [[] for _ in wheels]
    for season in seasons:
        wc = wheel_rows[season]
        order = sorted(wc.items(), key=lambda kv: (-kv[1], kv[0]))
        rank = {wi: i + 1 for i, (wi, _) in enumerate(order)}
        for wi in range(len(wheels)):
            wh_n[wi].append(wc.get(wi, 0))
            wh_p[wi].append(rank.get(wi) or None)
            for lv, n in (wheel_stack[season].get(wi) or {}).items():
                if 0 <= lv < 16:
                    wh_e[wi][lv] += n
            wh_d[wi].append(pack_detail({wi: wheel_det[season][wi]}, lambda x: x).get(wi, {}))

    wh_payload = {
        'v': 1,
        'kind': 'wheel',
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
        wh_payload['rows'].append({'i': wi, 'n': wh_n[wi], 'p': wh_p[wi], 'e': wh_e[wi], 'd': wh_d[wi]})

    # the awakener payload needs the gear pools too (expansion shows wheels/covenants/tokens/creations)
    aw_payload['wheels'] = wheels
    aw_payload['covs'] = covs
    aw_payload['tokens'] = tokens
    aw_payload['creas'] = creas

    OUT.mkdir(parents=True, exist_ok=True)
    for name, payload in (('aw', aw_payload), ('wheel', wh_payload)):
        dest = OUT / f'{name}.json'
        dest.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
        print(f'{dest}: {len(payload["rows"])} rows, {dest.stat().st_size:,} bytes')


if __name__ == '__main__':
    main()
