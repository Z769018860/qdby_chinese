# -*- coding: utf-8 -*-
"""专属造物（维度影像）接官方中文。

来源：H:/work/tmp/econ/relics270.json（客户端造物表 681 条，name/desc 为官方中文）
映射：SKeyDB relic（relicType=Dimensional Image）→ ownerAwakenerName → 客户端角色中文名
      → 客户端造物名「维度影像·<角色名>」。
输出：data/morimens/calculator/relic-zh-270.json
"""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RELICS = "H:/work/tmp/econ/relics270.json"
CLI = "H:/work/tmp/econ/client270.json"
OUT = os.path.join(ROOT, "data", "morimens", "calculator", "relic-zh-270.json")

TAG_RE = re.compile(r"<([A-Za-z0-9_]+):([^<>]*)>")


def strip_tags(s):
    """<OrangeQuality:维度影像·朵尔> -> 维度影像·朵尔"""
    s = str(s or "")
    return TAG_RE.sub(lambda m: m.group(2), s).strip()


def convert(text):
    """官方中文 -> 计算器模板：保留 [Xxx:ArgN] / [ArgN] 之类的 token。"""
    s = strip_tags(text)
    s = s.replace("\r", " ").replace("\n", " ")
    return re.sub(r"\s+", " ", s).strip()


def main():
    relic_raw = json.load(open(RELICS, encoding="utf-8"))
    cli = json.load(open(CLI, encoding="utf-8"))
    zh_by_en = {a["nameEn"]: a["name"] for a in cli["awakeners"]}
    # ingameId 前缀（O04_AF → O04）比英文名可靠："24" / Vortice / Lotan: Cetarchon 的 nameEn 写法不一致
    by_prefix = {}
    for a in cli["awakeners"]:
        by_prefix.setdefault(str(a.get("ingameId") or "").split("_")[0], a["name"])
    aw_ingame = {}
    for p in glob.glob(os.path.join(ROOT, "data/morimens/skeydb/public-v3/records/awakeners/*.json")):
        a = json.load(open(p, encoding="utf-8"))
        aw_ingame[a["id"]] = str(a.get("ingameId") or "")
    zh_names = sorted({a["name"] for a in cli["awakeners"]}, key=len, reverse=True)

    candidates = []
    for rid, v in relic_raw.items():
        name = strip_tags(v.get("name"))
        if "维度影像" not in name:
            continue
        candidates.append((rid, name, convert(v.get("desc")), strip_tags(v.get("name"))))

    out, stat = {}, {"ok": 0, "no-match": 0, "ambiguous": 0}
    for p in glob.glob(os.path.join(ROOT, "data/morimens/skeydb/public-v3/records/relics/*.json")):
        d = json.load(open(p, encoding="utf-8"))
        if d.get("relicType") != "Dimensional Image":
            continue
        en = d.get("ownerAwakenerName") or ""
        zh = by_prefix.get(aw_ingame.get(d.get("ownerAwakenerId"), "")) or zh_by_en.get(en)
        if not zh:
            stat["no-match"] += 1
            continue
        hits = [c for c in candidates if zh in c[1]]
        exact = [c for c in hits if c[1] == "维度影像·" + zh]
        if exact:
            hits = exact
        elif len(hits) > 1:
            # 「朵尔」会同时命中「维度影像·朵尔」和「维度影像·熔毁·朵尔」，取最短的那个
            hits.sort(key=lambda c: len(c[1]))
            hits = hits[:1]
        if len(hits) > 1:
            # 同名条目是不同版本的重复配置，取 id 最大的那份
            hits = [max(hits, key=lambda c: int(c[0]))]
        if len(hits) != 1:
            stat["ambiguous"] += 1
            continue
        rid, name, desc, _ = hits[0]
        out[d["id"]] = {"n": name, "t": desc, "src": rid}
        stat["ok"] += 1

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    print(stat, "out", len(out), "size", os.path.getsize(OUT))
    for k in list(out)[:5]:
        print(" ", k, "->", out[k]["n"], "|", out[k]["t"][:70])


if __name__ == "__main__":
    main()
