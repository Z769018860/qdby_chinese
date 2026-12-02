#!/usr/bin/env python3
"""Build data/morimens/game/tier-relicsets.json: the "造物套装" (Creation set) entries for the custom tier list.

English names / 3-piece & 6-piece effects come from SKeyDB `public-v3/indexes/relic-sets.json`.
There is no official Chinese source for creation-set effects (the BIAVGit localization sheet only carries
`RelicConfig_` / `TrinketSuitEffect_`), so the Chinese text below is a community translation written against the
2.7.0 wording (次主动伤害 / 最终伤害 / 号令).  Keep `SET_ZH` in sync when SKeyDB adds a set.

Usage: py scripts/build_tier_relicsets.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/morimens/skeydb/public-v3/indexes/relic-sets.json'
RECORDS = ROOT / 'data/morimens/skeydb/public-v3/records/relics'
POOL = ROOT / 'data/morimens/game/tier-pool.json'
DEST = ROOT / 'data/morimens/game/tier-relicsets.json'

# id -> (中文名, [3 件套中文, 6 件套中文])
SET_ZH = {
    'relic-set-origin': ('起源', [
        '手牌上限 +1。回合开始时，33% 概率将 1 张「洞悉」加入手牌。',
        '手牌上限 +3。回合开始时，将 1 张「洞悉」加入手牌。']),
    'relic-set-dominion-damage': ('主宰·伤害', [
        '伤害强效 +35%。',
        '伤害强效 +100%。']),
    'relic-set-potential': ('潜能', [
        '每场战斗中首次使用「银钥觉醒」后，将 1 张「银钥曦光」置入手中。',
        '每场战斗中前 3 次使用「银钥觉醒」后，将 1 张「银钥曦光」置入手中。']),
    'relic-set-dominion-rouse': ('主宰·鼓舞', [
        '每场战斗首次使用「灵知觉醒」时，使对应唤醒体本回合的下一次「号令」获得「飞升」。',
        '每场战斗前 3 次使用「灵知觉醒」时，使对应唤醒体本回合的下一次「号令」获得「飞升」。']),
    'relic-set-execution': ('处决', [
        '回合开始时，获得 [Arg1] 点力量。',
        '回合开始时，获得 [Arg1] 点力量。']),
    'relic-set-corrosion': ('侵蚀', [
        '所有唤醒体与造物造成的固定中毒提高 10%，并可施加相当于造成的主动伤害与固定伤害 2% 的中毒。',
        '所有唤醒体与造物造成的固定中毒提高 30%，并可施加相当于造成的主动伤害与固定伤害 6% 的中毒。']),
    'relic-set-insight': ('洞见', [
        '所有唤醒体与造物获得的固定反击提高 10%，并可获得相当于造成的主动伤害与固定伤害 1% 的反击。',
        '所有唤醒体与造物获得的固定反击提高 30%，并可获得相当于造成的主动伤害与固定伤害 3% 的反击。']),
    'relic-set-apoptosis': ('凋亡', [
        '所有唤醒体造成的最终伤害提高 10%。',
        '所有唤醒体造成的最终伤害提高 30%。']),
    'relic-set-blood-sacrifice': ('血祭', [
        '回合开始后，狂气最低的唤醒体获得 15 点狂气。',
        '回合开始后，狂气最低的唤醒体获得 50 点狂气。']),
    'relic-set-argent': ('银白', [
        '每回合首次释放的钥令有 33% 概率额外生效 1 次。',
        '每回合首次释放的钥令额外生效 1 次。']),
    'relic-set-overflow': ('溢出', ['界域精通 +100。', '界域精通 +300。']),
    'relic-set-confluence': ('汇流', ['界域精通 +100。', '界域精通 +300。']),
    'relic-set-intertwine': ('交织', ['界域精通 +100。', '界域精通 +300。']),
    'relic-set-ultra': ('超维', [
        '进入「超维回合」后，你打出的下一张指令卡生效两次。',
        '进入「超维回合」后，你打出的下 3 张指令卡各生效两次。']),
    'relic-set-caro': ('血肉', [
        '每回合前 2 次触发「吞噬」时，返还 15% 上限的「胚胎融合」。',
        '每回合前 2 次触发「吞噬」时，返还 50% 上限的「胚胎融合」。']),
    'relic-set-aequor': ('深海', [
        '所有唤醒体造成的触腕伤害提高 10%。回合开始时，获得 2 层触腕。',
        '所有唤醒体造成的触腕伤害提高 30%。回合开始时，获得 6 层触腕。']),
}


def members_by_set() -> dict:
    """set id -> [ {id, zh, en, img, p} ] from each relic record's variants[].setMemberships[]."""
    pool = {it['id']: it for it in json.loads(POOL.read_text(encoding='utf-8'))['kinds']['relic']}
    # 2.7.0 新增造物在 SKeyDB 池里没有中文名，用回放造物表按英文名兜底
    zh_by_en = {}
    try:
        for v in json.loads((ROOT / 'data/morimens/replay-relics.json').read_text(encoding='utf-8'))['relics'].values():
            if v.get('en') and v.get('zh'):
                zh_by_en[v['en']] = v['zh']
    except Exception:
        pass
    out: dict = {}
    for f in sorted(RECORDS.glob('*.json')):
        d = json.loads(f.read_text(encoding='utf-8'))
        rid = d.get('id')
        p = pool.get(rid)
        if not p:
            continue
        nm_zh = p.get('zh') or zh_by_en.get(p.get('en') or '', '')
        seen = set()
        for v in d.get('variants') or []:
            for m in v.get('setMemberships') or []:
                sid = m.get('setId')
                if not sid or sid in seen:
                    continue
                seen.add(sid)
                out.setdefault(sid, []).append({
                    'id': rid,
                    'zh': nm_zh,
                    'en': p.get('en') or '',
                    'img': p.get('img') or '',
                    'p': m.get('points') or 0,
                })
    for sid, rows in out.items():
        rows.sort(key=lambda x: (-(x.get('p') or 0), x.get('id') or ''))
    return out


def main() -> int:
    src = json.loads(SRC.read_text(encoding='utf-8'))['sets']
    members = members_by_set()
    out = []
    for sid, s in sorted(src.items(), key=lambda kv: kv[1]['sortOrder']):
        zh_name, zh_texts = SET_ZH.get(sid, (s['name'], []))
        bonuses = []
        for i, b in enumerate(s['bonuses']):
            bonuses.append({
                'p': b['points'],
                'en': b['descriptionTemplate'],
                'zh': zh_texts[i] if i < len(zh_texts) else '',
            })
        out.append({'id': sid, 'en': s['name'], 'zh': zh_name, 'sort': s['sortOrder'],
                    'b': bonuses, 'm': members.get(sid, [])})
    doc = {
        'version': 2,
        'source': 'SKeyDB public-v3 indexes/relic-sets.json (en + members from records/relics setMemberships); zh = community translation, 2.7.0 wording',
        'sets': out,
    }
    DEST.parent.mkdir(parents=True, exist_ok=True)
    DEST.write_text(json.dumps(doc, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
    missing = [s['id'] for s in out if not all(b['zh'] for b in s['b'])]
    empty = [s['id'] for s in out if not s['m']]
    print(f'{DEST}: {len(out)} sets, {sum(len(s["m"]) for s in out)} members, '
          f'missing zh: {missing or "none"}, sets without members: {empty or "none"}, {DEST.stat().st_size:,} bytes')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
