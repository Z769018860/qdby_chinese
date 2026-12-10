#!/usr/bin/env python3
"""Build per-player shards for the "recent player ranking" expand panel.

Opening a player used to download every season's lowspec file (6 files, ~6 MB
gzipped) just to pull out that one player's lineups. This script pre-buckets the
same data by uid so the panel needs a single small request instead.

Output
  data/morimens/eremora/recent/pl/b<NNN>.json   256 buckets, only non-empty ones
  data/morimens/eremora/recent/index.json       gains a "shard" block (version,
                                                bucket count, generation stamp)

Shard layout (arrays, not objects, to keep it small)
  {v, diffs:["C","B",...], aw:[[id,en,zh,img,perm]], names:[[en,zh]],
   players:{"<uid>":{"n":"name","s":{"75":{"r":[rank,score],
                                            "t":[[0,zone,diff,extra,score,keeper,[members],uuid]]}}}}}

aw / names are merged across every season inside the bucket and re-indexed, so a
shard carries each pool entry once instead of once per season.
"""
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RECENT = ROOT / 'data' / 'morimens' / 'eremora' / 'recent'
LOWSPEC = ROOT / 'data' / 'morimens' / 'eremora' / 'lowspec'
SHARD_DIR = RECENT / 'pl'
BUCKETS = 256
VERSION = 1


def main():
    idx_path = RECENT / 'index.json'
    if not idx_path.exists():
        print('missing recent/index.json', file=sys.stderr)
        return 1
    idx = json.loads(idx_path.read_text(encoding='utf-8'))
    seasons = idx.get('seasons') or []
    uids = [str(p[0]) for p in idx.get('players') or []]
    if not uids:
        print('no players in index.json', file=sys.stderr)
        return 1

    # ---- load every season, index its lineups by uid ----------------------
    docs = {}
    for s in seasons:
        key = str(s.get('key') or s.get('id'))
        path = LOWSPEC / f'{key}.json'
        if not path.exists():
            print(f'  season {key}: lowspec missing, skipped')
            continue
        d = json.loads(path.read_text(encoding='utf-8'))
        by_uid = {}
        for t in d['teams']:
            by_uid.setdefault(str(d['players'][t[0]][0]), []).append(t)
        docs[key] = {'d': d, 'by': by_uid}
        print(f'  season {key}: {len(by_uid)} players / {len(d["teams"])} lineups')

    if not docs:
        print('no lowspec files, nothing to do', file=sys.stderr)
        return 1

    # ---- bucket the players ----------------------------------------------
    buckets = {}
    for uid in uids:
        b = int(uid) % BUCKETS
        shard = buckets.get(b)
        if shard is None:
            shard = buckets[b] = {'aw': {}, 'awList': [], 'nm': {}, 'nmList': [], 'players': {}}

        def aw_index(entry):
            k = str(entry[0])
            i = shard['aw'].get(k)
            if i is None:
                i = shard['aw'][k] = len(shard['awList'])
                shard['awList'].append(list(entry))
            return i

        def nm_index(entry):
            k = str(entry[0])
            i = shard['nm'].get(k)
            if i is None:
                i = shard['nm'][k] = len(shard['nmList'])
                shard['nmList'].append(list(entry))
            return i

        entry = None
        for key, season in docs.items():
            teams = season['by'].get(uid)
            if not teams:
                continue
            d = season['d']
            prow = d['players'][teams[0][0]]
            if entry is None:
                entry = shard['players'][uid] = {'n': prow[1], 's': {}}
            out = []
            for t in teams:
                nt = list(t)
                nt[0] = 0                       # every lineup belongs to the single player in this file
                mem = []
                for m in t[6]:
                    nm = list(m)
                    nm[0] = aw_index(d['aw'][m[0]])
                    if nm[7]:
                        nm[7] = [[nm_index(d['names'][w[0]]), w[1], w[2]] for w in m[7]]
                    if nm[8]:
                        nm[8] = [[nm_index(d['names'][c[0]]), c[1]] for c in m[8]]
                    mem.append(nm)
                nt[6] = mem
                out.append(nt)
            entry['s'][key] = {'r': [prow[2], prow[3]], 't': out}

    # ---- write ------------------------------------------------------------
    SHARD_DIR.mkdir(parents=True, exist_ok=True)
    for old in SHARD_DIR.glob('b*.json'):
        old.unlink()

    diffs = next(iter(docs.values()))['d'].get('diffs') or []

    total = 0
    biggest = 0
    for b in sorted(buckets):
        shard = buckets[b]
        payload = {'v': VERSION, 'diffs': diffs, 'aw': shard['awList'], 'names': shard['nmList'],
                   'players': shard['players']}
        raw = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        (SHARD_DIR / f'b{b:03d}.json').write_bytes(raw)
        total += len(raw)
        biggest = max(biggest, len(raw))

    # the stamp is what the client appends as ?v=, so a rebuild busts the cache
    gen = datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')
    idx['shard'] = {'v': VERSION, 'buckets': BUCKETS, 'gen': gen, 'files': len(buckets)}
    idx_path.write_text(json.dumps(idx, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

    print(f'shards: {len(buckets)} files, {total/1048576:.1f} MB raw, largest {biggest/1024:.0f} KB, gen={gen}')
    print(f'index.json: {idx_path.stat().st_size/1024:.0f} KB')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
