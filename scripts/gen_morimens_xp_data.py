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
  · 出场率（usage）取自 data/morimens/xp/usage.json（scripts/gen_morimens_xp_usage.mjs 生成，
    最新一期融灾 Top 2000 的队伍出场率），按 ≥10 / 5 / 3 / 1.5 / <1.5 分五档；剧情 NPC 没有该项。
  · 外观 XP 要素（发色 / 瞳色 / 触手 / 断肢 / 异色皮 / 非人形态 / 兽化 / 遮蔽 / 纹身印记）逐张看立绘标注，
    以立绘上能看清的为准；「无」也显式写出来，方便当二值维度进回归。
  · 体重取 SKeyDB profile.weight 换算成公斤后分六档（? / mina / 多形态 / 不可测的留空）；
    称号权重（titleWeight）把势力大幅降权，界域 / 发色 / 瞳色 / 性别 / 身高 / 体重等角色自身属性加权。
  · 剧情 NPC 没有界域 / 三维 / 身高，这些维度留空，不硬凑；稀有度统一记为「NPC」。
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
USAGE = os.path.join(ROOT, "data", "morimens", "xp", "usage.json")
OUT = os.path.join(ROOT, "morimens-xp", "js", "data.js")

REALM_ZH = {
    "CHAOS": "混沌", "AEQUOR": "深海", "CARO": "血肉", "ULTRA": "超维",
}
REALM_ORDER = ["血肉", "深海", "混沌", "超维"]
ROLE_ZH = {"ASSAULT": "伤害型", "WARDEN": "防御型", "CHORUS": "辅助型"}
ROLE_ORDER = ["伤害型", "防御型", "辅助型", "剧情角色"]
FACTION_ORDER = ["愚者", "界外者", "混血者", "不可知者", "星之间", "万古之外", "门",
                 "弥萨格大学", "提灯教会", "雕塑家协会", "利莫里亚"]
# 稀有度细分：SKeyDB 的 rarity 只有 SSR / SR / Genesis，限定与否在 availabilityType 里
#   LIMITED_ASTRAL_REIGN = 星辰篇限定，LIMITED_FADED_LEGACY = 忘却篇限定，
#   PERMANENT / WELFARE = 常驻（WELFARE 的 SSR 也归常驻池；本源形态单独一档）
RARITY_ORDER = ["星辰篇限定SSR", "忘却篇限定SSR", "常驻SSR", "SR", "本源形态", "NPC"]


def rarity_label(rec):
    rarity = rec.get("rarity")
    if rarity == "Genesis":
        return "本源形态"
    if rarity == "SR":
        return "SR"
    av = rec.get("availabilityType")
    if av == "LIMITED_ASTRAL_REIGN":
        return "星辰篇限定SSR"
    if av == "LIMITED_FADED_LEGACY":
        return "忘却篇限定SSR"
    return "常驻SSR"

# 出场率分档（百分比，闭区间下界）
USAGE_CUTS = (1.5, 3.0, 5.0, 10.0)
USAGE_WORDS = ["冷门", "小众", "常驻", "热门", "顶流"]

# 外观 XP 要素
HAIR_ORDER = ["白发", "黑发", "金发", "红发", "蓝发", "绿发", "粉发", "紫发", "棕发", "其他"]
EYE_ORDER = ["红瞳", "金瞳", "蓝瞳", "绿瞳", "紫瞳", "黑瞳", "异色瞳", "无瞳"]
# (key, 维度名, 无这一侧的取值, 有这一侧的取值, 称号用词)
FEATURE_DIMS = [
    ("tentacle", "触手", "无触手", "有触手", "触手"),
    ("amputation", "断肢", "无断肢", "有断肢", "断肢"),
    ("oddskin", "异色皮", "普通肤色", "异色皮", "异色皮"),
    ("monster", "非人形态", "人形", "非人形态", "人外"),
    ("beast", "兽化", "无兽化", "兽化特征", "兽化"),
    ("cover", "遮蔽", "露脸", "遮蔽", "遮蔽"),
    ("markings", "纹身印记", "无纹身", "纹身印记", "纹身"),
]
YES, NO = "有", "无"

