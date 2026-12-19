#!/usr/bin/env python3
"""Build data/morimens/game/tier-rings.json + assets/morimens/rings/*.webp: the
「好感度戒指」(AwakerRing / affinity ring) entries for the custom tier list (T 表).

Source data is the runtime-decrypted 1.0.43 config (Item / Mail / AwakerFavorability):
  ring_table.json — 64 joined rows: ring_id, code, ring_name, ring_desc, awaker,
                     mail_id, mail_name, mail_desc, sender, quality, sort
  AwakerFavorability.json — used to read the favorability level that unlocks each mail (Lv.20)
Icons: artres/icon/ring/icon_ring_<code>.png extracted from 1.0.43 -> WebP q85 (256x256).
English owner names: SKeyDB records awakeners (ingameId -> name); O01EX is stored as O01EX01,
new 1.0.43 forms (D03EX) have no SKeyDB record yet and fall back to the Chinese name.
Ring / mail prose has no official English text in the decrypted CN config, so `en` is only the
owner + code label and the description / mail stay in Chinese.

Mail text is display-ready: game runtime variables are expanded
  %player% -> 守密人, %heorshe% -> TA, %sirormadam% -> 先生/女士  (5 occurrences in 3 mails).

Usage:
  python scripts/build_tier_rings.py <ring_table.json> <ring_icons_dir>
"""
import io
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT_JSON = ROOT / 'data/morimens/game/tier-rings.json'
OUT_ICONS = ROOT / 'assets/morimens/rings'
AWAKENER_RECORDS = ROOT / 'data/morimens/skeydb/public-v3/records/awakeners'

SORT_FAM = {'B': 0, 'C': 1, 'D': 2, 'O': 3}

# SKeyDB ingameId differences
CODE_ALIAS = {'O01EX': 'O01EX01'}
# 按站主要求不收录：暮星·汀克特（D03EX 咫尺光年）的戒指
EXCLUDED_CODES = {'D03EX'}

PLACEHOLDERS = (
    ('%player%', '守密人'),
    ('%heorshe%', 'TA'),
    ('%sirormadam%', '先生/女士'),
)


def sort_key(code):
    m = re.match(r'^([A-Z]+)(\d+)(EX)?$', code)
    if not m:
        raise ValueError('unexpected ring code: %r' % code)
    return (SORT_FAM[m.group(1)], int(m.group(2)), 1 if m.group(3) else 0)


def expand_vars(text):
    for src, dst in PLACEHOLDERS:
        text = text.replace(src, dst)
    return text


def load_awaker_en():
    names = {}
    if AWAKENER_RECORDS.is_dir():
        for f in AWAKENER_RECORDS.glob('*.json'):
            d = json.loads(f.read_text(encoding='utf-8'))
            if d.get('ingameId'):
                names[str(d['ingameId'])] = str(d.get('name') or '').strip()
    return names


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        raise SystemExit(2)
    table_path = Path(sys.argv[1])
    icon_dir = Path(sys.argv[2])
    rows = json.loads(table_path.read_text(encoding='utf-8'))
    fav = json.loads((table_path.parent / 'AwakerFavorability.json').read_text(encoding='utf-8'))

    mail2lv = {}
    for fk, fv in fav.items():
        for e in fv.get('data_list', []):
            if e.get('Mail'):
                mail2lv[str(e['Mail'])] = e.get('AwakerFavorabilityLevel')

    awaker_en = load_awaker_en()
    OUT_ICONS.mkdir(parents=True, exist_ok=True)

    rows.sort(key=lambda r: sort_key(r['code']))
    rings = []
    written = 0
    for code in sorted(EXCLUDED_CODES):
        stale = OUT_ICONS / ('Icon_Ring_%s.webp' % code)
        if stale.exists():
            stale.unlink()
            print('removed excluded icon:', stale.name)
    for r in rows:
        code = r['code']
        if code in EXCLUDED_CODES:
            continue
        src = icon_dir / ('Icon_Ring_%s.png' % code)
        if not src.exists():
            raise SystemExit('missing icon: %s' % src)
        im = Image.open(src)
        if im.mode not in ('RGBA', 'RGB'):
            im = im.convert('RGBA')
        buf = io.BytesIO()
        im.save(buf, 'WEBP', quality=85, method=5)
        dst = OUT_ICONS / ('Icon_Ring_%s.webp' % code)
        old = dst.read_bytes() if dst.exists() else None
        data = buf.getvalue()
        if old != data:
            dst.write_bytes(data)
            written += 1

        mid = str(r['mail_id'])
        lv = mail2lv.get(mid)
        if lv is None:
            raise SystemExit('mail %s has no AwakerFavorability level' % mid)
        owner_en = awaker_en.get(CODE_ALIAS.get(code, code), '')
        mail = expand_vars(str(r['mail_desc']))
        desc = expand_vars(str(r['ring_desc']))
        rings.append({
            'id': 'ring-%s' % r['ring_id'],
            'code': code,
            'zh': r['ring_name'],
            'en': '%s · %s' % (owner_en or r['awaker'], code),
            'img': 'assets/morimens/rings/Icon_Ring_%s.webp' % code,
            't': ['fam:%s' % code[0]],
            'awaker': r['awaker'],
            'awakerEn': owner_en,
            'ringId': int(r['ring_id']),
            'mailId': int(mid),
            'mailName': r['mail_name'],
            'mailSender': r.get('sender', ''),
            'lv': int(lv),
            'desc': desc,
            'mail': mail,
        })

    payload = {
        'version': 1,
        'source': 'Morimens 1.0.43 runtime-decrypted config: Item (Memento/AwakerRing) + Mail + AwakerFavorability '
                  '(favorability Lv.20 unlocks the ring mail) -> ring_table.json; icons: artres/icon/ring/icon_ring_*.png -> WebP q85',
        'generatedAt': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'rings': rings,
    }
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    # sanity checks
    expected = sum(1 for r in rows if r['code'] not in EXCLUDED_CODES)
    assert len(rings) == expected, (len(rings), expected)
    assert len({x['id'] for x in rings}) == expected
    assert len({x['code'] for x in rings}) == expected
    assert all(x['mail'] for x in rings)
    total_icon = sum((OUT_ICONS / ('Icon_Ring_%s.webp' % x['code'])).stat().st_size for x in rings)
    print('rings=%d  json=%.1f KB  icons=%d (%.2f MB, %d rewritten)' % (
        len(rings), OUT_JSON.stat().st_size / 1024, len(rings), total_icon / 1048576, written))


if __name__ == '__main__':
    main()
