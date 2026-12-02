# -*- coding: utf-8 -*-
"""把客户端 2.7.0 官方中文技能文本接到计算器上，替换机翻。

来源（两处，谁有 token 用谁）：
  A. H:/work/tmp/econ/skill270.json       原始技能表，Desc / OverLimitUtlSkillDesc / Name 都是
                                           "Key|文本" 且文本带 <Icon:[Token]> 标记（部分记录 Desc 未解析成指针）
  B. H:/work/tmp/econ/client270.json      整理版，descRaw 同样是带 token 的官方中文（521 条，无超限文本）

目标：data/morimens/calculator/skill-zh-270.json
      { "<skeydbId>": {"n": 官方中文名, "t": 中文模板, "src": 客户端 id, "f": "desc"|"overlimit"} }

中文模板保留 [Type:ArgN] token，计算器渲染时照常求值；只把 <IconTag:[Token]> 拆成 [Token]，
<IconTag:中文词> 落成中文文本。超限爆发（OverExalt）在客户端是同一条技能的
OverLimitUtlSkillDesc，不是独立 slot。
"""
import glob
import json
import os
import re
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = "H:/work/tmp/econ/skillzh270.json"
CLI = "H:/work/tmp/econ/client270.json"
OUT = os.path.join(ROOT, "data", "morimens", "calculator", "skill-zh-270.json")

SLOT_MAP = {
    "Strike": ("Slot_Strike", "desc"),
    "Defense": ("Slot_Defend", "desc"),
    "Skill1": ("Slot_Skill1", "desc"),
    "Skill2": ("Slot_Skill2", "desc"),
    "Rouse": ("Slot_Awake", "desc"),
    "Exalt": ("Slot_Super", "desc"),
    "OverExalt": ("Slot_Super", "overlimit"),
}

ARG_RE = re.compile(r"\[(?:\{[^}]+\}:|[A-Za-z]+:)?(Arg\d+)\]")
TAG_RE = re.compile(r"<([A-Za-z0-9_]+):([^<>]*)>")
KEY_PREFIX = re.compile(r"^[A-Za-z0-9_]+@")


def strip_key(s):
    s = str(s or "")
    if "|" in s:
        head, tail = s.split("|", 1)
        if re.fullmatch(r"[A-Za-z0-9_]+", head):
            return tail
    return s


def arg_seq(text):
    """模板里的 ArgN 序列，用来做指纹匹配（官方中文常写 [Arg1]，英文写 [Damage:Arg1]）。"""
    return [m.group(1) for m in ARG_RE.finditer(str(text or ""))]


def seq_score(a, b):
    if not a or not b:
        return 0.0
    n, m = len(a), len(b)
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            dp[i][j] = dp[i + 1][j + 1] + 1 if a[i] == b[j] else max(dp[i + 1][j], dp[i][j + 1])
    return dp[0][0] / max(n, m)


def convert(text):
    s = strip_key(text)

    def tag_sub(m):
        inner = m.group(2)
        if inner.startswith("[") and inner.endswith("]"):
            return inner          # <Block:[Block:Arg1]> -> [Block:Arg1]
        return inner              # <IntoxicationIconKeywords:中毒> -> 中毒

    s = TAG_RE.sub(tag_sub, s)
    s = s.replace("\r", " ").replace("\n", " ")
    return re.sub(r"\s+", " ", s).strip()


def usable(t):
    t = strip_key(t)
    return bool(t) and not t.startswith("{")


def find_patch_arg(sk, name):
    """官方中文把「灵知觉醒强化后」的整段一起写了，多出来的 ArgN 在 upgrades[].patch 里。"""
    for up in sk.get("upgrades") or []:
        patch = (up or {}).get("patch") or {}
        args = patch.get("descriptionArgs") or {}
        if name in args:
            return args[name]
    return None