# 逐张立绘目测标注：slug -> (发色, 瞳色, 特殊要素集合)
# 特殊要素集合取自 FEATURE_DIMS 的 key；看不清 / 不算就写空集合。
XP_TAGS = {
    "24": ("棕发", "金瞳", set()),
    "agrippa": ("白发", "紫瞳", {"beast", "markings"}),
    "aigis": ("蓝发", "无瞳", set()),
    "alva": ("金发", "金瞳", {"amputation"}),
    "aurita": ("白发", "蓝瞳", set()),
    "caecus": ("粉发", "蓝瞳", {"oddskin"}),
    "casiah": ("棕发", "绿瞳", set()),
    "castor": ("白发", "蓝瞳", set()),
    "celeste": ("粉发", "无瞳", set()),
    "clementine": ("蓝发", "金瞳", set()),
    "corposant": ("白发", "蓝瞳", set()),
    "daffodil": ("白发", "紫瞳", set()),
    "doll": ("粉发", "红瞳", set()),
    "doresain": ("黑发", "无瞳", {"oddskin", "monster"}),
    "erica": ("白发", "红瞳", set()),
    "faint": ("白发", "蓝瞳", set()),
    "faros": ("其他", "无瞳", {"monster"}),
    "doll-inferno": ("红发", "红瞳", set()),
    "helot-catena": ("蓝发", "红瞳", {"tentacle", "amputation", "oddskin", "monster"}),
    "ramona-timeworn": ("白发", "无瞳", {"cover"}),
    "goliath": ("白发", "蓝瞳", {"oddskin", "monster"}),
    "hameln": ("白发", "无瞳", set()),
    "helot": ("白发", "红瞳", {"tentacle", "oddskin", "monster"}),
    "horla": ("白发", "金瞳", {"tentacle"}),
    "jenkin": ("绿发", "无瞳", {"beast", "markings"}),
    "karen": ("蓝发", "金瞳", set()),
    "kathigu-ra": ("金发", "金瞳", set()),
    "leigh": ("白发", "红瞳", {"tentacle", "oddskin"}),
    "lily": ("黑发", "金瞳", {"tentacle", "oddskin", "monster"}),
    "liz": ("白发", "蓝瞳", set()),
    "lotan": ("蓝发", "金瞳", set()),
    "miryam": ("黑发", "红瞳", set()),
    "mouchette": ("白发", "红瞳", set()),
    "murphy": ("白发", "红瞳", {"tentacle"}),
    "murphy-fauxborn": ("白发", "红瞳", {"tentacle", "monster"}),
    "nautila": ("红发", "金瞳", set()),
    "nymphaea": ("黑发", "无瞳", {"oddskin", "monster"}),
    "ogier": ("金发", "蓝瞳", {"tentacle", "monster"}),
    "pandia": ("白发", "红瞳", set()),
    "pickman": ("白发", "红瞳", set()),
    "pollux": ("黑发", "无瞳", {"markings"}),
    "ramona": ("白发", "金瞳", set()),
    "ryker": ("其他", "金瞳", {"oddskin", "monster", "beast"}),
    "salvador": ("白发", "无瞳", {"cover"}),
    "sanga": ("白发", "红瞳", {"tentacle", "oddskin"}),
    "sorel": ("白发", "红瞳", set()),
    "tawil": ("白发", "无瞳", set()),
    "thais": ("金发", "红瞳", {"cover"}),
    "tinct": ("白发", "无瞳", {"oddskin", "monster"}),
    "tulu": ("金发", "无瞳", set()),
    "uvhash": ("白发", "红瞳", {"oddskin", "monster"}),
    "wanda": ("白发", "无瞳", {"oddskin", "monster", "beast"}),
    "winkle": ("红发", "金瞳", set()),
    "xu": ("黑发", "蓝瞳", set()),
    "vortice": ("白发", "红瞳", {"tentacle", "oddskin"}),
    "arachne": ("粉发", "无瞳", set()),
    "saya": ("绿发", "绿瞳", set()),
    "pontos": ("白发", "无瞳", set()),
    "lotan-cetarchon": ("红发", "蓝瞳", {"amputation", "monster", "beast"}),
    "caraboo": ("金发", "红瞳", {"beast"}),
    "ogier-oathbound": ("金发", "蓝瞳", {"tentacle", "monster"}),
    "vivian": ("黑发", "无瞳", set()),
    "tulu-godking": ("白发", "无瞳", {"tentacle", "oddskin", "monster"}),
    # 剧情 NPC
    "npc-william": ("金发", "蓝瞳", set()),
    "npc-n": ("其他", "无瞳", {"oddskin", "monster"}),
    "npc-coalball": ("其他", "黑瞳", {"oddskin", "monster"}),
    "npc-leonora": ("绿发", "绿瞳", set()),
    "npc-sylvester": ("白发", "绿瞳", set()),
    "npc-dexter": ("棕发", "黑瞳", set()),
    "npc-crozt": ("白发", "黑瞳", set()),
    "npc-nefraea": ("白发", "红瞳", set()),
    "npc-juliette": ("白发", "蓝瞳", set()),
    "npc-sophia": ("黑发", "黑瞳", set()),
    "npc-albino": ("金发", "黑瞳", set()),
    "npc-george": ("金发", "无瞳", {"cover"}),
    "npc-francis": ("黑发", "金瞳", {"cover"}),
    "npc-herbert": ("白发", "异色瞳", {"markings"}),
    "npc-elsa": ("粉发", "绿瞳", set()),
    "npc-sylvia": ("白发", "无瞳", set()),
    "npc-deborah": ("黑发", "紫瞳", set()),
}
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


