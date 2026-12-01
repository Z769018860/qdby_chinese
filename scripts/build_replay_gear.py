"""Build data/morimens/replay-gear.json: id -> names/icons/effects for wheels and covenants.

Replay states only carry the equipped wheel's in-game id and the covenant's Chinese set name,
so the replay review page needs this small lookup. Sources (all already in the repo):
  * data/morimens/eremora/seasons/*.json  - wheel id/name/icon, covenant id/name/icon/set effects
  * data/morimens/game/glossary.json      - Chinese names (kind wheel / covenant)
"""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "morimens", "replay-gear.json")


def basename(url):
    return re.sub(r"\.[a-z0-9]+$", "", str(url or "").split("/")[-1], flags=re.I)


def main():
    gloss = json.load(open(os.path.join(ROOT, "data/morimens/game/glossary.json"), encoding="utf-8"))["entries"]
    norm = lambda t: str(t or "").replace("\xa0", " ").strip()
    zh_wheel = {norm(e["en"]): e["zh"] for e in gloss if e.get("k") == "wheel"}
    zh_cov = {norm(e["en"]): e["zh"] for e in gloss if e.get("k") == "covenant"}
    wheels, covenants = {}, {}
    for path in sorted(glob.glob(os.path.join(ROOT, "data/morimens/eremora/seasons/*.json"))):
        try:
            data = json.load(open(path, encoding="utf-8"))
        except ValueError:
            print("skip unreadable", os.path.basename(path))
            continue
        for rec in data.get("records", []):
            for wave in rec.get("waves", []):
                for team in wave.get("teams", []):
                    for m in team.get("members", []):
                        for w in m.get("wheels") or []:
                            wid = str(w.get("id"))
                            if wid not in wheels and w.get("name"):
                                wheels[wid] = {"en": norm(w["name"]), "zh": zh_wheel.get(norm(w["name"]), ""), "icon": basename(w.get("image")), "rarity": w.get("rarity", "")}
                        for c in m.get("covenants") or []:
                            cid = str(c.get("id"))
                            if cid not in covenants and c.get("name"):
                                covenants[cid] = {"en": norm(c["name"]), "zh": zh_cov.get(norm(c["name"]), ""), "icon": basename(c.get("image")), "effects": [{"pieces": e.get("pieces"), "desc": re.sub(r"<[A-Za-z]+:([^>]*)>", r"\1", e.get("desc", ""))} for e in c.get("effects", [])]}
    # covenants known only from the glossary (never seen in the season data)
    seen = {v["en"] for v in covenants.values()}
    for en, zh in zh_cov.items():
        if en not in seen:
            covenants["g:" + en] = {"en": en, "zh": zh, "icon": "", "effects": []}
    # 产物里有一批手工补录的条目（带 desc / owner，且部分 id 在赛季数据里已取不到）。
    # 直接覆盖会丢掉它们（实测会丢 11 条命轮），因此按 id 合并：源数据优先，源里没有的字段沿用旧值。
    old = {}
    if os.path.exists(OUT):
        try:
            old = json.load(open(OUT, encoding="utf-8"))
        except ValueError:
            old = {}

    def merge(old_v, new_v):
        out = dict(old_v or {})
        for k, v in new_v.items():
            if v not in (None, "", [], {}):
                out[k] = v
            elif k not in out:
                out[k] = v
        return out

    wheels = {k: merge((old.get("wheels") or {}).get(k), v) for k, v in wheels.items()}
    covenants = {k: merge((old.get("covenants") or {}).get(k), v) for k, v in covenants.items()}
    for k, v in (old.get("wheels") or {}).items():
        wheels.setdefault(k, v)
    for k, v in (old.get("covenants") or {}).items():
        covenants.setdefault(k, v)

    # 2.7.0 新增：赛季数据（eremora）里还没有这几件（新赛季榜单未跑或未被使用），
    # 走 data/morimens/version-270.json（由 build_version_270.py 生成，数字 id 来自 dzone id-names）。
    # 标 "v":"2.7.0" 供回放复盘标注版本。
    ver_path = os.path.join(ROOT, "data", "morimens", "version-270.json")
    added = {"wheels": 0, "covenants": 0}
    if os.path.exists(ver_path):
        ver = json.load(open(ver_path, encoding="utf-8"))
        for wid, w in (ver.get("wheels") or {}).items():
            if wid in wheels:
                continue
            wheels[wid] = {"en": norm(w.get("en")), "zh": w.get("zh", ""), "icon": w.get("icon", ""),
                           "rarity": w.get("rarity", ""), "v": ver.get("version", "2.7.0")}
            if w.get("desc"):
                wheels[wid]["desc"] = w["desc"]
            added["wheels"] += 1
        for cid, c in (ver.get("covenants") or {}).items():
            if cid in covenants:
                continue
            covenants[cid] = {"en": norm(c.get("en")), "zh": c.get("zh", ""), "icon": c.get("icon", ""),
                              "effects": c.get("effects") or [], "v": ver.get("version", "2.7.0")}
            added["covenants"] += 1
    # version 2：与产物实际版本对齐（此前脚本写 1、产物是 2，重建会静默降版本）
    out = {"version": 2, "wheels": wheels, "covenants": covenants}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wheels", len(wheels), "covenants", len(covenants), "bytes", os.path.getsize(OUT),
          "| +2.7.0 wheels", added["wheels"], "covenants", added["covenants"])


if __name__ == "__main__":
    main()
