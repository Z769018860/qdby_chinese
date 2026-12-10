"""Decode a morimens usage dataset (gzip-base64-chunked v1 / v2) into plain records.

Mirrors morimens-dtide-loader.js: concatenate every chunk's base64 text, base64-decode,
gunzip, then expand the table layout of v2 into the same record objects v1 already carries.
Used by scripts/build_appearance_rates.py.
"""
import base64, gzip, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_raw(folder):
    d = ROOT / 'data/morimens/eremora/usage' / folder
    idx = json.loads((d / 'index.json').read_text(encoding='utf-8'))
    text = ''
    for rel in idx['chunks']:
        text += (ROOT / rel).read_text(encoding='utf-8').strip()
    payload = gzip.decompress(base64.b64decode(text))
    return idx, json.loads(payload)


def expand_v2(decoded):
    pool = decoded.get('pool') or []
    f = decoded.get('f') or {}
    S = lambda i: None if i is None or i < 0 else pool[i]
    chars = decoded.get('chars') or []
    wheels = decoded.get('wheels') or []
    covs = decoded.get('covs') or []
    creas = decoded.get('creas') or []
    tokens = decoded.get('tokens') or []
    stages = decoded.get('stages') or []
    wave_keys = decoded.get('waveKeys') or []
    tc = decoded.get('trinketConst') or None
    enl = decoded.get('enl') or None
    pad = decoded.get('urlPad') or None
    src = decoded.get('src')

    def unpack_trinkets(pieces):
        if not tc or not isinstance(pieces, list):
            return pieces
        return [{'id': p[0], 'name': S(p[1]), 'image': tc.get('image'), 'rarity': S(tc.get('rarity')),
                 'slot': p[2], 'level': p[3], 'suitId': p[4], 'bound': tc.get('bound') == 1} for p in pieces]

    records = []
    for row in decoded.get('recs') or []:
        slot = 5
        uid = S(row[2])
        current_score = row[3] if f.get('cs') else row[slot]
        if not f.get('cs'):
            slot += 1
        if f.get('url') and pad:
            url = pad[0] + uid + pad[1]
        else:
            url = S(row[slot]); slot += 1
        transport = src if f.get('src') else S(row[slot])
        waves = []
        for w in row[4] or []:
            wk = wave_keys[w[0]] if w[0] < len(wave_keys) else []
            teams = []
            for t in w[1] or []:
                st = stages[t[0]] if t[0] is not None and t[0] < len(stages) else []
                token = None
                ti = t[4] if len(t) > 4 else None
                if ti is not None and ti >= 0:
                    tk = tokens[ti] if ti < len(tokens) else []
                    token = {'id': tk[0], 'name': S(tk[1])}
                members = []
                for m in t[6] or []:
                    ch = chars[m[0]] if m[0] is not None and m[0] < len(chars) else []
                    ms = 10
                    if f.get('canon'):
                        canonical = S(ch[1]) if len(ch) > 1 else None
                    else:
                        canonical = S(m[ms]); ms += 1
                    if f.get('enl') and enl:
                        tier = S(enl[0]); label = S(enl[1])
                    else:
                        e = m[ms] or []; ms += 1
                        tier = S(e[0]) if e else None
                        label = S(e[1]) if len(e) > 1 else None
                    member = {
                        'name': S(ch[1]) if len(ch) > 1 else None,
                        'canonicalName': canonical,
                        'ingameId': S(ch[2]) if len(ch) > 2 else None,
                        'realm': S(ch[3]) if len(ch) > 3 else None,
                        'role': S(ch[4]) if len(ch) > 4 else None,
                        'level': m[1], 'potencyLevel': m[2],
                        'wheels': [{'id': (wheels[x[0]][0] if x[0] < len(wheels) else None),
                                    'name': S(wheels[x[0]][1]) if x[0] < len(wheels) else None,
                                    'level': x[1]} for x in (m[7] or [])],
                        'covenants': [{'id': (covs[x[0]][0] if x[0] < len(covs) else None),
                                       'name': S(covs[x[0]][1]) if x[0] < len(covs) else None,
                                       'count': x[1]} for x in (m[8] or [])],
                        'borrowed': m[5] == 1 if len(m) > 5 else False,
                        'tid': ch[0] if ch else None,
                        'breakLevel': m[3] if len(m) > 3 else None,
                        'levelLimitIncreaseIdx': m[4] if len(m) > 4 else None,
                        'enlightTier': tier, 'enlightTierLabel': label,
                    }
                    if len(m) > 9 and m[9] is not None:
                        member['trinkets'] = unpack_trinkets(m[9])
                    members.append(member)
                teams.append({
                    'stageName': S(st[0]) if st else None,
                    'score': t[1], 'clearType': S(t[2]),
                    'battleUuid': S(t[3]), 'token': token,
                    'creations': [{'id': (creas[c][0] if c < len(creas) else None),
                                   'name': S(creas[c][1]) if c < len(creas) else None} for c in (t[5] or [])],
                    'members': members,
                    'difficulty': S(st[1]) if len(st) > 1 else None,
                    'difficultyLabel': S(st[2]) if len(st) > 2 else None,
                })
            waves.append({'wave': wk[0] if len(wk) > 0 else None,
                          'madness': wk[1] if len(wk) > 1 else None,
                          'stageGroupId': wk[2] if len(wk) > 2 else None,
                          'stageTid': wk[3] if len(wk) > 3 else None,
                          'teams': teams})
        records.append({'rank': row[0], 'player': S(row[1]), 'uid': uid, 'score': row[3],
                        'currentScore': current_score, 'url': url, 'seasonId': decoded.get('seasonId'),
                        'waves': waves, 'sourceTransport': transport})
    return {'seasonId': decoded.get('seasonId'), 'records': records}


def load_records(folder):
    idx, decoded = load_raw(folder)
    if idx.get('format') == 'gzip-base64-chunked-v1':
        return idx, {'seasonId': idx.get('seasonId'), 'records': decoded.get('records') or []}
    return idx, expand_v2(decoded)
