# -*- coding: utf-8 -*-
"""Build data/morimens/game/tier-relic-extras.json and extend tier-details.json for the custom tier list.

为什么需要这个脚本
------------------
scripts/build_morimens_tier_pool.mjs 的造物池来自 SKeyDB catalogs/relics.json：每条记录只产出一条
基础造物（338 条），客户端里同名的变体（强化版 + / 受祝 / 负罪 / 异化）、活动造物（星辰篇 Pro、
首领战特殊造物、疾驰的欢愉专列、时灵摆等）都不会单独出现在 T 表图库里。
这里从客户端 RelicConfig + Text_RelicConfig（2.7.x，含 2.7.0/2.7.1 新增）补齐这些独立条目：

  * data/morimens/game/tier-relic-extras.json
      - items: 追加到造物池的新条目（id 从 relic-0358 起按 ingameId 升序编号，带 ingameId 便于回溯）
      - patch: 给已有条目标签（26 件星辰篇首领战特殊造物 src:SPECIAL_ASTRAL、列车相机 src:RAIL/rail:*）
  * data/morimens/game/tier-details.json
      - 新条目的悬浮说明（中文取客户端 Desc/BattleDesc，英文取 SKeyDB 变体模板或 replay-relics）
      - 补 SKeyDB 2.7.0 新增但旧 details 没覆盖的 31 条基础造物（relic-0327…relic-0357）

数据口径
--------
* 名字：RelicConfig.Name 的 `<QualityLabel:官方中文名>`，英文名优先 replay-relics，其次按 SKeyDB 记录/变体匹配
  （受祝=Blessed:、负罪=Sinful:、强化=X+、创构=Painted X；匹配不到时留空，前端回落中文）。
* 只收有本地图标（assets/morimens/relics/Icon_Creation_*.webp）且不是测试/模拟战/环境造物 的条目；
  与既有池条目同源的客户端条目（四制剂、残损碑刻·过去/未来、奥尔拉的笔与墨、名家打字机、乳香制剂、
  完整相机）不重复建条目，中文名写进 relic-zh-patch.json 由池构建脚本合并。
* 同名不同效果的 4 条「异化」变体（与星辰篇 Pro 重名）显示名后加「（异化）」以免图库/导入混淆。

用法：python scripts/build_tier_relic_extras.py [CFGJSON_DIR]   (默认 H:/morimens_work/cfgjson)
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data", "morimens")
CFG = sys.argv[1] if len(sys.argv) > 1 else (os.environ.get("MORIMENS_CFGJSON") or "H:/morimens_work/cfgjson")
OUT = os.path.join(D, "game", "tier-relic-extras.json")
DETAILS = os.path.join(D, "game", "tier-details.json")
PATCH_ZH = os.path.join(D, "game", "relic-zh-patch.json")
POOL = os.path.join(D, "game", "tier-pool.json")

TAG_RE = re.compile(r"<[^<>:]+:([^<>]+)>")
CJK = re.compile(r"[一-鿿]")

# 客户端条目 → 已有池条目（同源，不重复建）：[ingameId] = 现有 relic id
MAPPED_TO_EXISTING = {
    "89645": "relic-0184",  # 超弦腐血制剂   = Ultra Caro Serum
    "89646": "relic-0295",  # 统合衍化制剂   = Unified Evolution Serum
    "89647": "relic-0183",  # 超弦海渊制剂   = Ultra Aequor Serum
    "89648": "relic-0257",  # 腐血海渊制剂   = Caro Aequor Serum
    "159569": "relic-0353",  # 残损碑刻·过去  = Damaged Stele: Past
    "159570": "relic-0355",  # 残损碑刻·未来  = Damaged Stele: Future
    "13766": "relic-0356",  # ☆名家打字机☆  = ☆Classic Typist☆
    "13820": "relic-0357",  # ☆乳香制剂☆    = ☆Resin Compound☆
    "55874": "relic-0354",  # 奥尔拉的笔与墨 = Horla's Pen and Ink
    "56355": "relic-0354",
    "56356": "relic-0354",
    "129305": "relic-0200",  # 小「N」的完整相机 = Little N's Camera（列车·普通）
}
EXCLUDE_CNID = ("测试", "模拟战", "环境造物")
RAIL_DIFF = [("普通", "rail:NORMAL", "Normal"), ("困难", "rail:HARD", "Hard"), ("癫狂", "rail:MAD", "Frenzy"), ("融蚀", "rail:ERODED", "Eroded")]


def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def strip_tags(s):
    return TAG_RE.sub(lambda m: m.group(1), str(s or ""))


def client_zh(rc, cid):
    raw = rc[cid].get("Name") or ""
    s = raw.split("|", 1)[1] if "|" in raw else raw
    return re.sub(r"\s+", " ", strip_tags(s)).strip()


def client_desc(rc, tr, cid):
    for field in ("Desc", "BattleDesc"):
        key = f"RelicConfig_{cid}_{field}"
        v = tr.get(key)
        if isinstance(v, dict) and v.get("Text"):
            return v["Text"]
        raw = rc[cid].get(field) or ""
        s = raw.split("|", 1)[1] if "|" in raw else raw
        if s:
            return s
    return ""


def base_zh(z):
    """变体中文名 → 基础造物中文名（用于找 SKeyDB 基础记录）。"""
    b = z.replace("☆", "").strip()
    if b.startswith("「") and b.endswith("」"):
        b = b[1:-1].strip()
    m = re.match(r"^(.*「)(.+?)(」.*)$", b)  # 时灵摆「祈愿β」 → 时灵摆「祈愿」
    if m:
        b = m.group(1) + re.sub(r"([α-ωβ])$", "", m.group(2)) + m.group(3)
    b = re.sub(r"^(受祝|负罪)·", "", b)
    b = re.sub(r"[α-ωβ]$", "", b)
    if b.endswith("+"):
        b = b[:-1]
    if b.startswith("创构的"):
        b = b[3:]
    if b.startswith("异化"):
        b = b[2:]
    if "·" in b:
        b = b.split("·", 1)[0]
    return b.strip()


GREEK = "αβγδεζηθικλμνξοπρστυφχψω"
SUFFIX_EN = {"诞临": "Birth", "疯狂": "Madness", "恐惧": "Fear", "邪信": "Heresy", "刺骨": "Scathe",
             "诡谲": "Deceit", "悲泣": "Sorrow", "铂金": "Platinum", "钻石": "Diamond",
             "黄金": "Gold", "白银": "Silver", "青铜": "Bronze"}


def find_base_entry(z, pool_by_zh):
    for cand in (z, base_zh(z), base_zh(z).strip("「」")):
        if cand and cand in pool_by_zh:
            return pool_by_zh[cand]
    core = base_zh(z).strip("「」")
    if core:
        hits = [p for k, p in pool_by_zh.items() if k.lstrip("「").startswith(core)]
        if hits:
            hits.sort(key=lambda p: len(p["zh"]))
            return hits[0]
    return None


# ---- arg filling (mirrors scripts/build_tier_details.py) ----
def fmt_arg(a, drop_pct=False):
    if not a:
        return "※"
    kind = a.get("kind")
    suf = "" if drop_pct else a.get("suffix", "")
    if kind == "fixed":
        return f"{a.get('value', '※')}{suf}"
    if kind == "scaling":
        return "/".join(str(v) for v in a.get("values", [])) + suf
    return "※"  # computed from account data


def fill_en(text, args):
    """Fill [ArgN] tokens and strip {Term}/{plural}/{derived} markup (SKeyDB template)."""
    def plural(m):
        a = args.get(m.group(1))
        one = a and a.get("kind") == "fixed" and str(a.get("value")) == "1"
        return m.group(2) if one else m.group(3)
    text = re.sub(r"\{plural:\[(\w+)\]\|([^|}]*)\|([^}]*)\}", plural, text)
    text = re.sub(r"\[(?:[A-Za-z]+:)?(StateArg|Arg)(\d+)\]",
                  lambda m: fmt_arg(args.get(m.group(2)) or args.get("Arg" + m.group(2))), text)
    text = re.sub(r"\{[A-Za-z]+:(?:[^{}|]*\|)?([^{}|]*)\}", r"\1", text)  # {derived:key|Display} / {overlay:key|Word}
    text = re.sub(r"<[A-Za-z]+:([^<>]*)>", r"\1", text)
    text = re.sub(r"\s*\n\s*", " ", text)
    text = re.sub(r"\{([^{}]*)\}", r"\1", text)
    return re.sub(r"\s+", " ", text).strip()


def fill_zh(raw, state_para=None, sk_args=None):
    """Client Chinese desc: strip <Tag:display>, fill [ArgN] from SKeyDB variant args or StatePara (※ = account-dependent)."""
    s = re.sub(r"^RelicConfig_\d+_(Desc|BattleDesc)\|", "", raw or "")
    s = re.sub(r"<([A-Za-z0-9_]+):([^<>]*)>", lambda m: m.group(2), s)

    def tok(m):
        n = int(m.group(1))
        if sk_args and ("Arg%d" % n) in sk_args:
            return fmt_arg(sk_args["Arg%d" % n])
        if state_para and n <= len(state_para):
            v = state_para[n - 1]
            if isinstance(v, bool):
                return "※"
            if isinstance(v, (int, float)):
                return str(int(v)) if float(v).is_integer() else str(v)
            if isinstance(v, str) and re.fullmatch(r"-?\d+(\.\d+)?", v):
                return v
        return "※"

    s = re.sub(r"\[(?:[A-Za-z]+:)?Arg(\d+)\]", tok, s)
    s = re.sub(r"\s*\n\s*", " ", s)
    return re.sub(r"[ \t]+", " ", s).strip()


def clean_replay_en(text, state_para=None):
    """Clean replay-relics English desc (has [ArgN], {plural:...}, {overlay:...})."""
    def plural(m):
        n = int(m.group(1))
        one = False
        if state_para and n <= len(state_para):
            v = state_para[n - 1]
            one = (isinstance(v, (int, float)) and v == 1) or v == "1"
        return m.group(2) if one else m.group(3)
    s = re.sub(r"\{plural:\[(?:Arg)?(\d+)\]\|([^|}]*)\|([^}]*)\}", plural, text or "")
    s = re.sub(r"\[(?:[A-Za-z]+:)?Arg(\d+)\]", lambda m: arg_from_state(m.group(1), state_para), s)
    s = re.sub(r"\{[A-Za-z]+:(?:[^{}|]*\|)?([^{}|]*)\}", r"\1", s)
    s = re.sub(r"\{([^{}]*)\}", r"\1", s)
    s = re.sub(r"\s*\n\s*", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def arg_from_state(n, state_para):
    n = int(n)
    if state_para and n <= len(state_para):
        v = state_para[n - 1]
        if isinstance(v, bool):
            return "※"
        if isinstance(v, (int, float)):
            return str(int(v)) if float(v).is_integer() else str(v)
        if isinstance(v, str) and re.fullmatch(r"-?\d+(\.\d+)?", v):
            return v
    return "※"


def main():
    rc = load(os.path.join(CFG, "RelicConfig.json"))
    tr = load(os.path.join(CFG, "Text_RelicConfig.json"))
    pool = load(POOL)["kinds"]["relic"]
    data = load(PATCH_ZH)
    zh_patch = {k: v["zh"] for k, v in data["relics"].items()}
    rep = load(os.path.join(D, "replay-relics.json"))["relics"]
    drop = load(os.path.join(CFG, "Drop.json"))

    recs = {}
    for p in glob.glob(os.path.join(D, "skeydb", "public-v3", "records", "relics", "*.json")):
        r = load(p)
        recs[r["id"]] = r

    # 上一次生成的补充条目已经在 tier-pool.json 里（构建脚本合并过），计算候选时要当作「已管理」而不是既有池
    prev_extra_ids = set()
    if os.path.exists(OUT):
        prev_extra_ids = {it["id"] for it in load(OUT).get("items", [])}
    pool_by_zh, pool_by_id = {}, {}
    for x in pool:
        if x["id"] in prev_extra_ids:
            continue
        z = x["zh"] or zh_patch.get(x["id"], "")
        x = dict(x, zh=z)
        pool_by_id[x["id"]] = x
        if z:
            pool_by_zh.setdefault(z, x)

    # ---------- candidates: official non-test creations with local icons not yet in the pool ----------
    cands = []
    for cid, r in rc.items():
        zh = client_zh(rc, cid)
        if cid in MAPPED_TO_EXISTING or zh in pool_by_zh:
            continue
        cn = r.get("CnID") or ""
        if any(k in cn for k in EXCLUDE_CNID):
            continue
        icon = (r.get("Icon") or "").split("/")[-1].rsplit(".", 1)[0]
        web = os.path.join(D, "..", "..", "assets", "morimens", "relics", icon + ".webp")
        if not icon or not os.path.exists(web):
            continue
        cands.append({"cid": cid, "zh": zh, "cn": cn, "icon": icon, "quality": r.get("Quality")})
    cands.sort(key=lambda c: int(c["cid"]))

    # duplicate display names across different client entries: disambiguate the 异化 variants
    dup = {}
    for c in cands:
        dup[c["zh"]] = dup.get(c["zh"], 0) + 1
    for c in cands:
        if dup[c["zh"]] > 1 and "异化" in c["cn"]:
            c["zh"] = c["zh"] + "（异化）"
            c["alteredDup"] = True
    assert len({c["zh"] for c in cands}) == len(cands), "duplicate zh in extras"

    def match_variant(c, pool_entry):
        """SKeyDB record/variant for an extra (match by EN name / suffixes / Greek letter)."""
        if not pool_entry:
            return None, None
        rec = recs.get(pool_entry["id"])
        if not rec:
            return None, None
        zh = c["zh"].replace("（异化）", "")
        plain = zh.replace("☆", "").strip("「」").strip()
        vnames = [v["name"] for v in rec.get("variants") or []]
        names = [rec["name"]] + list(rec.get("aliases") or []) + vnames
        bn = rec["name"]
        en = rep.get(c["cid"], {}).get("en") or ""
        if zh.startswith("创构的"):
            en = ""  # replay-relics 把创构版记成基础名+，这里用 SKeyDB 的 Painted X 名区分
        if not en:
            if zh.startswith("受祝·"):
                en = "Blessed: " + bn + (" β" if zh.endswith("β") else "")
            elif zh.startswith("负罪·"):
                en = "Sinful: " + bn
            elif zh.startswith("创构的"):
                painted = [n for n in vnames if n.startswith("Painted ")]
                want_plus = zh.endswith("+")
                painted.sort(key=lambda n: (n.endswith("+") != want_plus, len(n)))
                en = painted[0] if painted else ""
            elif "☆" in zh:
                stars = [n for n in vnames if "☆" in n]
                en = stars[0] if stars else ""
            elif "·" in plain and plain.split("·", 1)[1].strip() in SUFFIX_EN:
                suf = SUFFIX_EN[plain.split("·", 1)[1].strip()]
                for cand in (f"{bn}: {suf}", f"{bn}:{suf}", f"{bn} {suf}"):
                    if cand in names:
                        en = cand
                        break
            elif zh.endswith(("+")):
                en = bn + "+"
            else:
                letter = zh[-2] if zh.endswith("」") and len(zh) >= 2 and zh[-2] in GREEK else (plain[-1] if plain and plain[-1] in GREEK else "")
                if letter:
                    hits = [n for n in vnames if letter in n and n.rstrip().endswith(letter)]
                    if not hits:
                        hits = [n for n in vnames if letter in n]
                    hits.sort(key=len)
                    if hits:
                        en = hits[0]
            if en and en not in names:
                en = ""
        v = None
        if en:
            for vv in rec.get("variants") or []:
                if vv["name"] == en:
                    v = vv
                    break
        return en, v

    # ---------- build extra items ----------
    items = []
    next_id = 0
    for x in pool_by_id.values():
        m = re.match(r"relic-(\d+)$", x["id"])
        if m:
            next_id = max(next_id, int(m.group(1)))
    for c in cands:
        next_id += 1
        rid = "relic-%04d" % next_id
        base_entry = find_base_entry(c["zh"].replace("（异化）", ""), pool_by_zh)
        en, variant = match_variant(c, base_entry)
        if c.get("alteredDup") and en:
            en += " (Altered)"
        ts = []
        if "疾驰的欢愉专列" in c["cn"]:
            ts.append("src:RAIL")
            for kw, tag, _ in RAIL_DIFF:
                if kw in c["cn"]:
                    ts.append(tag)
        if c["zh"].startswith("受祝·"):
            ts.append("var:BLESSED")
        if c["zh"].startswith("负罪·"):
            ts.append("var:SINFUL")
        if "异化" in c["cn"]:
            ts.append("var:ALTERED")
        if c["zh"].endswith("+") and "异化" not in c["cn"]:
            ts.append("var:UPGRADED")
        if "星辰篇" in c["cn"]:
            ts.append("src:ASTRAL_REIGN")
        elif c["zh"].startswith("时灵摆") or "时灵摆" in c["cn"] or "幻梦银钥" in c["cn"] or c["zh"].startswith("维度灵摆"):
            ts.append("src:PENDULUM")
        elif "融灾" in c["cn"]:
            ts.append("src:DZONE")
        elif c["zh"].startswith(("受祝·", "负罪·")) and base_entry:
            ts += [t for t in base_entry.get("t", []) if t.startswith("src:")]
        if not any(t.startswith("src:") for t in ts):
            ts.append("src:EVENT")
        ts = list(dict.fromkeys(ts))
        items.append({
            "id": rid, "ingameId": c["cid"], "en": en or "", "zh": c["zh"],
            "img": f"assets/morimens/relics/{c['icon']}.webp", "t": ts,
            "_cnid": c["cn"], "_icon": c["icon"],
        })

    # ---------- patch existing pool entries ----------
    patch = {}
    # 26 件「幻梦深潜·星辰篇」首领战特殊造物（Drop 157931 / 157934 三选一）
    special_ids, special_missing = [], []
    for d in drop.get("157931", {}).get("data_list", []):
        cid = str(d.get("DropItem"))
        if cid not in rc:
            special_missing.append(cid)
            continue
        z = client_zh(rc, cid)
        p = pool_by_zh.get(z)
        if p:
            special_ids.append(p["id"])
        else:
            special_missing.append(cid)
    for pid in dict.fromkeys(special_ids):
        patch.setdefault(pid, {})
        patch[pid]["t"] = ["src:SPECIAL_ASTRAL"]
    patch.setdefault("relic-0200", {})
    patch["relic-0200"]["t"] = ["src:RAIL", "rail:NORMAL"]

    extras = {
        "version": 1,
        "_note": "自定义T表造物池补充条目：SKeyDB 只收录基础造物，这里补客户端 2.7.x 的强化版(+)、受祝、负罪、异化、时灵摆/深渊秘宝、疾驰的欢愉专列、星辰篇 Pro 与活动/特殊造物。由 scripts/build_tier_relic_extras.py 生成，构建 scripts/build_morimens_tier_pool.mjs 时合并进 tier-pool.json（items 追加、patch 补标签）。",
        "_source": "客户端 RelicConfig / Text_RelicConfig / Drop（2.7.x，2026-12-26 导出）+ SKeyDB records/relics 变体 + data/morimens/replay-relics.json",
        "_rule": "名字取 RelicConfig.Name 官方中文；英文优先 replay-relics，其次 SKeyDB 变体名（Blessed:/Sinful:/X+/Painted X），匹配不到留空由前端回落中文；只收有本地图标、非测试/模拟战/环境造物的条目；与既有池同源的 11 条客户端条目映射到原 relic id（中文写进 relic-zh-patch.json）；4 条与星辰篇 Pro 重名的异化变体显示名加「（异化）」。",
        "patch": patch,
        "items": items,
    }
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        json.dump(extras, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")

    # ---------- tier-details.json ----------
    det = load(DETAILS)
    det_items = det["items"]
    det_before = len(det_items)

    def extra_meta(zh, ts):
        if "var:BLESSED" in ts:
            return ["受祝造物", "Blessed Relic"]
        if "var:SINFUL" in ts:
            return ["负罪造物", "Sinful Relic"]
        if "src:RAIL" in ts:
            for kw, tag, en in RAIL_DIFF:
                if tag in ts:
                    return [f"疾驰的欢愉专列 · {kw}", f"Rapture Express · {en}"]
            return ["疾驰的欢愉专列", "Rapture Express"]
        if "var:ALTERED" in ts:
            return ["异化造物", "Altered Relic"]
        if "var:UPGRADED" in ts and "src:ASTRAL_REIGN" in ts:
            return ["造物 · 强化", "Relic · Upgraded"]
        if "src:PENDULUM" in ts:
            return ["摆锤", "Pendulum"]
        if "src:ASTRAL_REIGN" in ts:
            return ["造物 · 星辰篇", "Relic · Astral Reign"]
        return ["活动造物", "Event Relic"]

    zh_miss = en_miss = desc_miss = 0
    for it in items:
        cid = it["ingameId"]
        r = rc[cid]
        base_entry = find_base_entry(it["zh"].replace("（异化）", ""), pool_by_zh)
        en, variant = match_variant({"cid": cid, "zh": it["zh"], "cn": it["_cnid"]}, base_entry)
        sk_args = (variant or {}).get("descriptionArgs") or {}
        raw = client_desc(rc, tr, cid)
        zh_text = fill_zh(raw, r.get("StatePara"), sk_args)
        en_text = ""
        if variant and variant.get("descriptionTemplate"):
            en_text = fill_en(variant["descriptionTemplate"], sk_args)
        if not en_text and rep.get(cid, {}).get("desc"):
            en_text = clean_replay_en(rep[cid]["desc"], r.get("StatePara"))
        if not zh_text:
            zh_text = en_text
        if not en_text:
            en_text = zh_text
        if not zh_text:
            desc_miss += 1
            continue
        if not en_text or not CJK.sub("", en_text):
            pass
        det_items[f"relic:{it['id']}"] = {
            "m": extra_meta(it["zh"], it["t"]),
            "x": [{"h": ["造物特性", "Effect"], "t": [zh_text, en_text], "zf": 0}],
        }

    # fill missing SKeyDB base relic details (relic-0327…relic-0357 from 2.7.0, not covered by old details build)
    RTYPE = {"Relic": ("造物", "Relic"), "Dimensional Image": ("维度影像", "Dimensional Image"),
             "Event": ("事件造物", "Event"), "Pendulum": ("摆锤", "Pendulum")}
    filled_base = []
    for x in pool_by_id.values():
        key = f"relic:{x['id']}"
        if key in det_items or not x["zh"]:
            continue
        rec = recs.get(x["id"])
        if not rec:
            continue
        # match client entry by zh (and icon if several)
        clients = [cid for cid, r in rc.items() if client_zh(rc, cid) == x["zh"]]
        want_icon = x["img"].split("/")[-1].rsplit(".", 1)[0]
        clients.sort(key=lambda cid: 0 if (rc[cid].get("Icon") or "").rsplit("/", 1)[-1].rsplit(".", 1)[0] == want_icon else 1)
        cid = clients[0] if clients else None
        variants = rec.get("variants") or []
        v = next((vv for vv in variants if vv["id"] == rec.get("defaultVariantId")), None) or \
            next((vv for vv in variants if vv["name"] == rec["name"]), None) or (variants[0] if variants else None)
        args = (v or {}).get("descriptionArgs") or {}
        en_text = fill_en(v.get("descriptionTemplate") or "", args) if v and v.get("descriptionTemplate") else ""
        zh_text = fill_zh(client_desc(rc, tr, cid), rc[cid].get("StatePara"), args) if cid else ""
        if not en_text:
            en_text = zh_text
        if not zh_text:
            zh_text = en_text
        rtype = RTYPE.get(rec.get("relicType"), ("造物", "Relic"))
        rarity = rec.get("rarity") or ""
        m_zh, m_en = rtype
        if rec.get("relicType") == "Dimensional Image" and cid:
            owner_zh = client_zh(rc, cid).replace("维度影像·", "")
            m_zh = f"{m_zh} · {rarity} · 专属：{owner_zh}"
            m_en = f"{m_en} · {rarity} · Owner: {rec.get('ownerAwakenerName') or owner_zh}"
        else:
            if rarity:
                m_zh += f" · {rarity}"
                m_en += f" · {rarity}"
        det_items[key] = {"m": [m_zh, m_en], "x": ([{"h": ["造物特性", "Effect"], "t": [zh_text, en_text], "zf": 0}] if zh_text else [])}
        filled_base.append(x["id"])

    with open(DETAILS, "w", encoding="utf-8", newline="\n") as f:
        json.dump(det, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")

    # ---------- report ----------
    from collections import Counter
    tc = Counter(t for it in items for t in it["t"])
    print("extras items:", len(items), "patch:", len(patch), "special drop ids:", len(dict.fromkeys(special_ids)), "missing special:", special_missing)
    print("tags:", dict(tc))
    print("no en name:", sum(1 for it in items if not it["en"]), "no desc:", desc_miss, "no en desc:", sum(1 for it in items if not rep.get(it["ingameId"], {}).get("desc")))
    print("details:", det_before, "->", len(det_items), "filled SKeyDB base:", filled_base)
    if "--show" in sys.argv:
        for it in items[:10]:
            print(" ", it["id"], it["ingameId"], it["zh"], "|", it["en"], "|", it["t"])


if __name__ == "__main__":
    main()