WEIGHT_ORDER = ["轻盈", "纤细", "匀称", "厚实", "沉重", "巨物"]
WEIGHT_CUTS = (45.0, 55.0, 65.0, 80.0, 500.0)


def parse_weight(s):
    """英制 / 公制体重 → 公斤。给不出可靠数字的（? / mina / 多形态 / 不可测）返回 None。"""
    if not s:
        return None
    t = str(s).strip().lower()
    if not re.search(r"\d", t):
        return None
    if "?" in t or "italic" in t or "not applicable" in t or "unmeasurable" in t:
        return None
    if "mina" in t or "/" in t:
        return None
    m = re.match(r"([\d.]+)\s*(lbs?|pounds?)\b", t)
    if m:
        return round(float(m.group(1)) * 0.45359237, 1)
    m = re.match(r"([\d.]+)\s*(kg|kilograms?)\b", t)
    if m:
        return round(float(m.group(1)), 1)
    m = re.match(r"([\d.]+)\s*(ton|tons|t)\b", t)
    if m:
        return round(float(m.group(1)) * 1000, 1)
    return None


def weight_bucket(kg):
    if kg is None:
        return ""
    cuts = WEIGHT_CUTS
    words = WEIGHT_ORDER
    for i, c in enumerate(cuts):
        if kg < c:
            return words[i]
    return words[-1]


def stat_word(v, cuts, words):
    if v < cuts[0]:
        return words[0]
    if v < cuts[1]:
        return words[1]
    return words[2]


def usage_word(rate):
    if rate is None:
        return ""
    cuts = USAGE_CUTS
    if rate < cuts[0]:
        return USAGE_WORDS[0]
    if rate < cuts[1]:
        return USAGE_WORDS[1]
    if rate < cuts[2]:
        return USAGE_WORDS[2]
    if rate < cuts[3]:
        return USAGE_WORDS[3]
    return USAGE_WORDS[4]


