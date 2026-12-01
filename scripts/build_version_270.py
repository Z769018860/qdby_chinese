# -*- coding: utf-8 -*-
"""生成 data/morimens/version-270.json：2.7.0 新增 / 变更清单。

用途：
  * 回放复盘（morimens-replay-review-v2.js）判断「这条回放用了哪些 2.7.0 新内容」；
  * 伤害计算器在新增命轮 / 密契 / 造物旁标版本；
  * 说明 2.7.0 相对 2.6.x 改了哪些角色档案、技能文本与术语。

数据源（都已在仓库里，除客户端导出）：
  * data/morimens/dzone/*/id-names.json   —— 游戏内数字 id → 英文名（全赛季合并）
  * data/morimens/replay-gear.json        —— 已有命轮 / 密契（基线，用于算差集）
  * data/morimens/replay-relics.json      —— 已有造物（基线）
  * data/morimens/skeydb/public-v3/       —— 命轮 / 密契的效果与图标
  * H:/work/tmp/econ/relics270.json       —— 2.7.0 客户端造物表（中文名 + 描述 + 图标）
  * H:/work/qdby_morimens/data/version-270.json —— 角色档案 / 技能文本 / 术语差异

用法：python scripts/build_version_270.py
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data", "morimens")
CLIENT_RELICS = os.environ.get("CLIENT_RELICS", r"H:/work/tmp/econ/relics270.json")
CLIENT_AWAKENERS = os.environ.get("CLIENT_AWAKENERS", r"H:/work/tmp/econ/client270.json")
DIFF_SRC = os.environ.get("DIFF_SRC", r"H:/work/qdby_morimens/data/version-270.json")

TAG = "2.7.0"


def norm(s):
    return re.sub(r"[^a-z0-9]", "", str(s).lower().replace("+", "plus").replace('"', ""))


def clean_rich(s):
    """客户端富文本 → 纯文本：<OrangeQuality:维度影像·神王·图鲁> → 维度影像·神王·图鲁"""
    s = str(s or "")
    s = re.sub(r"<[A-Za-z0-9_]+:([^<>]*)>", r"\1", s)
    s = re.sub(r"</?[A-Za-z][^<>]*>", "", s)
    return re.sub(r"\s+", " ", s).strip()


def main():
    # ---- dzone：全部赛季的 id → 英文名 ----
    wheel_en, cov_en, cre_en = {}, {}, {}
    for f in sorted(glob.glob(os.path.join(D, "dzone", "*", "id-names.json"))):
        d = json.load(open(f, encoding="utf-8"))
        for key, dst in (("wheel", wheel_en), ("covenant", cov_en), ("creation", cre_en)):
            for k, v in (d.get(key) or {}).items():
                dst.setdefault(str(k), str(v))

    old_gear = json.load(open(os.path.join(D, "replay-gear.json"), encoding="utf-8"))
    old_relics = json.load(open(os.path.join(D, "replay-relics.json"), encoding="utf-8"))["relics"]
    old_w = {norm(v.get("en")) for v in old_gear["wheels"].values()}
    old_c = {norm(v.get("en")) for v in old_gear["covenants"].values()}
    old_r = {norm(v.get("en")) for v in old_relics.values()}

    # ---- SKeyDB：命轮 / 密契的效果与图标 ----
    def skey_records(kind):
        out = {}
        for f in glob.glob(os.path.join(D, "skeydb", "public-v3", "records", kind, "*.json")):
            r = json.load(open(f, encoding="utf-8"))
            out[norm(r.get("name"))] = r
        return out

    wheels_sk = skey_records("wheels")
    covs_sk = skey_records("covenants")
    assets = json.load(open(os.path.join(D, "skeydb", "public-v3", "indexes", "assets.json"),
                            encoding="utf-8"))["assets"]
    asset_by_id = {k: v for k, v in assets.items()}

    def icon_of(rec):
        """assets.json 的 assetId 对密契是 'covenant-icon-027'，不是仓库里的文件名；
        真正的文件名在 availability.path 里（.../Icon/Icon_Trinket_027.webp）。"""
        aid = (rec.get("assets") or {}).get("icon")
        a = asset_by_id.get(aid) or {}
        path = str((a.get("availability") or {}).get("path") or "")
        if path:
            return re.sub(r"\.[a-z0-9]+$", "", path.split("/")[-1], flags=re.I)
        return str(a.get("assetId") or "")

    # 中文名：2.7.0 新增的六件在客户端 / 小游戏字典里已有官方译名，这里写死核对过的值
    ZH_WHEEL = {
        "A Deathless Dream": "不朽之梦",
        "A Sleepless Wish": "不眠的夙愿",
        "A Shore Unreached": "未抵之地",
    }
    ZH_COV = {"Lunawright": "制造月亮", "Doom Recurring": "厄运再现", "Mare Cogitans": "活体意志"}

    wheels, covs = {}, {}
    for tid, en in sorted(wheel_en.items()):
        if norm(en) in old_w:
            continue
        rec = wheels_sk.get(norm(en)) or {}
        wheels[tid] = {
            "en": en,
            "zh": ZH_WHEEL.get(en, ""),
            "icon": icon_of(rec),
            "rarity": rec.get("rarity", ""),
            "desc": clean_rich(rec.get("descriptionTemplate", "")),
        }
    for cid, en in sorted(cov_en.items()):
        if norm(en) in old_c:
            continue
        rec = covs_sk.get(norm(en)) or {}
        covs[cid] = {
            "en": en,
            "zh": ZH_COV.get(en, ""),
            "icon": icon_of(rec),
            "effects": [{"pieces": e.get("set"), "desc": clean_rich(e.get("descriptionTemplate", ""))}
                        for e in rec.get("setEffects") or []],
        }

    # ---- 造物：客户端表提供中文名、描述、图标 ----
    client_relics = {}
    if os.path.exists(CLIENT_RELICS):
        client_relics = json.load(open(CLIENT_RELICS, encoding="utf-8"))
    relics, no_client = {}, []
    for tid, en in sorted(cre_en.items()):
        if norm(en) in old_r:
            continue
        c = client_relics.get(tid) or {}
        zh = clean_rich(c.get("name")) if c.get("name") else ""
        icon = re.sub(r"^.*/", "", str(c.get("icon") or ""))
        icon = re.sub(r"\.[a-z0-9]+$", "", icon, flags=re.I)
        relics[tid] = {"en": en, "zh": zh, "desc": clean_rich(c.get("desc"))}
        if icon:
            relics[tid]["icon"] = icon
        if not c:
            no_client.append(tid)

    # ---- 唤醒体（本版新角色）----
    awakeners = []
    if os.path.exists(CLIENT_AWAKENERS):
        cli = json.load(open(CLIENT_AWAKENERS, encoding="utf-8"))
        by_en = {}
        for a in cli.get("awakeners") or []:
            idn = str(a.get("cnId") or "").replace("唤醒体@", "")
            by_en[a.get("nameEn")] = a
        # 2.7.0 的实装新角色：客户端 rarity/档案在 2.6.x 为占位，2.7.0 起可用
        for en, slug, tid in (("Tulu: Godking", "tulu-godking", 15590),):
            a = by_en.get(en) or {}
            awakeners.append({
                "tid": tid,
                "slug": slug,
                "name": a.get("name") or "神王·图鲁",
                "nameEn": en,
                "rarity": a.get("quality", ""),
                "realm": "",
                "intro": a.get("intro", ""),
                "profile": a.get("profile", ""),
            })

    # ---- 角色档案 / 技能文本 / 术语差异 ----
    changes, skill_changes, terms = [], [], []
    if os.path.exists(DIFF_SRC):
        src = json.load(open(DIFF_SRC, encoding="utf-8"))
        changes = [{"name": c.get("name"), "fields": [i.get("field") for i in c.get("items") or []]}
                   for c in src.get("changes") or []]
        skill_changes = [{"name": s.get("name"), "ratio": s.get("ratio")}
                         for s in src.get("skillChanges") or []]
        terms = [{"before": t.get("before"), "after": t.get("after"), "note": t.get("note")}
                 for t in src.get("terms") or []]

    out = {
        "version": TAG,
        "releasedAt": "2026-11-30",
        "baseline": "2.6.x（2026-11-26 快照）",
        "awakeners": awakeners,
        "wheels": wheels,
        "covenants": covs,
        "relics": relics,
        "changedAwakeners": changes,
        "changedSkills": skill_changes,
        "terms": terms,
    }
    path = os.path.join(D, "version-270.json")
    with open(path, "w", encoding="utf-8", newline="") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("awakeners", len(awakeners), "wheels", len(wheels), "covenants", len(covs),
          "relics", len(relics), "bytes", os.path.getsize(path))
    if no_client:
        print("  ! 客户端表缺中文名:", len(no_client), no_client[:10])


if __name__ == "__main__":
    main()
