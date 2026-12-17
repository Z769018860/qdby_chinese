/* 忘忘看报 · 忘却前夜 XP 排名鉴定 —— 数据集（由 scripts/gen_morimens_xp_data.py 生成，别手改）
   唤醒体 63 位 + 剧情角色 18 位；界域 / 定位 / 稀有度 / 性别 / 身高 / 三维 / 势力 / 克苏鲁原型 / 声优。 */
(function (root) {
  root.DATASET = {
  "id": "morimens",
  "title": "忘却前夜",
  "reportTitle": "忘却前夜XP报告",
  "shortTitle": "位",
  "unit": "位",
  "datasetLabel": "选角色范围",
  "intro": "63 位《忘却前夜》唤醒体，加上 18 位剧情角色与守密人——从界域、三维、势力、声优一路细到克苏鲁原型，只看你更愿意把谁留在身边。",
  "credit": "数据来自 SKeyDB（dansa，CC-BY-NC-SA-4.0）与忘却前夜中文维基；克苏鲁原型考据参考社区讨论 · 爱好者制作的非官方工具",
  "attrs": [
    {
      "key": "realm",
      "label": "界域",
      "code": "R",
      "values": [
        "血肉",
        "深海",
        "混沌",
        "超维"
      ]
    },
    {
      "key": "role",
      "label": "定位",
      "code": "O",
      "values": [
        "伤害型",
        "防御型",
        "辅助型",
        "剧情角色"
      ]
    },
    {
      "key": "rarity",
      "label": "稀有度",
      "code": "Q",
      "values": [
        "SSR",
        "SR",
        "本源"
      ]
    },
    {
      "key": "gender",
      "label": "性别",
      "code": "G",
      "values": [
        "女",
        "男",
        "不明"
      ]
    },
    {
      "key": "height",
      "label": "身高",
      "code": "H",
      "values": [
        "娇小",
        "适中",
        "高挑",
        "高大",
        "巨躯"
      ]
    },
    {
      "key": "con",
      "label": "体质",
      "code": "C",
      "values": [
        "脆皮",
        "常人",
        "铁人"
      ]
    },
    {
      "key": "atk",
      "label": "攻击",
      "code": "A",
      "values": [
        "刮痧",
        "均衡",
        "炮台"
      ]
    },
    {
      "key": "def",
      "label": "防御",
      "code": "D",
      "values": [
        "玻璃",
        "中庸",
        "金刚"
      ]
    },
    {
      "key": "faction",
      "label": "势力",
      "code": "F",
      "values": [
        "愚者",
        "界外者",
        "混血者",
        "不可知者",
        "星之间",
        "万古之外",
        "门",
        "弥萨格大学",
        "提灯教会",
        "雕塑家协会",
        "利莫里亚"
      ]
    },
    {
      "key": "mythos",
      "label": "克苏鲁原型",
      "code": "M",
      "values": [
        "外神",
        "旧日支配者",
        "神话生物",
        "旧神",
        "人类·无原型"
      ]
    },
    {
      "key": "voice",
      "label": "声优",
      "code": "V",
      "noProfile": true,
      "values": [
        "国実久留子",
        "山本亚衣",
        "宫园美海",
        "音羽里奏",
        "七绪凛",
        "三浦小季",
        "二宫雪乃",
        "伊藤纱月",
        "大西沙织",
        "橘由纪",
        "田村由加莉",
        "真瑠奈",
        "藤崎桃子",
        "逢沢光明",
        "高仲佑星",
        "鱼谷佳代",
        "东海林亚祐",
        "优月和香",
        "关智一&宫园美海",
        "冈本美歌",
        "加藤慎也",
        "北崎瞳",
        "大内茜",
        "子安武人",
        "小坂帆夏",
        "小清水亚美",
        "山本彩乃",
        "川村绿",
        "星乃圭吾",
        "木下章嗣",
        "本多真梨子",
        "松元菜菜海",
        "森坪郁弥",
        "森田绘音",
        "楠大典",
        "田中理惠",
        "盛惠里花",
        "石川明日菜",
        "福尾美佳",
        "能登麻美子",
        "诹访部顺一",
        "谷鹿未来",
        "野宫一范",
        "野田卓見",
        "钉宫理惠",
        "长谷川育美",
        "青池优花",
        "鸟羽优好"
      ]
    }
  ],
  "tierNames": [
    "夯",
    "顶级",
    "人上人",
    "一般",
    "拉完了"
  ],
  "tierSubs": [
    "前 5%",
    "前 20%",
    "中上",
    "中下",
    "后 20%"
  ],
  "tierProps": [
    0.05,
    0.15,
    0.3,
    0.3,
    0.2
  ],
  "items": [
    {
      "id": "24",
      "name": "「24」",
      "en": "\"24\"",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/mason.webp",
      "meta": "混沌 · 伤害型 · SSR",
      "proto": "阿布霍斯（Abhoth）",
      "heightCm": 167.6,
      "heightText": "5'6''",
      "stats": {
        "CON": 35,
        "ATK": 45,
        "DEF": 20
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "铁人",
        "atk": "炮台",
        "def": "玻璃",
        "faction": "混血者",
        "mythos": "外神",
        "voice": "伊藤纱月"
      }
    },
    {
      "id": "agrippa",
      "name": "阿格里帕",
      "en": "Agrippa",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/agrippa.webp",
      "meta": "血肉 · 防御型 · SSR",
      "proto": "艾霍特（Eihort）",
      "heightCm": 157.5,
      "heightText": "5'2''",
      "stats": {
        "CON": 35,
        "ATK": 30,
        "DEF": 36
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "适中",
        "con": "铁人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "界外者",
        "mythos": "旧日支配者",
        "voice": "石川明日菜"
      }
    },
    {
      "id": "aigis",
      "name": "艾继丝",
      "en": "Aigis",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/aigis.webp",
      "meta": "血肉 · 辅助型 · SSR",
      "proto": "加塔诺托亚（Ghatanothoa）",
      "heightCm": 137.2,
      "heightText": "4'6''",
      "stats": {
        "CON": 27,
        "ATK": 32,
        "DEF": 29
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "娇小",
        "con": "脆皮",
        "atk": "均衡",
        "def": "中庸",
        "faction": "混血者",
        "mythos": "旧日支配者",
        "voice": "山本彩乃"
      }
    },
    {
      "id": "alva",
      "name": "艾尔瓦",
      "en": "Alva",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/alva.webp",
      "meta": "混沌 · 防御型 · SSR",
      "proto": "巴尔塞偃月刀（武器拟人）",
      "heightCm": 172.7,
      "heightText": "5'8''",
      "stats": {
        "CON": 32,
        "ATK": 34,
        "DEF": 37
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "常人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "界外者",
        "mythos": "人类·无原型",
        "voice": "二宫雪乃"
      }
    },
    {
      "id": "aurita",
      "name": "奥瑞塔",
      "en": "Aurita",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/aurita.webp",
      "meta": "深海 · 伤害型 · SSR",
      "proto": "海月水母，非克苏鲁原型",
      "heightCm": 179.1,
      "heightText": "5'10.5''",
      "stats": {
        "CON": 26,
        "ATK": 28,
        "DEF": 25
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "玻璃",
        "faction": "愚者",
        "mythos": "人类·无原型",
        "voice": "田村由加莉"
      }
    },
    {
      "id": "caecus",
      "name": "凯刻斯",
      "en": "Caecus",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/caecus.webp",
      "meta": "深海 · 防御型 · SSR",
      "proto": "深潜者（Deep One）",
      "heightCm": 165.1,
      "heightText": "5'5''",
      "stats": {
        "CON": 41,
        "ATK": 33,
        "DEF": 36
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "男",
        "height": "高挑",
        "con": "铁人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "混血者",
        "mythos": "神话生物",
        "voice": "星乃圭吾"
      }
    },
    {
      "id": "casiah",
      "name": "卡茜亚",
      "en": "Casiah",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/casiah.webp",
      "meta": "超维 · 辅助型 · SSR",
      "proto": "奈亚拉托提普化身（推测）",
      "heightCm": 152.4,
      "heightText": "4'12''",
      "stats": {
        "CON": 29,
        "ATK": 30,
        "DEF": 26
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "适中",
        "con": "脆皮",
        "atk": "均衡",
        "def": "玻璃",
        "faction": "不可知者",
        "mythos": "外神",
        "voice": "七绪凛"
      }
    },
    {
      "id": "castor",
      "name": "卡斯托尔",
      "en": "Castor",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/castor.webp",
      "meta": "超维 · 防御型 · SSR",
      "proto": "双子座·卡斯托尔",
      "heightCm": 183.6,
      "heightText": "6'0.3''\n(wingspan 9'9.8'')",
      "stats": {
        "CON": 35,
        "ATK": 32,
        "DEF": 37
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "男",
        "height": "高大",
        "con": "铁人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "愚者",
        "mythos": "人类·无原型",
        "voice": "加藤慎也"
      }
    },
    {
      "id": "celeste",
      "name": "希莱斯特",
      "en": "Celeste",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/celeste.webp",
      "meta": "深海 · 辅助型 · SSR",
      "proto": "《白船》",
      "heightCm": 165.1,
      "heightText": "5'5''",
      "stats": {
        "CON": 21,
        "ATK": 20,
        "DEF": 21
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "玻璃",
        "faction": "界外者",
        "mythos": "旧神",
        "voice": "藤崎桃子"
      }
    },
    {
      "id": "clementine",
      "name": "克莱门汀",
      "en": "Clementine",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/clementine.webp",
      "meta": "超维 · 辅助型 · SSR",
      "proto": "夏盖虫族",
      "heightCm": 166.9,
      "heightText": "5'5.7''",
      "stats": {
        "CON": 30,
        "ATK": 35,
        "DEF": 29
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "常人",
        "atk": "炮台",
        "def": "中庸",
        "faction": "不可知者",
        "mythos": "神话生物",
        "voice": "国実久留子"
      }
    },
    {
      "id": "corposant",
      "name": "克珀珊特",
      "en": "Corposant",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/corposant.webp",
      "meta": "深海 · 防御型 · SSR",
      "proto": "圣艾尔摩之火",
      "heightCm": 175.3,
      "heightText": "5'9''",
      "stats": {
        "CON": 34,
        "ATK": 30,
        "DEF": 35
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "铁人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "愚者",
        "mythos": "旧神",
        "voice": "真瑠奈"
      }
    },
    {
      "id": "daffodil",
      "name": "达芙黛尔",
      "en": "Daffodil",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/daffodil.webp",
      "meta": "超维 · 伤害型 · SSR",
      "proto": "外神海德拉（Hydra）",
      "heightCm": 172.0,
      "heightText": "5'7.7''",
      "stats": {
        "CON": 33,
        "ATK": 41,
        "DEF": 31
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "常人",
        "atk": "炮台",
        "def": "中庸",
        "faction": "不可知者",
        "mythos": "外神",
        "voice": "小清水亚美"
      }
    },
    {
      "id": "doll",
      "name": "朵尔",
      "en": "Doll",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/doll.webp",
      "meta": "混沌 · 辅助型 · SR",
      "proto": "米·戈（Mi-go）",
      "heightCm": 157.5,
      "heightText": "5'2''",
      "stats": {
        "CON": 24,
        "ATK": 19,
        "DEF": 26
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "辅助型",
        "rarity": "SR",
        "gender": "女",
        "height": "适中",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "玻璃",
        "faction": "星之间",
        "mythos": "神话生物",
        "voice": "鱼谷佳代"
      }
    },
    {
      "id": "doresain",
      "name": "杜勒赛因",
      "en": "Doresain",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/doresain.webp",
      "meta": "血肉 · 伤害型 · SSR",
      "proto": "莫尔迪基安（Mordiggian）",
      "heightCm": 187.2,
      "heightText": "6'1.7''",
      "stats": {
        "CON": 35,
        "ATK": 37,
        "DEF": 31
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "男",
        "height": "高大",
        "con": "铁人",
        "atk": "炮台",
        "def": "中庸",
        "faction": "万古之外",
        "mythos": "旧日支配者",
        "voice": "子安武人"
      }
    },
    {
      "id": "erica",
      "name": "艾瑞卡",
      "en": "Erica",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/erica.webp",
      "meta": "超维 · 防御型 · SSR",
      "proto": "滴答人，奈亚拉托提普化身",
      "heightCm": 169.9,
      "heightText": "5'6.9''",
      "stats": {
        "CON": 39,
        "ATK": 38,
        "DEF": 38
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "铁人",
        "atk": "炮台",
        "def": "金刚",
        "faction": "混血者",
        "mythos": "外神",
        "voice": "三浦小季"
      }
    },
    {
      "id": "faint",
      "name": "菲茵特",
      "en": "Faint",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/faint.webp",
      "meta": "血肉 · 防御型 · SSR",
      "proto": "星之彩（Colour out of Space）",
      "heightCm": 137.2,
      "heightText": "4'6''",
      "stats": {
        "CON": 28,
        "ATK": 21,
        "DEF": 33
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "娇小",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "金刚",
        "faction": "星之间",
        "mythos": "神话生物",
        "voice": "伊藤纱月"
      }
    },
    {
      "id": "faros",
      "name": "法洛思",
      "en": "Faros",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/faros.webp",
      "meta": "深海 · 辅助型 · SSR",
      "proto": "灯塔",
      "heightCm": 166.9,
      "heightText": "5'5.7''",
      "stats": {
        "CON": 26,
        "ATK": 28,
        "DEF": 32
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "金刚",
        "faction": "愚者",
        "mythos": "人类·无原型",
        "voice": "藤崎桃子"
      }
    },
    {
      "id": "doll-inferno",
      "name": "熔毁·朵尔",
      "en": "Doll: Inferno",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/doll-inferno.webp",
      "meta": "混沌 · 辅助型 · 本源",
      "proto": "米·戈（Mi-go）",
      "heightCm": 157.5,
      "heightText": "5'2''",
      "stats": {
        "CON": 24,
        "ATK": 19,
        "DEF": 26
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "辅助型",
        "rarity": "本源",
        "gender": "女",
        "height": "适中",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "玻璃",
        "faction": "星之间",
        "mythos": "神话生物",
        "voice": "鱼谷佳代"
      }
    },
    {
      "id": "helot-catena",
      "name": "血链·希洛",
      "en": "Helot: Catena",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/helot-catena.webp",
      "meta": "血肉 · 伤害型 · 本源",
      "proto": "修格斯（Shoggoth）",
      "heightCm": null,
      "heightText": "1.07bēma",
      "stats": {
        "CON": 37,
        "ATK": 36,
        "DEF": 27
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "伤害型",
        "rarity": "本源",
        "gender": "女",
        "height": "",
        "con": "铁人",
        "atk": "炮台",
        "def": "玻璃",
        "faction": "愚者",
        "mythos": "神话生物",
        "voice": "国実久留子"
      }
    },
    {
      "id": "ramona-timeworn",
      "name": "环行·拉蒙娜",
      "en": "Ramona: Timeworn",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/ramona-timeworn.webp",
      "meta": "混沌 · 辅助型 · 本源",
      "proto": "犹格·索托斯",
      "heightCm": 165.1,
      "heightText": "5'5''",
      "stats": {
        "CON": 32,
        "ATK": 32,
        "DEF": 32
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "辅助型",
        "rarity": "本源",
        "gender": "女",
        "height": "高挑",
        "con": "常人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "不可知者",
        "mythos": "外神",
        "voice": "山本亚衣"
      }
    },
    {
      "id": "goliath",
      "name": "戈利亚",
      "en": "Goliath",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/goliath.webp",
      "meta": "深海 · 伤害型 · SSR",
      "proto": "群鲨之父 / 达贡",
      "heightCm": 285.0,
      "heightText": "9'4.2''",
      "stats": {
        "CON": 44,
        "ATK": 42,
        "DEF": 35
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "男",
        "height": "巨躯",
        "con": "铁人",
        "atk": "炮台",
        "def": "金刚",
        "faction": "愚者",
        "mythos": "旧日支配者",
        "voice": "木下章嗣"
      }
    },
    {
      "id": "hameln",
      "name": "哈姆林",
      "en": "Hameln",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/hameln.webp",
      "meta": "混沌 · 辅助型 · SSR",
      "proto": "特鲁宁布拉（Tru'nembra）",
      "heightCm": 177.8,
      "heightText": "5'10''",
      "stats": {
        "CON": 32,
        "ATK": 33,
        "DEF": 31
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "男",
        "height": "高挑",
        "con": "常人",
        "atk": "均衡",
        "def": "中庸",
        "faction": "不可知者",
        "mythos": "旧日支配者",
        "voice": "野宫一范"
      }
    },
    {
      "id": "helot",
      "name": "希洛",
      "en": "Helot",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/helot.webp",
      "meta": "血肉 · 伤害型 · SSR",
      "proto": "修格斯（Shoggoth）",
      "heightCm": null,
      "heightText": "1.07bēma",
      "stats": {
        "CON": 37,
        "ATK": 36,
        "DEF": 27
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "",
        "con": "铁人",
        "atk": "炮台",
        "def": "玻璃",
        "faction": "愚者",
        "mythos": "神话生物",
        "voice": "国実久留子"
      }
    },
    {
      "id": "horla",
      "name": "奥尔拉",
      "en": "Horla",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/horla.webp",
      "meta": "超维 · 辅助型 · SSR",
      "proto": "莫泊桑《奥尔拉》（存疑）",
      "heightCm": 163.1,
      "heightText": "5'4.2''",
      "stats": {
        "CON": 25,
        "ATK": 26,
        "DEF": 23
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "适中",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "玻璃",
        "faction": "界外者",
        "mythos": "人类·无原型",
        "voice": "橘由纪"
      }
    },
    {
      "id": "jenkin",
      "name": "詹金",
      "en": "Jenkin",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/jenkin.webp",
      "meta": "超维 · 伤害型 · SSR",
      "proto": "魔女屋中之梦（奈亚相关）",
      "heightCm": 133.1,
      "heightText": "4'4.4''",
      "stats": {
        "CON": 27,
        "ATK": 37,
        "DEF": 28
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "娇小",
        "con": "脆皮",
        "atk": "炮台",
        "def": "玻璃",
        "faction": "愚者",
        "mythos": "外神",
        "voice": "真瑠奈"
      }
    },
    {
      "id": "karen",
      "name": "珈伦",
      "en": "Karen",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/karen.webp",
      "meta": "混沌 · 辅助型 · SSR",
      "proto": "格拉基的奴仆",
      "heightCm": 154.9,
      "heightText": "5'1''",
      "stats": {
        "CON": 30,
        "ATK": 26,
        "DEF": 29
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "适中",
        "con": "常人",
        "atk": "刮痧",
        "def": "中庸",
        "faction": "界外者",
        "mythos": "神话生物",
        "voice": "二宫雪乃"
      }
    },
    {
      "id": "kathigu-ra",
      "name": "凯蒂古拉",
      "en": "Kathigu-Ra",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/kathigu-ra.webp",
      "meta": "混沌 · 伤害型 · SSR",
      "proto": "克图格亚（Cthugha）",
      "heightCm": 182.9,
      "heightText": "6'0''",
      "stats": {
        "CON": 33,
        "ATK": 39,
        "DEF": 30
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高大",
        "con": "常人",
        "atk": "炮台",
        "def": "中庸",
        "faction": "星之间",
        "mythos": "旧日支配者",
        "voice": "鸟羽优好"
      }
    },
    {
      "id": "leigh",
      "name": "雷娅",
      "en": "Leigh",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/leigh.webp",
      "meta": "血肉 · 辅助型 · SSR",
      "proto": "冷原人 + 星之精 + 乌素姆",
      "heightCm": 160.0,
      "heightText": "5'3''",
      "stats": {
        "CON": 19,
        "ATK": 19,
        "DEF": 19
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "适中",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "玻璃",
        "faction": "混血者",
        "mythos": "神话生物",
        "voice": "小坂帆夏"
      }
    },
    {
      "id": "lily",
      "name": "莉莉",
      "en": "Lily",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/lily.webp",
      "meta": "混沌 · 防御型 · SSR",
      "proto": "修格斯（Shoggoth）",
      "heightCm": 132.6,
      "heightText": "4'4.2''",
      "stats": {
        "CON": 38,
        "ATK": 28,
        "DEF": 38
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "娇小",
        "con": "铁人",
        "atk": "刮痧",
        "def": "金刚",
        "faction": "混血者",
        "mythos": "神话生物",
        "voice": "盛惠里花"
      }
    },
    {
      "id": "liz",
      "name": "莉兹",
      "en": "Liz",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/liz.webp",
      "meta": "超维 · 伤害型 · SSR",
      "proto": "图尔兹查（Tulzscha）",
      "heightCm": 165.1,
      "heightText": "5'5''",
      "stats": {
        "CON": 29,
        "ATK": 39,
        "DEF": 31
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "脆皮",
        "atk": "炮台",
        "def": "中庸",
        "faction": "愚者",
        "mythos": "旧日支配者",
        "voice": "青池优花"
      }
    },
    {
      "id": "lotan",
      "name": "萝坦",
      "en": "Lotan",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/lotan.webp",
      "meta": "混沌 · 伤害型 · SR",
      "proto": "利维坦（圣经巨兽）",
      "heightCm": 167.6,
      "heightText": "5'6''",
      "stats": {
        "CON": 34,
        "ATK": 35,
        "DEF": 30
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "伤害型",
        "rarity": "SR",
        "gender": "女",
        "height": "高挑",
        "con": "铁人",
        "atk": "炮台",
        "def": "中庸",
        "faction": "万古之外",
        "mythos": "人类·无原型",
        "voice": "宫园美海"
      }
    },
    {
      "id": "miryam",
      "name": "弥利亚姆",
      "en": "Miryam",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/miryam.webp",
      "meta": "深海 · 辅助型 · SSR",
      "proto": "深潜者母神海德拉",
      "heightCm": 170.2,
      "heightText": "5'7''",
      "stats": {
        "CON": 23,
        "ATK": 35,
        "DEF": 19
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "脆皮",
        "atk": "炮台",
        "def": "玻璃",
        "faction": "万古之外",
        "mythos": "外神",
        "voice": "北崎瞳"
      }
    },
    {
      "id": "mouchette",
      "name": "茉夏",
      "en": "Mouchette",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/mouchette.webp",
      "meta": "混沌 · 伤害型 · SSR",
      "proto": "联动《雾境序列》",
      "heightCm": 164.1,
      "heightText": "5'4.6''",
      "stats": {
        "CON": 30,
        "ATK": 35,
        "DEF": 30
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "适中",
        "con": "常人",
        "atk": "炮台",
        "def": "中庸",
        "faction": "界外者",
        "mythos": "人类·无原型",
        "voice": "长谷川育美"
      }
    },
    {
      "id": "murphy",
      "name": "墨菲",
      "en": "Murphy",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/murphy.webp",
      "meta": "深海 · 防御型 · SSR",
      "proto": "克希拉（Cthylla）",
      "heightCm": 144.0,
      "heightText": "4'8.7''",
      "stats": {
        "CON": 31,
        "ATK": 33,
        "DEF": 37
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "娇小",
        "con": "常人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "混血者",
        "mythos": "旧日支配者",
        "voice": "大内茜"
      }
    },
    {
      "id": "murphy-fauxborn",
      "name": "诞妄·墨菲",
      "en": "Murphy: Fauxborn",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/murphy-fauxborn.webp",
      "meta": "深海 · 辅助型 · 本源",
      "proto": "克希拉（Cthylla）+ 波瑟芬妮",
      "heightCm": 144.0,
      "heightText": "4'8.7''",
      "stats": {
        "CON": 24,
        "ATK": 29,
        "DEF": 28
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "辅助型",
        "rarity": "本源",
        "gender": "女",
        "height": "娇小",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "玻璃",
        "faction": "万古之外",
        "mythos": "旧日支配者",
        "voice": "能登麻美子"
      }
    },
    {
      "id": "nautila",
      "name": "诺缔拉",
      "en": "Nautila",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/nautila.webp",
      "meta": "混沌 · 防御型 · SSR",
      "proto": "鹦鹉螺号",
      "heightCm": 157.5,
      "heightText": "5'2''",
      "stats": {
        "CON": 40,
        "ATK": 25,
        "DEF": 42
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "适中",
        "con": "铁人",
        "atk": "刮痧",
        "def": "金刚",
        "faction": "愚者",
        "mythos": "人类·无原型",
        "voice": "国実久留子"
      }
    },
    {
      "id": "nymphaea",
      "name": "宁菲亚",
      "en": "Nymphaea",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/nymphaea.webp",
      "meta": "混沌 · 伤害型 · SSR",
      "proto": "奥菲莉亚",
      "heightCm": 154.9,
      "heightText": "5'1''",
      "stats": {
        "CON": 20,
        "ATK": 32,
        "DEF": 21
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "适中",
        "con": "脆皮",
        "atk": "均衡",
        "def": "玻璃",
        "faction": "界外者",
        "mythos": "人类·无原型",
        "voice": "东海林亚祐"
      }
    },
    {
      "id": "ogier",
      "name": "奥吉尔",
      "en": "Ogier",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/ogier.webp",
      "meta": "混沌 · 防御型 · SR",
      "proto": "无形之子（Formless Spawn）",
      "heightCm": 152.4,
      "heightText": "5 feet (self-proclaimed)",
      "stats": {
        "CON": 36,
        "ATK": 31,
        "DEF": 39
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "防御型",
        "rarity": "SR",
        "gender": "男",
        "height": "适中",
        "con": "铁人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "愚者",
        "mythos": "神话生物",
        "voice": "音羽里奏"
      }
    },
    {
      "id": "pandia",
      "name": "潘狄娅",
      "en": "Pandia",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/pandia.webp",
      "meta": "混沌 · 伤害型 · SSR",
      "proto": "月兽（Moon-Beast）",
      "heightCm": 147.1,
      "heightText": "4'9.9''",
      "stats": {
        "CON": 32,
        "ATK": 37,
        "DEF": 33
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "娇小",
        "con": "常人",
        "atk": "炮台",
        "def": "金刚",
        "faction": "界外者",
        "mythos": "神话生物",
        "voice": "橘由纪"
      }
    },
    {
      "id": "pickman",
      "name": "皮克曼",
      "en": "Pickman",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/pickman.webp",
      "meta": "血肉 · 辅助型 · SSR",
      "proto": "理查德·厄普顿·皮克曼",
      "heightCm": 183.1,
      "heightText": "6'0.1''",
      "stats": {
        "CON": 34,
        "ATK": 31,
        "DEF": 34
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "男",
        "height": "高大",
        "con": "铁人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "愚者",
        "mythos": "人类·无原型",
        "voice": "野田卓見"
      }
    },
    {
      "id": "pollux",
      "name": "波吕克斯",
      "en": "Pollux",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/pollux.webp",
      "meta": "超维 · 伤害型 · SSR",
      "proto": "双子座·波吕克斯",
      "heightCm": 172.7,
      "heightText": "5'8''",
      "stats": {
        "CON": 33,
        "ATK": 37,
        "DEF": 32
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "男",
        "height": "高挑",
        "con": "常人",
        "atk": "炮台",
        "def": "金刚",
        "faction": "混血者",
        "mythos": "人类·无原型",
        "voice": "逢沢光明"
      }
    },
    {
      "id": "ramona",
      "name": "拉蒙娜",
      "en": "Ramona",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/ramona.webp",
      "meta": "混沌 · 辅助型 · SR",
      "proto": "犹格·索托斯",
      "heightCm": 165.1,
      "heightText": "5'5''",
      "stats": {
        "CON": 32,
        "ATK": 32,
        "DEF": 32
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "辅助型",
        "rarity": "SR",
        "gender": "女",
        "height": "高挑",
        "con": "常人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "不可知者",
        "mythos": "外神",
        "voice": "山本亚衣"
      }
    },
    {
      "id": "ryker",
      "name": "莱克",
      "en": "Ryker",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/ryker.webp",
      "meta": "混沌 · 辅助型 · SSR",
      "proto": "无明确原型（与奈亚相关）",
      "heightCm": null,
      "heightText": "?",
      "stats": {
        "CON": 42,
        "ATK": 35,
        "DEF": 34
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "男",
        "height": "",
        "con": "铁人",
        "atk": "炮台",
        "def": "金刚",
        "faction": "愚者",
        "mythos": "人类·无原型",
        "voice": "高仲佑星"
      }
    },
    {
      "id": "salvador",
      "name": "萨尔瓦多",
      "en": "Salvador",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/salvador.webp",
      "meta": "血肉 · 防御型 · SSR",
      "proto": "耶稣 / 摩西十诫",
      "heightCm": 186.9,
      "heightText": "6'1.6''",
      "stats": {
        "CON": 45,
        "ATK": 29,
        "DEF": 45
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "男",
        "height": "高大",
        "con": "铁人",
        "atk": "刮痧",
        "def": "金刚",
        "faction": "万古之外",
        "mythos": "人类·无原型",
        "voice": "楠大典"
      }
    },
    {
      "id": "sanga",
      "name": "珊",
      "en": "Sanga",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/sanga.webp",
      "meta": "深海 · 防御型 · SSR",
      "proto": "受克苏鲁影响者",
      "heightCm": 165.1,
      "heightText": "5'5''",
      "stats": {
        "CON": 34,
        "ATK": 27,
        "DEF": 40
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "铁人",
        "atk": "刮痧",
        "def": "金刚",
        "faction": "界外者",
        "mythos": "旧日支配者",
        "voice": "音羽里奏"
      }
    },
    {
      "id": "sorel",
      "name": "索蕾尔",
      "en": "Sorel",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/sorel.webp",
      "meta": "血肉 · 伤害型 · SSR",
      "proto": "红衣女皇，奈亚拉托提普化身",
      "heightCm": 170.2,
      "heightText": "5'7''",
      "stats": {
        "CON": 31,
        "ATK": 44,
        "DEF": 23
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "常人",
        "atk": "炮台",
        "def": "玻璃",
        "faction": "界外者",
        "mythos": "外神",
        "voice": "田村由加莉"
      }
    },
    {
      "id": "tawil",
      "name": "塔薇",
      "en": "Tawil",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/tawil.webp",
      "meta": "混沌 · 辅助型 · SSR",
      "proto": "犹格·索托斯",
      "heightCm": 165.1,
      "heightText": "5'5''",
      "stats": {
        "CON": 32,
        "ATK": 32,
        "DEF": 32
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "常人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "门",
        "mythos": "外神",
        "voice": "山本亚衣"
      }
    },
    {
      "id": "thais",
      "name": "泰旖丝",
      "en": "Thais",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/thais.webp",
      "meta": "血肉 · 辅助型 · SSR",
      "proto": "莎布·尼古拉丝",
      "heightCm": 175.3,
      "heightText": "5'9''",
      "stats": {
        "CON": 33,
        "ATK": 32,
        "DEF": 30
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "常人",
        "atk": "均衡",
        "def": "中庸",
        "faction": "万古之外",
        "mythos": "外神",
        "voice": "山本亚衣"
      }
    },
    {
      "id": "tinct",
      "name": "汀克特",
      "en": "Tinct",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/tinct.webp",
      "meta": "超维 · 辅助型 · SSR",
      "proto": "星之彩 + 格赫罗斯",
      "heightCm": 162.6,
      "heightText": "5'4''",
      "stats": {
        "CON": 28,
        "ATK": 26,
        "DEF": 27
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "适中",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "玻璃",
        "faction": "星之间",
        "mythos": "神话生物",
        "voice": "冈本美歌"
      }
    },
    {
      "id": "tulu",
      "name": "图鲁",
      "en": "Tulu",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/tulu.webp",
      "meta": "深海 · 伤害型 · SSR",
      "proto": "克苏鲁",
      "heightCm": 251.5,
      "heightText": "8'3''",
      "stats": {
        "CON": 36,
        "ATK": 40,
        "DEF": 32
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "男",
        "height": "巨躯",
        "con": "铁人",
        "atk": "炮台",
        "def": "金刚",
        "faction": "万古之外",
        "mythos": "旧日支配者",
        "voice": "宫园美海"
      }
    },
    {
      "id": "uvhash",
      "name": "尤乌哈希",
      "en": "Uvhash",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/uvhash.webp",
      "meta": "血肉 · 伤害型 · SSR",
      "proto": "乌维哈希（Uvhash）",
      "heightCm": 188.0,
      "heightText": "6'2''",
      "stats": {
        "CON": 38,
        "ATK": 36,
        "DEF": 32
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "男",
        "height": "高大",
        "con": "铁人",
        "atk": "炮台",
        "def": "金刚",
        "faction": "界外者",
        "mythos": "旧日支配者",
        "voice": "森田绘音"
      }
    },
    {
      "id": "wanda",
      "name": "旺达",
      "en": "Wanda",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/wanda.webp",
      "meta": "超维 · 防御型 · SSR",
      "proto": "格拉基（Gla'aki）",
      "heightCm": 170.2,
      "heightText": "5'7''",
      "stats": {
        "CON": 37,
        "ATK": 24,
        "DEF": 44
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "铁人",
        "atk": "刮痧",
        "def": "金刚",
        "faction": "星之间",
        "mythos": "旧日支配者",
        "voice": "本多真梨子"
      }
    },
    {
      "id": "winkle",
      "name": "温柯尔",
      "en": "Winkle",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/winkle.webp",
      "meta": "超维 · 防御型 · SSR",
      "proto": "伊斯之伟大种族",
      "heightCm": 167.6,
      "heightText": "5'6''",
      "stats": {
        "CON": 30,
        "ATK": 27,
        "DEF": 34
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "常人",
        "atk": "刮痧",
        "def": "金刚",
        "faction": "星之间",
        "mythos": "神话生物",
        "voice": "七绪凛"
      }
    },
    {
      "id": "xu",
      "name": "徐",
      "en": "Xu",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/xu.webp",
      "meta": "血肉 · 辅助型 · SSR",
      "proto": "肿胀之女，奈亚拉托提普化身",
      "heightCm": 165.6,
      "heightText": "?+5'5.2''",
      "stats": {
        "CON": 48,
        "ATK": 29,
        "DEF": 27
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "铁人",
        "atk": "刮痧",
        "def": "玻璃",
        "faction": "不可知者",
        "mythos": "外神",
        "voice": "田中理惠"
      }
    },
    {
      "id": "vortice",
      "name": "莫丝",
      "en": "Vortice",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/vortice.webp",
      "meta": "深海 · 伤害型 · SSR",
      "proto": "莫斯肯漩涡（存疑）",
      "heightCm": 188.0,
      "heightText": "6' 2''",
      "stats": {
        "CON": 35,
        "ATK": 42,
        "DEF": 29
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "伤害型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高大",
        "con": "铁人",
        "atk": "炮台",
        "def": "中庸",
        "faction": "愚者",
        "mythos": "人类·无原型",
        "voice": "松元菜菜海"
      }
    },
    {
      "id": "arachne",
      "name": "阿拉克涅",
      "en": "Arachne",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/arachne.webp",
      "meta": "超维 · 辅助型 · SSR",
      "proto": "阿特拉克·纳卡 + 命运三女神",
      "heightCm": 172.7,
      "heightText": "5'8''",
      "stats": {
        "CON": 34,
        "ATK": 25,
        "DEF": 33
      },
      "birthday": "",
      "attrs": {
        "realm": "超维",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "高挑",
        "con": "铁人",
        "atk": "刮痧",
        "def": "金刚",
        "faction": "不可知者",
        "mythos": "旧日支配者",
        "voice": "大西沙织"
      }
    },
    {
      "id": "saya",
      "name": "沙耶",
      "en": "Saya",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/saya.webp",
      "meta": "血肉 · 辅助型 · SSR",
      "proto": "黑山羊幼崽（疑似）",
      "heightCm": null,
      "heightText": "?",
      "stats": {
        "CON": 25,
        "ATK": 25,
        "DEF": 24
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "玻璃",
        "faction": "星之间",
        "mythos": "神话生物",
        "voice": "川村绿"
      }
    },
    {
      "id": "pontos",
      "name": "庞托斯",
      "en": "Pontos",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/pontos.webp",
      "meta": "深海 · 防御型 · SSR",
      "proto": "诺登斯（Nodens）",
      "heightCm": 185.4,
      "heightText": "6'1''",
      "stats": {
        "CON": 42,
        "ATK": 31,
        "DEF": 41
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "男",
        "height": "高大",
        "con": "铁人",
        "atk": "均衡",
        "def": "金刚",
        "faction": "万古之外",
        "mythos": "旧神",
        "voice": "诹访部顺一"
      }
    },
    {
      "id": "lotan-cetarchon",
      "name": "蚀灭·萝坦",
      "en": "Lotan: Cetarchon",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/lotan-cetarchon.webp",
      "meta": "混沌 · 伤害型 · 本源",
      "proto": "利维坦（圣经巨兽）",
      "heightCm": 167.6,
      "heightText": "5'6''",
      "stats": {
        "CON": 28,
        "ATK": 48,
        "DEF": 29
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "伤害型",
        "rarity": "本源",
        "gender": "女",
        "height": "高挑",
        "con": "脆皮",
        "atk": "炮台",
        "def": "中庸",
        "faction": "万古之外",
        "mythos": "人类·无原型",
        "voice": "宫园美海"
      }
    },
    {
      "id": "caraboo",
      "name": "卡拉布",
      "en": "Caraboo",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/caraboo.webp",
      "meta": "血肉 · 防御型 · SSR",
      "proto": "克拉克·阿什顿·史密斯（疑似）",
      "heightCm": 141.2,
      "heightText": "4' 7.6''",
      "stats": {
        "CON": 21,
        "ATK": 26,
        "DEF": 35
      },
      "birthday": "",
      "attrs": {
        "realm": "血肉",
        "role": "防御型",
        "rarity": "SSR",
        "gender": "女",
        "height": "娇小",
        "con": "脆皮",
        "atk": "刮痧",
        "def": "金刚",
        "faction": "混血者",
        "mythos": "人类·无原型",
        "voice": "钉宫理惠"
      }
    },
    {
      "id": "ogier-oathbound",
      "name": "负誓·奥吉尔",
      "en": "Ogier: Oathbound",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/ogier-oathbound.webp",
      "meta": "混沌 · 防御型 · 本源",
      "proto": "无形之子（Formless Spawn）",
      "heightCm": 142.2,
      "heightText": "4'8\"",
      "stats": {
        "CON": 33,
        "ATK": 40,
        "DEF": 34
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "防御型",
        "rarity": "本源",
        "gender": "男",
        "height": "娇小",
        "con": "常人",
        "atk": "炮台",
        "def": "金刚",
        "faction": "愚者",
        "mythos": "神话生物",
        "voice": "音羽里奏"
      }
    },
    {
      "id": "vivian",
      "name": "薇薇安",
      "en": "Vivian",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/vivian.webp",
      "meta": "混沌 · 辅助型 · SSR",
      "proto": "暂无明确原型",
      "heightCm": 200.7,
      "heightText": "6'7''",
      "stats": {
        "CON": 35,
        "ATK": 23,
        "DEF": 25
      },
      "birthday": "",
      "attrs": {
        "realm": "混沌",
        "role": "辅助型",
        "rarity": "SSR",
        "gender": "女",
        "height": "巨躯",
        "con": "铁人",
        "atk": "刮痧",
        "def": "玻璃",
        "faction": "愚者",
        "mythos": "人类·无原型",
        "voice": "优月和香"
      }
    },
    {
      "id": "tulu-godking",
      "name": "神王·图鲁",
      "en": "Tulu: Godking",
      "kind": "awakener",
      "img": "../assets/morimens/portraits/tulu-godking.webp",
      "meta": "深海 · 伤害型 · 本源",
      "proto": "克苏鲁",
      "heightCm": 250.4,
      "heightText": "8'2.6''/10'8.3''",
      "stats": {
        "CON": 39,
        "ATK": 46,
        "DEF": 26
      },
      "birthday": "",
      "attrs": {
        "realm": "深海",
        "role": "伤害型",
        "rarity": "本源",
        "gender": "男",
        "height": "巨躯",
        "con": "铁人",
        "atk": "炮台",
        "def": "玻璃",
        "faction": "万古之外",
        "mythos": "旧日支配者",
        "voice": "关智一&宫园美海"
      }
    },
    {
      "id": "npc-william",
      "name": "威廉·德拉普尔",
      "en": "William Drapur",
      "kind": "npc",
      "img": "../assets/morimens/xp/william.webp",
      "meta": "剧情角色 · 弥萨格大学",
      "proto": "《墙中之鼠》（H.P.洛夫克拉夫特）",
      "note": "弥萨格大学资深调查员，守密人的学长",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "男",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "弥萨格大学",
        "mythos": "人类·无原型",
        "voice": "逢沢光明"
      }
    },
    {
      "id": "npc-n",
      "name": "N",
      "en": "N",
      "kind": "npc",
      "img": "../assets/morimens/xp/n.webp",
      "meta": "剧情角色 · 未定",
      "proto": "奈亚拉托提普",
      "note": "黑礼帽与红玫瑰的黑影",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "不明",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "",
        "mythos": "外神",
        "voice": ""
      }
    },
    {
      "id": "npc-keeper",
      "name": "守密人",
      "en": "The Keeper",
      "kind": "npc",
      "img": "../assets/morimens/xp/keeper.webp",
      "meta": "剧情角色 · 弥萨格大学",
      "proto": "",
      "note": "玩家本人：弥萨格大学的调查员",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "不明",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "弥萨格大学",
        "mythos": "",
        "voice": ""
      }
    },
    {
      "id": "npc-coalball",
      "name": "小煤球",
      "en": "Coalball",
      "kind": "npc",
      "img": "../assets/morimens/xp/coalball.webp",
      "meta": "剧情角色 · 弥萨格大学",
      "proto": "",
      "note": "弥萨格大学的黑色小使魔",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "不明",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "弥萨格大学",
        "mythos": "",
        "voice": ""
      }
    },
    {
      "id": "npc-leonora",
      "name": "莉奥诺拉",
      "en": "Leonora",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-20.webp",
      "meta": "剧情角色 · 弥萨格大学",
      "proto": "",
      "note": "主角团",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "女",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "弥萨格大学",
        "mythos": "",
        "voice": "谷鹿未来"
      }
    },
    {
      "id": "npc-sylvester",
      "name": "西维斯特",
      "en": "Sylvester",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-21.webp",
      "meta": "剧情角色 · 弥萨格大学",
      "proto": "",
      "note": "主角团",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "男",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "弥萨格大学",
        "mythos": "",
        "voice": "森坪郁弥"
      }
    },
    {
      "id": "npc-dexter",
      "name": "德克斯特",
      "en": "Dexter",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-11.webp",
      "meta": "剧情角色 · 弥萨格大学",
      "proto": "",
      "note": "序章「入学日」",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "男",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "弥萨格大学",
        "mythos": "",
        "voice": "高仲佑星"
      }
    },
    {
      "id": "npc-crozt",
      "name": "诃勒特",
      "en": "Crozt",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-22.webp",
      "meta": "剧情角色 · 弥萨格大学",
      "proto": "",
      "note": "弥萨格大学",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "女",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "弥萨格大学",
        "mythos": "",
        "voice": "三浦小季"
      }
    },
    {
      "id": "npc-nefraea",
      "name": "涅芙蕾亚",
      "en": "Nefraea",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-14.webp",
      "meta": "剧情角色 · 未定",
      "proto": "",
      "note": "渊狱之蛛的主人",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "女",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "",
        "mythos": "",
        "voice": "大西沙织"
      }
    },
    {
      "id": "npc-juliette",
      "name": "于丽埃特",
      "en": "Juliette",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-00.webp",
      "meta": "剧情角色 · 提灯教会",
      "proto": "",
      "note": "调查行动第7章「欲河」",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "女",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "提灯教会",
        "mythos": "",
        "voice": "福尾美佳"
      }
    },
    {
      "id": "npc-sophia",
      "name": "索菲亚·查兹坦",
      "en": "Sophia Chastain",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-15.webp",
      "meta": "剧情角色 · 提灯教会",
      "proto": "",
      "note": "原生命教廷，后暗中加入提灯教会",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "女",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "提灯教会",
        "mythos": "",
        "voice": ""
      }
    },
    {
      "id": "npc-albino",
      "name": "阿尔比诺",
      "en": "Albino",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-25.webp",
      "meta": "剧情角色 · 提灯教会",
      "proto": "",
      "note": "后外派到雕塑家协会",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "男",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "提灯教会",
        "mythos": "",
        "voice": ""
      }
    },
    {
      "id": "npc-george",
      "name": "乔治·罗杰斯",
      "en": "George Rogers",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-17.webp",
      "meta": "剧情角色 · 雕塑家协会",
      "proto": "",
      "note": "愚痴者",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "男",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "雕塑家协会",
        "mythos": "",
        "voice": ""
      }
    },
    {
      "id": "npc-francis",
      "name": "弗朗西斯·奥兹伍德",
      "en": "Francis Oswald",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-10.webp",
      "meta": "剧情角色 · 雕塑家协会",
      "proto": "",
      "note": "调查行动第4章「于无声处」",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "女",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "雕塑家协会",
        "mythos": "",
        "voice": ""
      }
    },
    {
      "id": "npc-herbert",
      "name": "赫伯特·罗森塔尔",
      "en": "Herbert Rosenthal",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-23.webp",
      "meta": "剧情角色 · 雕塑家协会",
      "proto": "",
      "note": "雕塑家协会",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "男",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "雕塑家协会",
        "mythos": "",
        "voice": ""
      }
    },
    {
      "id": "npc-elsa",
      "name": "艾尔莎",
      "en": "Elsa",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-18.webp",
      "meta": "剧情角色 · 弥萨格大学",
      "proto": "",
      "note": "弥萨格大学",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "女",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "弥萨格大学",
        "mythos": "",
        "voice": ""
      }
    },
    {
      "id": "npc-sylvia",
      "name": "茜尔维娅",
      "en": "Sylvia",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-19.webp",
      "meta": "剧情角色 · 弥萨格大学",
      "proto": "",
      "note": "弥萨格大学",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "女",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "弥萨格大学",
        "mythos": "",
        "voice": ""
      }
    },
    {
      "id": "npc-deborah",
      "name": "黛博拉",
      "en": "Deborah",
      "kind": "npc",
      "img": "../assets/morimens/xp/npc-26.webp",
      "meta": "剧情角色 · 利莫里亚",
      "proto": "",
      "note": "万年前出身利莫里亚",
      "attrs": {
        "realm": "",
        "role": "剧情角色",
        "rarity": "",
        "gender": "女",
        "height": "",
        "con": "",
        "atk": "",
        "def": "",
        "faction": "利莫里亚",
        "mythos": "",
        "voice": ""
      }
    }
  ]
};
})(typeof window !== "undefined" ? window : globalThis);
