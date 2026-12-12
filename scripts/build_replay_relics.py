"""Build data/morimens/replay-relics.json: replay relic tid -> {en, zh, icon, desc}.

Some public replays ship without RelicConfig, so the review page falls back to this table.
Sources: Dzone id->English-name imports, glossary (en->zh) and SKeyDB relic records (icon / description)."""
import json, re, glob
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = ROOT / "data" / "morimens"
ids = {}
for f in sorted(glob.glob(str(D / "dzone" / "*" / "id-names.json"))):
    for k, v in (json.load(open(f, encoding="utf-8")).get("creation") or {}).items():
        ids[k] = re.sub(r"\s+—.*$", "", v).strip()
def _zh(e):
    for a in e.get("alt") or []:
        if a[1] == "game":
            return a[0]  # in-game wording wins over the site wording
    return e["zh"]
zh = {e["en"]: _zh(e) for e in json.load(open(D / "game" / "glossary.json", encoding="utf-8"))["entries"] if e["k"] == "relic"}
MANUAL = {"Rusted Key": "锈蚀钥匙"}  # seen with Chinese text in replays that ship RelicConfig
zh.update(MANUAL)
assets = json.load(open(D / "skeydb" / "public-v3" / "indexes" / "assets.json", encoding="utf-8"))["assets"]
recs = {}
for f in glob.glob(str(D / "skeydb" / "public-v3" / "records" / "relics" / "*.json")):
    r = json.load(open(f, encoding="utf-8"))
    icon = (assets.get((r.get("assets") or {}).get("icon")) or {}).get("assetId")
    for nm in [r["name"]] + [v.get("name") for v in r.get("variants", [])]:
        if nm:
            recs.setdefault(nm, {"icon": icon, "desc": r.get("descriptionTemplate")})
def norm(s): return re.sub(r"[^a-z0-9]", "", s.lower().replace("+", "plus"))
recn = {norm(k): v for k, v in recs.items()}
out = {}
for tid, en in ids.items():
    en = en.strip("\"")
    base = en[:-1] if en.endswith("+") else en
    plus = "+" if en.endswith("+") else ""
    z = zh.get(en) or (zh.get(base) + plus if zh.get(base) else None)
    r = recs.get(en) or recn.get(norm(en)) or recs.get(base) or recn.get(norm(base)) or {}
    # desc 此前一直没写进产物（脚本开头承诺 {en, zh, icon, desc}，实测 desc 覆盖率 0）：
    # 缺失 RelicConfig 的造物在复盘里连描述都没有，语义评分完全失明。
    out[tid] = {"en": en, **({"zh": z} if z else {}), **({"icon": r["icon"]} if r.get("icon") else {}), **({"desc": r["desc"]} if r.get("desc") else {})}

# 2.7.0 新增造物：dzone 里有数字 id 与英文名，但 SKeyDB / 词条表还没收录中文名与描述。
# 这些条目由 build_version_270.py 从客户端造物表（relics270.json）整理好，这里合进来并标版本。
ver_path = D / "version-270.json"
added = 0
if ver_path.exists():
    ver = json.load(open(ver_path, encoding="utf-8"))
    for tid, it in (ver.get("relics") or {}).items():
        if tid in out and out[tid].get("zh"):
            continue
        row = {"en": it.get("en") or (out.get(tid) or {}).get("en", ""), "v": ver.get("version", "2.7.0")}
        for k in ("zh", "icon", "desc"):
            if it.get(k):
                row[k] = it[k]
        out[tid] = {**out.get(tid, {}), **row}
        added += 1

# 维度影像：中文名由「角色中文名」派生（官方格式「维度影像·<角色名>」），
# 客户端 RelicConfig 里没有独立条目，这里按 awakener 中文名补。
aw_zh = {e["en"].lower(): e["zh"] for e in json.load(open(D / "game" / "glossary.json", encoding="utf-8"))["entries"]
         if e["k"] == "awakener" and e.get("zh")}
# glossary 的 awakener 段比 SKeyDB 少（新角色没进词条表），再用 identity 的中文身份兜一层
_ident = {r["skeydbId"]: r for r in json.load(open(D / "huiji" / "identity.zh-CN.json", encoding="utf-8"))["records"]}
for _r in json.load(open(D / "skeydb" / "public-v3" / "catalogs" / "awakeners.json", encoding="utf-8"))["records"]:
    _zh = (_ident.get(_r["id"]) or {}).get("name")
    if _zh:
        aw_zh.setdefault(_r["name"].lower(), _zh)
for tid, v in out.items():
    if v.get("zh"):
        continue
    m = re.match(r"Dimensional Image:\s*(.+)$", v.get("en") or "")
    if not m:
        continue
    who = m.group(1).strip().strip('"')
    zh = aw_zh.get(who.lower())
    if zh:
        # 数字角色名官方写成「24」，造物名因此是「维度影像·「24」」
        v["zh"] = f"维度影像·「{zh}」" if zh.isdigit() else f"维度影像·{zh}"

(D / "replay-relics.json").write_text(json.dumps({"version": 1, "relics": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(out), "zh", sum(1 for v in out.values() if v.get("zh")), "icon", sum(1 for v in out.values() if v.get("icon")), "desc", sum(1 for v in out.values() if v.get("desc")), "| +2.7.0", added)