def main():
    sk = json.load(open(SK, encoding="utf-8"))["records"]
    zh_recs = json.load(open(ZH, encoding="utf-8"))["records"]
    zh_by_slug = {r["slug"]: r["name"] for r in zh_recs}
    usage = json.load(open(USAGE, encoding="utf-8"))
    usage_rates = usage.get("rates") or {}

    items = []
    for r in sk:
        slug = r["slug"]
        prof = r.get("profile") or {}
        st = r.get("baseStatsLv1") or {}
        realm = REALM_ZH.get(r["realm"], "")
        role = ROLE_ZH.get(r["type"], "")
        rarity = rarity_label(r)
        faction = FACTION_ZH.get(r["faction"], "")
        gender = {"Male": "男", "Female": "女"}.get(prof.get("gender"), "")
        hcm = parse_height(prof.get("height"))
        hb = height_bucket(hcm)
        con, atk, de = st.get("CON"), st.get("ATK"), st.get("DEF")
        va = CV_ZH.get(prof.get("voiceActor") or "", "")
        my = MYTHOS.get(slug)
        rate = usage_rates.get(slug)
        hair, eye, feats = XP_TAGS.get(slug, ("", "", set()))
        wkg = parse_weight(prof.get("weight"))
        wb = weight_bucket(wkg)
        attrs = {
            "realm": realm,
            "role": role,
            "rarity": rarity,
            "usage": usage_word(rate),
            "gender": gender,
            "height": hb,
            "weight": wb,
            "con": stat_word(con, CON_CUTS, CON_WORDS) if con is not None else "",
            "atk": stat_word(atk, ATK_CUTS, ATK_WORDS) if atk is not None else "",
            "def": stat_word(de, DEF_CUTS, DEF_WORDS) if de is not None else "",
            "faction": faction,
            "mythos": my[0] if my else "",
            "hair": hair,
            "eye": eye,
            "voice": va,
        }
        for key, _label, no_w, yes_w, _tw in FEATURE_DIMS:
            attrs[key] = yes_w if key in feats else no_w
        fname = PORTRAIT_FILE.get(slug, slug)
        items.append({
            "id": slug,
            "name": zh_by_slug.get(slug, r.get("name") or slug),
            "en": r.get("name") or "",
            "kind": "awakener",
            "img": f"../assets/morimens/portraits/{fname}.webp",
            "card": f"../assets/morimens/cards/{fname}.webp",
            "meta": " · ".join(x for x in [realm, role, rarity] if x),
            "proto": my[1] if my else "",
            "heightCm": hcm,
            "heightText": (prof.get("height") or "").strip(),
            "stats": {"CON": con, "ATK": atk, "DEF": de},
            "usageRate": rate,
            "birthday": "",
            "attrs": attrs,
        })

    for (nid, name, en, gender, faction, cv, img, my, note) in NPCS:
        iid = "npc-" + nid
        hair, eye, feats = XP_TAGS.get(iid, ("", "", set()))
        attrs = {
            "realm": "", "role": "剧情角色", "rarity": "NPC", "usage": "", "gender": gender,
            "height": "", "weight": "", "con": "", "atk": "", "def": "",
            "faction": faction, "mythos": my[0] if my else "",
            "hair": hair, "eye": eye, "voice": cv,
        }
        for key, _label, no_w, yes_w, _tw in FEATURE_DIMS:
            attrs[key] = yes_w if key in feats else no_w
        items.append({
            "id": iid,
            "name": name,
            "en": en,
            "kind": "npc",
            "img": f"../assets/morimens/xp/{img}",
            "card": "",
            "meta": " · ".join(["剧情角色", faction or "未定"]),
            "proto": my[1] if my else "",
            "note": note,
            "usageRate": None,
            "attrs": attrs,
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

    hint_usage = (
        "按第 %d 期融灾 Top 2000 的队伍出场率分档（≥10%% 顶流 · 5–10%% 热门 · 3–5%% 常驻 · "
        "1.5–3%% 小众 · <1.5%% 冷门），仅唤醒体有数据" % usage.get("season", 75)
    )
    # 称号权重：角色自身属性（界域 / 发色 / 瞳色 / 性别 / 身高 / 体重 / 三维 / 外观）加权，
    # 势力这种取值多、组间跨度天然偏大的背景属性大幅降权（只保留少量存在感）。
    TITLE_WEIGHTS = {
        "realm": 1.5, "hair": 1.5, "eye": 1.5, "height": 1.35, "weight": 1.3,
        "gender": 1.0, "role": 0.85, "rarity": 0.45,
        "con": 0.6, "atk": 0.6, "def": 0.6,
        "tentacle": 1.3, "amputation": 1.3, "oddskin": 1.3, "monster": 1.3,
        "beast": 1.3, "cover": 1.25, "markings": 1.25,
        "mythos": 0.55, "usage": 0.5, "faction": 0.12,
    }
    VALUE_TITLES = {
        "gender": {"女": "女性", "男": "男性", "不明": "神秘"},
        "height": {"适中": "匀称"},
        "role": {"伤害型": "输出", "防御型": "坦克", "辅助型": "辅助", "剧情角色": "剧情"},
        "rarity": {"星辰篇限定SSR": "星辰限定", "忘却篇限定SSR": "忘却限定",
                   "常驻SSR": "常驻", "SR": "SR", "本源形态": "本源"},
    }
    # 不适合单独拼成「X控」的取值（太泛 / 小样本 / 不是角色自身特征）
    TITLE_EXCLUDE = {
        "gender": ["不明"],
    }
    TITLE_MIN_N = {}
    def attr_meta(key, label, code, values, **extra):
        m = {"key": key, "label": label, "code": code, "values": values}
        if key in TITLE_WEIGHTS:
            m["titleWeight"] = TITLE_WEIGHTS[key]
        if key in VALUE_TITLES:
            m["valueTitle"] = {v: VALUE_TITLES[key][v] for v in values if v in VALUE_TITLES[key]}
        if key in TITLE_EXCLUDE:
            m["titleExclude"] = TITLE_EXCLUDE[key]
        if key in TITLE_MIN_N:
            m["titleMinN"] = TITLE_MIN_N[key]
        m.update(extra)
        return m

    attrs_meta = [
        attr_meta("realm", "界域", "R", values_for("realm", REALM_ORDER)),
        attr_meta("role", "定位", "O", values_for("role", ROLE_ORDER)),
        attr_meta("rarity", "稀有度", "Q", values_for("rarity", RARITY_ORDER)),
        attr_meta("usage", "出场率", "U", values_for("usage", USAGE_WORDS[::-1]),
                  alias="强度党", hint=hint_usage),
        attr_meta("gender", "性别", "G", values_for("gender", ["女", "男", "不明"])),
        attr_meta("height", "身高", "H", values_for("height", ["娇小", "适中", "高挑", "高大", "巨躯"])),
        attr_meta("weight", "体重", "W", values_for("weight", WEIGHT_ORDER)),
        attr_meta("con", "体质", "C", values_for("con", CON_WORDS)),
        attr_meta("atk", "攻击", "A", values_for("atk", ATK_WORDS)),
        attr_meta("def", "防御", "D", values_for("def", DEF_WORDS)),
        attr_meta("faction", "势力", "F", values_for("faction", FACTION_ORDER)),
        attr_meta("mythos", "克苏鲁原型", "M", values_for("mythos", MYTHOS_ORDER)),
        attr_meta("hair", "发色", "I", values_for("hair", HAIR_ORDER)),
        attr_meta("eye", "瞳色", "E", values_for("eye", EYE_ORDER)),
    ]
    for key, label, no_w, yes_w, tw in FEATURE_DIMS:
        attrs_meta.append(attr_meta(
            key, label, key[0].upper(), [no_w, yes_w], valueTitle={yes_w: tw},
        ))
    attrs_meta.append(
        attr_meta("voice", "声优", "V", values_for("voice", []), noProfile=True)
    )

    n_aw = sum(1 for i in items if i["kind"] == "awakener")
    n_npc = sum(1 for i in items if i["kind"] == "npc")
    dataset = {
        "id": "morimens",
        "title": "忘却前夜",
        "reportTitle": "忘却前夜XP报告",
        "shortTitle": "位",
        "unit": "位",
        "datasetLabel": "选角色范围",
        "intro": f"{n_aw} 位《忘却前夜》唤醒体，加上 {n_npc} 位剧情角色——从界域、发色、瞳色、性别、"
                 "身高体重与三维，到势力、声优、强度出场率、克苏鲁原型和触手断肢异色皮，只看你更愿意把谁留在身边。",
        "credit": "数据来自 SKeyDB（dansa，CC-BY-NC-SA-4.0）、忘却前夜中文维基与融灾出场率数据；"
                  "克苏鲁原型考据参考社区讨论 · 外观要素按立绘标注 · 爱好者制作的非官方工具",
        "attrs": attrs_meta,
        "tierNames": ["夯", "顶级", "人上人", "一般", "拉完了"],
        "tierSubs": ["前 5%", "前 20%", "中上", "中下", "后 20%"],
        "tierProps": [0.05, 0.15, 0.30, 0.30, 0.20],
        "items": items,
    }

    # 数据文件压缩：attrs 的键名只写一次，条目用短数组，运行时再还原成对象（对下游代码透明）。
    attr_keys = [a["key"] for a in attrs_meta]
    rows = []
    for it in items:
        img = it["img"]
        if img.startswith("../assets/morimens/portraits/"):
            kind, img_file = "p", img[len("../assets/morimens/portraits/"):]
        else:
            kind, img_file = "x", img[len("../assets/morimens/xp/"):]
        card = it.get("card") or ""
        card_file = card[len("../assets/morimens/cards/"):] if card else ""
        rows.append([
            it["id"], it["name"], kind, img_file, card_file, it["meta"],
            [it["attrs"].get(k, "") for k in attr_keys],
        ])
    head = {
        "id": dataset["id"], "title": dataset["title"], "reportTitle": dataset["reportTitle"],
        "shortTitle": dataset["shortTitle"], "unit": dataset["unit"],
        "datasetLabel": dataset["datasetLabel"], "intro": dataset["intro"],
        "credit": dataset["credit"], "tierNames": dataset["tierNames"],
        "tierSubs": dataset["tierSubs"], "tierProps": dataset["tierProps"],
    }
    compact = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    js = (
        "/* 忘忘看报 · 忘却前夜 XP 排名鉴定 —— 数据集（由 scripts/gen_morimens_xp_data.py 生成，别手改）\n"
        "   唤醒体 %d 位 + 剧情角色 %d 位；界域 / 定位 / 稀有度 / 出场率 / 性别 / 身高 / 体重 / 三维 / 势力 / "
        "克苏鲁原型 / 发色 / 瞳色 / 外观要素 / 声优。 */\n"
        % (n_aw, n_npc)
        + "(function (root) {\n"
        + "  var K=" + compact(attr_keys) + ";\n"
        + "  var HEAD=" + compact(head) + ";\n"
        + "  var META=" + compact(attrs_meta) + ";\n"
        + "  var ROWS=" + compact(rows) + ";\n"
        + "  var items=ROWS.map(function(r){\n"
        + "    var a={}; for(var i=0;i<K.length;i++) a[K[i]]=r[6][i]||\"\";\n"
        + "    return {id:r[0],name:r[1],img:(r[2]===\"p\"?\"../assets/morimens/portraits/\":\"../assets/morimens/xp/\")+r[3],"
        + "card:r[4]?\"../assets/morimens/cards/\"+r[4]:\"\",meta:r[5],attrs:a};\n"
        + "  });\n"
        + "  root.DATASET=Object.assign({},HEAD,{attrs:META,items:items});\n"
        + "})(typeof window !== \"undefined\" ? window : globalThis);\n"
    )
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(js)
    print("wrote", OUT, len(js), "bytes,", len(items), "items")
    for a in attrs_meta:
        vals = a["values"]
        print(f"  {a['label']:<6} {len(vals):>2} 值: " + ", ".join(vals[:10]) + (" …" if len(vals) > 10 else ""))


if __name__ == "__main__":
    main()