def main():
    raw = json.load(open(RAW, encoding="utf-8"))
    by_aw = defaultdict(list)
    for v in raw.values():
        if isinstance(v, dict):
            by_aw[v.get("AwakerID")].append(v)

    cli = json.load(open(CLI, encoding="utf-8"))
    cli_by_aw = defaultdict(list)
    for s in cli["skills"]:
        cli_by_aw[s["awakerId"]].append(s)

    prefix = defaultdict(set)
    for a in cli["awakeners"]:
        prefix[str(a.get("ingameId") or "").split("_")[0]].add(a["id"])

    aw_map = {}
    for p in glob.glob(os.path.join(ROOT, "data/morimens/skeydb/public-v3/records/awakeners/*.json")):
        a = json.load(open(p, encoding="utf-8"))
        ids = prefix.get(str(a.get("ingameId") or ""))
        if ids:
            aw_map[a["id"]] = sorted(ids)[0]

    out, stat = {}, defaultdict(int)
    unmatched = []
    all_skills = []
    for p in glob.glob(os.path.join(ROOT, "data/morimens/skeydb/public-v3/records/skills/*.json")):
        all_skills.append(json.load(open(p, encoding="utf-8")))
    by_owner_slot = {(s.get("ownerAwakenerId"), s.get("slot")): s for s in all_skills}

    for sk in all_skills:
        slot = SLOT_MAP.get(sk.get("slot"))
        aw = aw_map.get(sk.get("ownerAwakenerId"))
        if not slot or not aw:
            stat["no-slot/aw"] += 1
            continue
        want_slot, field = slot

        cands = []  # (文本, 来源id, 字段, 中文名)
        for v in by_aw.get(aw, []):
            if v.get("Slot") != want_slot:
                continue
            txt = v.get("OverLimitUtlSkillDesc" if field == "overlimit" else "Desc")
            if usable(txt):
                cands.append((strip_key(txt), v.get("ID"), field, strip_key(v.get("Name"))))
        if field == "desc":
            for s in cli_by_aw.get(aw, []):
                if s.get("slot") == want_slot and usable(s.get("descRaw")):
                    cands.append((strip_key(s["descRaw"]), s.get("id"), "descRaw", s.get("name")))

        if not cands:
            stat["no-cand"] += 1
            unmatched.append(sk["id"])
            continue

        eng = arg_seq(sk.get("descriptionTemplate"))
        verb = re.compile(r"选择|获得|造成|将|使|恢复|消耗|置入|施加|提高|降低|视为|抽取|驱散")
        if not eng:
            # 英文模板没有 Arg 引用（纯「二选一」类技能），指纹失配，只能在同槽位候选唯一且
            # 文本像技能描述时才认；占位句（如「少女显然并不具备任何特殊能力。」）会被动词表刷掉。
            pool_cands = [c for c in cands if c[2] != "descRaw"]
            if len(pool_cands) == 1 and verb.search(pool_cands[0][0]):
                best = pool_cands[0]
            else:
                stat["no-fingerprint"] += 1
                unmatched.append(sk["id"])
                continue
        else:
            best = max(cands, key=lambda c: seq_score(eng, arg_seq(c[0])))
            score = seq_score(eng, arg_seq(best[0]))
            if len(cands) > 1 and score < 0.5:
                stat["low-score"] += 1
                unmatched.append(sk["id"])
                continue
        tmpl = convert(best[0])
        extra = {}
        base_args = sk.get("descriptionArgs") or {}
        for name in arg_seq(tmpl):
            if name in base_args or name in extra:
                continue
            found = find_patch_arg(sk, name)
            if not found and sk.get("slot") == "OverExalt":
                # 超限爆发的官方文本是「狂气爆发全文 + 追加句」，多出来的 ArgN 在 Exalt 里
                exalt = by_owner_slot.get((sk.get("ownerAwakenerId"), "Exalt")) or {}
                found = (exalt.get("descriptionArgs") or {}).get(name)
            if not found:
                found = find_patch_arg(by_owner_slot.get((sk.get("ownerAwakenerId"), "Exalt")) or {}, name)
            if found:
                extra[name] = found
                stat["arg-from-upgrade"] += 1
        out[sk["id"]] = {"n": best[3], "t": tmpl, "src": best[1], "f": best[2]}
        if extra:
            out[sk["id"]]["a"] = extra
        stat["ok-" + field] += 1

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"), sort_keys=True)

    missing = defaultdict(int)
    bad_ids = []
    for p in glob.glob(os.path.join(ROOT, "data/morimens/skeydb/public-v3/records/skills/*.json")):
        sk = json.load(open(p, encoding="utf-8"))
        row = out.get(sk["id"])
        if not row:
            continue
        args = dict(sk.get("descriptionArgs") or {})
        args.update(row.get("a") or {})
        for name in arg_seq(row["t"]):
            if name not in args:
                missing[name] += 1
                bad_ids.append(sk["id"])

    print(json.dumps(dict(stat), ensure_ascii=False))
    print("out", len(out), "/ 441")
    print("missing arg refs", dict(missing), "ids", len(set(bad_ids)))
    print("unmatched", len(unmatched))
    print("size", os.path.getsize(OUT))


if __name__ == "__main__":
    main()
