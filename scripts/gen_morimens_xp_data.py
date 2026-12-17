# -*- coding: utf-8 -*-
"""生成忘却前夜 XP 排名鉴定的数据集（morimens-xp/js/data.js）。

数据来源：
  · data/morimens/skeydb/awakeners.json —— 唤醒体基础三维（CON/ATK/DEF）、界域、稀有度、定位、
    势力、身高（英制原文）、声优（罗马字）、性别
  · data/morimens/huiji/zh-CN.json     —— 中文名（含 2.7.0 的四位本源唤醒体）
  · 剧情 NPC 手工整理：CV / 势力 取自 duel-story-npcs（见注释），头像在 assets/morimens/xp/

说明与取舍：
  · 三维分三档（按 63 位唤醒体的数值分布取最均衡的分界，见 CON/ATK/DEF_CUTS）。
  · 身高换算成厘米后分五档；「bēma」「?」这类给不出数字的留空，统计时自动跳过。
  · 克苏鲁原型（mythos）按社区考据（巴哈姆特讨论串）归类，只在有明确出处时才写；存疑归「人类·无原型」。
  · 剧情 NPC 没有界域 / 三维 / 身高 / 稀有度，这些维度留空，不硬凑。
  · 声优 46 个取值里大多数只对应 1 位角色，直接进回归会把 R² 拉虚，所以 attrs 里标 noProfile，
    只当筛选用，不参与「口味画像」的回归。

用法： python scripts/gen_morimens_xp_data.py
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SK = os.path.join(ROOT, "data", "morimens", "skeydb", "awakeners.json")
ZH = os.path.join(ROOT, "data", "morimens", "huiji", "zh-CN.json")
OUT = os.path.join(ROOT, "morimens-xp", "js", "data.js")

REALM_ZH = {
    "CHAOS": "混沌", "AEQUOR": "深海", "CARO": "血肉", "ULTRA": "超维",
}
REALM_ORDER = ["血肉", "深海", "混沌", "超维"]
ROLE_ZH = {"ASSAULT": "伤害型", "WARDEN": "防御型", "CHORUS": "辅助型"}
ROLE_ORDER = ["伤害型", "防御型", "辅助型", "剧情角色"]
FACTION_ORDER = ["愚者", "界外者", "混血者", "不可知者", "星之间", "万古之外", "门",
                 "弥萨格大学", "提灯教会", "雕塑家协会", "利莫里亚"]
RARITY_ZH = {"SSR": "SSR", "SR": "SR", "Genesis": "本源"}
RARITY_ORDER = ["SSR", "SR", "本源"]
FACTION_ZH = {
    "The Fools": "愚者",
    "Outlanders": "界外者",
    "Hybrid": "混血者",
    "The Unknowable": "不可知者",
    "Among the Stars": "星之间",
    "Out of the Aeon": "万古之外",
    "Gateway": "门",
}

# skeydb 的 profile.voiceActor（罗马字）→ 中文译名
CV_ZH = {
    "Itou Satsuki": "伊藤纱月",
    "Ishikawa Anna": "石川明日菜",
    "Yamamoto Ayano": "山本彩乃",
    "Ninomiya Yukino": "二宫雪乃",
    "Tamura Yukari": "田村由加莉",
    "Hoshino Keigo": "星乃圭吾",
    "Nanao Rin": "七绪凛",
    "Kato Shinya": "加藤慎也",
    "Fujisaki Momoko": "藤崎桃子",
    "Kunimi Kuruko": "国実久留子",
    "Maruna": "真瑠奈",
    "Koshimizu Ami": "小清水亚美",
    "Uotani Kayo": "鱼谷佳代",
    "Koyasu Takehito": "子安武人",
    "Miura Saki": "三浦小季",
    "Yamamoto Ai": "山本亚衣",
    "Kinoshita Akitsugu": "木下章嗣",
    "Nomiya Kazunori": "野宫一范",
    "Tachibana Yuki": "橘由纪",
    "Toba Yuko": "鸟羽优好",
    "Kosaka Honoka": "小坂帆夏",
    "Mori Erika": "盛惠里花",
    "Aoike Yuka": "青池优花",
    "Miyazono Miumi": "宫园美海",
    "Kitazaki Hitomi": "北崎瞳",
    "Hasegawa Ikumi": "长谷川育美",
    "Ouchi Akane": "大内茜",
    "Noto Mamiko": "能登麻美子",
    "Shoji Ayu": "东海林亚祐",
    "Otowa Rina": "音羽里奏",
    "Noda Takumi": "野田卓見",
    "Aizawa Mitsuaki": "逢沢光明",
    "Takanaka Yusei": "高仲佑星",
    "Kusunoki Taiten": "楠大典",
    "Okamoto Mika": "冈本美歌",
    "Morita Kaito": "森田绘音",
    "Honda Mariko": "本多真梨子",
    "Tanaka Rie": "田中理惠",
    "Matsumoto Nanami": "松元菜菜海",
    "Onishi Saori": "大西沙织",
    "Kawamura Midori": "川村绿",
    "Suwabe Junichi": "诹访部顺一",
    "Kugimiya Rie": "钉宫理惠",
    "Yuduki Kazuka": "优月和香",
    "Seki Tomokazu & Miyazono Miumi": "关智一&宫园美海",
}

# 克苏鲁原型（社区考据）。前缀是归类，后面是具体原型，写进卡面当彩蛋。
MYTHOS = {
    "24": ("外神", "阿布霍斯（Abhoth）"),
    "agrippa": ("旧日支配者", "艾霍特（Eihort）"),
    "aigis": ("旧日支配者", "加塔诺托亚（Ghatanothoa）"),
    "alva": ("人类·无原型", "巴尔塞偃月刀（武器拟人）"),
    "aurita": ("人类·无原型", "海月水母，非克苏鲁原型"),
    "caecus": ("神话生物", "深潜者（Deep One）"),
    "casiah": ("外神", "奈亚拉托提普化身（推测）"),
    "castor": ("人类·无原型", "双子座·卡斯托尔"),
    "celeste": ("旧神", "《白船》"),
    "clementine": ("神话生物", "夏盖虫族"),
    "corposant": ("旧神", "圣艾尔摩之火"),
    "daffodil": ("外神", "外神海德拉（Hydra）"),
    "doll": ("神话生物", "米·戈（Mi-go）"),
    "doresain": ("旧日支配者", "莫尔迪基安（Mordiggian）"),
    "erica": ("外神", "滴答人，奈亚拉托提普化身"),
    "faint": ("神话生物", "星之彩（Colour out of Space）"),
    "faros": ("人类·无原型", "灯塔"),
    "doll-inferno": ("神话生物", "米·戈（Mi-go）"),
    "helot-catena": ("神话生物", "修格斯（Shoggoth）"),
    "ramona-timeworn": ("外神", "犹格·索托斯"),
    "goliath": ("旧日支配者", "群鲨之父 / 达贡"),
    "hameln": ("旧日支配者", "特鲁宁布拉（Tru'nembra）"),
    "helot": ("神话生物", "修格斯（Shoggoth）"),
    "horla": ("人类·无原型", "莫泊桑《奥尔拉》（存疑）"),
    "jenkin": ("外神", "魔女屋中之梦（奈亚相关）"),
    "karen": ("神话生物", "格拉基的奴仆"),
    "kathigu-ra": ("旧日支配者", "克图格亚（Cthugha）"),
    "leigh": ("神话生物", "冷原人 + 星之精 + 乌素姆"),
    "lily": ("神话生物", "修格斯（Shoggoth）"),
    "liz": ("旧日支配者", "图尔兹查（Tulzscha）"),
    "lotan": ("人类·无原型", "利维坦（圣经巨兽）"),
    "miryam": ("外神", "深潜者母神海德拉"),
    "mouchette": ("人类·无原型", "联动《雾境序列》"),
    "murphy": ("旧日支配者", "克希拉（Cthylla）"),
    "murphy-fauxborn": ("旧日支配者", "克希拉（Cthylla）+ 波瑟芬妮"),
    "nautila": ("人类·无原型", "鹦鹉螺号"),
    "nymphaea": ("人类·无原型", "奥菲莉亚"),
    "ogier": ("神话生物", "无形之子（Formless Spawn）"),
    "pandia": ("神话生物", "月兽（Moon-Beast）"),
    "pickman": ("人类·无原型", "理查德·厄普顿·皮克曼"),
    "pollux": ("人类·无原型", "双子座·波吕克斯"),
    "ramona": ("外神", "犹格·索托斯"),
    "ryker": ("人类·无原型", "无明确原型（与奈亚相关）"),
    "salvador": ("人类·无原型", "耶稣 / 摩西十诫"),
    "sanga": ("旧日支配者", "受克苏鲁影响者"),
    "sorel": ("外神", "红衣女皇，奈亚拉托提普化身"),
    "tawil": ("外神", "犹格·索托斯"),
    "thais": ("外神", "莎布·尼古拉丝"),
    "tinct": ("神话生物", "星之彩 + 格赫罗斯"),
    "tulu": ("旧日支配者", "克苏鲁"),
    "uvhash": ("旧日支配者", "乌维哈希（Uvhash）"),
    "wanda": ("旧日支配者", "格拉基（Gla'aki）"),
    "winkle": ("神话生物", "伊斯之伟大种族"),
    "xu": ("外神", "肿胀之女，奈亚拉托提普化身"),
    "vortice": ("人类·无原型", "莫斯肯漩涡（存疑）"),
    "arachne": ("旧日支配者", "阿特拉克·纳卡 + 命运三女神"),
    "saya": ("神话生物", "黑山羊幼崽（疑似）"),
    "pontos": ("旧神", "诺登斯（Nodens）"),
    "lotan-cetarchon": ("人类·无原型", "利维坦（圣经巨兽）"),
    "caraboo": ("人类·无原型", "克拉克·阿什顿·史密斯（疑似）"),
    "ogier-oathbound": ("神话生物", "无形之子（Formless Spawn）"),
    "vivian": ("人类·无原型", "暂无明确原型"),
    "tulu-godking": ("旧日支配者", "克苏鲁"),
}
MYTHOS_ORDER = ["外神", "旧日支配者", "神话生物", "旧神", "人类·无原型"]

# 头像文件名和 slug 不一致的
PORTRAIT_FILE = {"24": "mason"}

# 三维分档阈值（低 < cut1；中 cut1..cut2；高 > cut2），由 63 位唤醒体分布取最均衡分界得到
CON_CUTS = (30, 34)    # 19 / 22 / 22
ATK_CUTS = (30, 35)    # 22 / 22 / 19
DEF_CUTS = (29, 32)    # 20 / 20 / 23
CON_WORDS = ["脆皮", "常人", "铁人"]
ATK_WORDS = ["刮痧", "均衡", "炮台"]
DEF_WORDS = ["玻璃", "中庸", "金刚"]

# 剧情 NPC（头像在 assets/morimens/xp/）
# cv / faction 取自 data/duel-story-npcs（灰机 wiki）与游戏内资料；威廉见 survivors-data「弥萨格大学的资深调查员」
NPCS = [
    # id, 名, 英文名, 性别, 势力, 声优, 头像文件, 原型（mythos, 说明）, 备注
    ("william", "威廉·德拉普尔", "William Drapur", "男", "弥萨格大学", "逢沢光明", "william.webp",
     ("人类·无原型", "《墙中之鼠》（H.P.洛夫克拉夫特）"), "弥萨格大学资深调查员，守密人的学长"),
    ("n", "N", "N", "不明", "", "", "n.webp", ("外神", "奈亚拉托提普"), "黑礼帽与红玫瑰的黑影"),
    ("keeper", "守密人", "The Keeper", "不明", "弥萨格大学", "", "keeper.webp", None, "玩家本人：弥萨格大学的调查员"),
    ("coalball", "小煤球", "Coalball", "不明", "弥萨格大学", "", "coalball.webp", None, "弥萨格大学的黑色小使魔"),
    ("leonora", "莉奥诺拉", "Leonora", "女", "弥萨格大学", "谷鹿未来", "npc-20.webp", None, "主角团"),
    ("sylvester", "西维斯特", "Sylvester", "男", "弥萨格大学", "森坪郁弥", "npc-21.webp", None, "主角团"),
    ("dexter", "德克斯特", "Dexter", "男", "弥萨格大学", "高仲佑星", "npc-11.webp", None, "序章「入学日」"),
    ("crozt", "诃勒特", "Crozt", "女", "弥萨格大学", "三浦小季", "npc-22.webp", None, "弥萨格大学"),
    ("nefraea", "涅芙蕾亚", "Nefraea", "女", "", "大西沙织", "npc-14.webp", None, "渊狱之蛛的主人"),
    ("juliette", "于丽埃特", "Juliette", "女", "提灯教会", "福尾美佳", "npc-00.webp", None, "调查行动第7章「欲河」"),
    ("sophia", "索菲亚·查兹坦", "Sophia Chastain", "女", "提灯教会", "", "npc-15.webp", None, "原生命教廷，后暗中加入提灯教会"),
    ("albino", "阿尔比诺", "Albino", "男", "提灯教会", "", "npc-25.webp", None, "后外派到雕塑家协会"),
    ("george", "乔治·罗杰斯", "George Rogers", "男", "雕塑家协会", "", "npc-17.webp", None, "愚痴者"),
    ("francis", "弗朗西斯·奥兹伍德", "Francis Oswald", "女", "雕塑家协会", "", "npc-10.webp", None, "调查行动第4章「于无声处」"),
    ("herbert", "赫伯特·罗森塔尔", "Herbert Rosenthal", "男", "雕塑家协会", "", "npc-23.webp", None, "雕塑家协会"),
    ("elsa", "艾尔莎", "Elsa", "女", "弥萨格大学", "", "npc-18.webp", None, "弥萨格大学"),
    ("sylvia", "茜尔维娅", "Sylvia", "女", "弥萨格大学", "", "npc-19.webp", None, "弥萨格大学"),
    ("deborah", "黛博拉", "Deborah", "女", "利莫里亚", "", "npc-26.webp", None, "万年前出身利莫里亚"),
]


def parse_height(s):
    """英制身高 → 厘米。给不出数字的（bēma / ?）返回 None。"""
    if not s:
        return None
    t = str(s).strip()
    if "bēma" in t or "bema" in t:
        return None
    t = t.lstrip("?？").lstrip("+").strip()
    m = re.match(r"(\d+)'\s*(\d+(?:\.\d+)?)?", t)
    if m:
        ft = int(m.group(1))
        inch = float(m.group(2) or 0)
        return round((ft * 12 + inch) * 2.54, 1)
    m = re.search(r"(\d+(?:\.\d+)?)\s*feet", t, re.I)
    if m:
        return round(float(m.group(1)) * 30.48, 1)
    return None


def height_bucket(cm):
    if cm is None:
        return ""
    if cm < 150:
        return "娇小"
    if cm < 165:
        return "适中"
    if cm < 180:
        return "高挑"
    if cm < 200:
        return "高大"
    return "巨躯"


def stat_word(v, cuts, words):
    if v < cuts[0]:
        return words[0]
    if v < cuts[1]:
        return words[1]
    return words[2]


def main():
    sk = json.load(open(SK, encoding="utf-8"))["records"]
    zh_recs = json.load(open(ZH, encoding="utf-8"))["records"]
    zh_by_slug = {r["slug"]: r["name"] for r in zh_recs}

    items = []
    for r in sk:
        slug = r["slug"]
        prof = r.get("profile") or {}
        st = r.get("baseStatsLv1") or {}
        realm = REALM_ZH.get(r["realm"], "")
        role = ROLE_ZH.get(r["type"], "")
        rarity = RARITY_ZH.get(r["rarity"], "")
        faction = FACTION_ZH.get(r["faction"], "")
        gender = {"Male": "男", "Female": "女"}.get(prof.get("gender"), "")
        hcm = parse_height(prof.get("height"))
        hb = height_bucket(hcm)
        con, atk, de = st.get("CON"), st.get("ATK"), st.get("DEF")
        va = CV_ZH.get(prof.get("voiceActor") or "", "")
        my = MYTHOS.get(slug)
        attrs = {
            "realm": realm,
            "role": role,
            "rarity": rarity,
            "gender": gender,
            "height": hb,
            "con": stat_word(con, CON_CUTS, CON_WORDS) if con is not None else "",
            "atk": stat_word(atk, ATK_CUTS, ATK_WORDS) if atk is not None else "",
            "def": stat_word(de, DEF_CUTS, DEF_WORDS) if de is not None else "",
            "faction": faction,
            "mythos": my[0] if my else "",
            "voice": va,
        }
        fname = PORTRAIT_FILE.get(slug, slug)
        items.append({
            "id": slug,
            "name": zh_by_slug.get(slug, r.get("name") or slug),
            "en": r.get("name") or "",
            "kind": "awakener",
            "img": f"../assets/morimens/portraits/{fname}.webp",
            "meta": " · ".join(x for x in [realm, role, rarity] if x),
            "proto": my[1] if my else "",
            "heightCm": hcm,
            "heightText": (prof.get("height") or "").strip(),
            "stats": {"CON": con, "ATK": atk, "DEF": de},
            "birthday": "",
            "attrs": attrs,
        })

    for (nid, name, en, gender, faction, cv, img, my, note) in NPCS:
        items.append({
            "id": "npc-" + nid,
            "name": name,
            "en": en,
            "kind": "npc",
            "img": f"../assets/morimens/xp/{img}",
            "meta": " · ".join(["剧情角色", faction or "未定"]),
            "proto": my[1] if my else "",
            "note": note,
            "attrs": {
                "realm": "", "role": "剧情角色", "rarity": "", "gender": gender,
                "height": "", "con": "", "atk": "", "def": "",
                "faction": faction, "mythos": my[0] if my else "", "voice": cv,
            },
        })

    # 取值顺序：先按预设顺序，再补全集里出现但预设没有的（按出现次数降序）
    def values_for(key, order):
        cnt = {}
        for it in items:
            v = it["attrs"].get(key) or ""
            if v:
                cnt[v] = cnt.get(v, 0) + 1
        out = [v for v in order if v in cnt]
        rest = [v for v in cnt if v not in out]
        rest.sort(key=lambda v: (-cnt[v], v))
        return out + rest

    attrs_meta = [
        {"key": "realm", "label": "界域", "code": "R", "values": values_for("realm", REALM_ORDER)},
        {"key": "role", "label": "定位", "code": "O", "values": values_for("role", ROLE_ORDER)},
        {"key": "rarity", "label": "稀有度", "code": "Q", "values": values_for("rarity", RARITY_ORDER)},
        {"key": "gender", "label": "性别", "code": "G", "values": values_for("gender", ["女", "男", "不明"])},
        {"key": "height", "label": "身高", "code": "H", "values": values_for("height", ["娇小", "适中", "高挑", "高大", "巨躯"])},
        {"key": "con", "label": "体质", "code": "C", "values": values_for("con", CON_WORDS)},
        {"key": "atk", "label": "攻击", "code": "A", "values": values_for("atk", ATK_WORDS)},
        {"key": "def", "label": "防御", "code": "D", "values": values_for("def", DEF_WORDS)},
        {"key": "faction", "label": "势力", "code": "F", "values": values_for("faction", FACTION_ORDER)},
        {"key": "mythos", "label": "克苏鲁原型", "code": "M", "values": values_for("mythos", MYTHOS_ORDER)},
        {"key": "voice", "label": "声优", "code": "V", "noProfile": True, "values": values_for("voice", [])},
    ]

    dataset = {
        "id": "morimens",
        "title": "忘却前夜",
        "reportTitle": "忘却前夜XP报告",
        "shortTitle": "位",
        "unit": "位",
        "datasetLabel": "选角色范围",
        "intro": "63 位《忘却前夜》唤醒体，加上 18 位剧情角色与守密人——从界域、三维、势力、声优一路细到克苏鲁原型，只看你更愿意把谁留在身边。",
        "credit": "数据来自 SKeyDB（dansa，CC-BY-NC-SA-4.0）与忘却前夜中文维基；克苏鲁原型考据参考社区讨论 · 爱好者制作的非官方工具",
        "attrs": attrs_meta,
        "tierNames": ["夯", "顶级", "人上人", "一般", "拉完了"],
        "tierSubs": ["前 5%", "前 20%", "中上", "中下", "后 20%"],
        "tierProps": [0.05, 0.15, 0.30, 0.30, 0.20],
        "items": items,
    }

    js = (
        "/* 忘忘看报 · 忘却前夜 XP 排名鉴定 —— 数据集（由 scripts/gen_morimens_xp_data.py 生成，别手改）\n"
        "   唤醒体 %d 位 + 剧情角色 %d 位；界域 / 定位 / 稀有度 / 性别 / 身高 / 三维 / 势力 / 克苏鲁原型 / 声优。 */\n"
        % (sum(1 for i in items if i["kind"] == "awakener"), sum(1 for i in items if i["kind"] == "npc"))
        + "(function (root) {\n  root.DATASET = "
        + json.dumps(dataset, ensure_ascii=False, indent=2)
        + ";\n})(typeof window !== \"undefined\" ? window : globalThis);\n"
    )
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(js)
    print("wrote", OUT, len(js), "bytes,", len(items), "items")
    for a in attrs_meta:
        vals = a["values"]
        print(f"  {a['label']:<6} {len(vals):>2} 值: " + ", ".join(vals[:10]) + (" …" if len(vals) > 10 else ""))


if __name__ == "__main__":
    main()
