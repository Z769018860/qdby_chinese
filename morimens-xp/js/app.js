/* ===================================================================
   从夯到拉 · 忘却前夜版 —— 界面与交互（改自「从夯到拉」开源项目）
   排序引擎见 engine.js，属性画像见 analysis.js，分享长图见 share.js
   =================================================================== */
(function () {
  "use strict";

  const DATA = window.DATASET;
  const LA = window.LA;
  const Ranker = window.Ranker;
  const Analysis = window.Analysis;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const UNIT = DATA.unit || "位";
  const MODE_K = { "1v1": 2, r3: 3, r4: 4, r5: 5 };
  const MODE_LABEL = {
    "1v1": "1v1 模式",
    r3: `3 ${UNIT}排序`,
    r4: `4 ${UNIT}排序`,
    r5: `5 ${UNIT}排序`,
  };
  const ETA_PER = { "1v1": 3.10, r3: 1.49, r4: 0.84, r5: 0.58 };
  const TIER_PROPS = (DATA.tierProps || [0.05, 0.15, 0.30, 0.30, 0.20]).slice();
  const TIER_WORDS = DATA.tierNames || ["夯", "顶级", "人上人", "NPC", "拉完了"];
  const TIER_SUBS = DATA.tierSubs || ["前 5%", "前 20%", "中上", "中下", "后 20%"];

  const FLIP_START = 0.66;
  const FLIP_BASIC = 0.38;
  const FLIP_FINE = 0.24;
  const BASIC_AT = (FLIP_START - FLIP_BASIC) / (FLIP_START - FLIP_FINE);
  const MIN_ITEMS = 8;
  const MIN_ANSWERS = 10;
  const STORE_KEY = "hangla." + (DATA.id || "hsr") + ".session.v1";
  const ITEM_BY_ID = new Map(DATA.items.map((it) => [it.id, it]));
  /* 声优（以及以后任何标了 noProfile 的维度）只用来筛范围，不进回归：
     40 多个取值大半只对应一位角色，塞进回归只会让「标签解释度」虚高。 */
  const PROFILE_ATTRS = DATA.attrs.filter((a) => !a.noProfile);

  /* ================= 小工具 ================= */
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const r2 = (x) => Math.round(x * 100) / 100;
  const r3 = (x) => Math.round(x * 1000) / 1000;

  const esc = (s) => String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

  /* 先转义，再把 **粗体** 变成 <b> */
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");

  /* 卡面的强调色跟界域走（和游戏里的界域配色一致），剧情角色用另一种银色 */
  const REALM_STYLE = {
    血肉: { el: "#e8695f", glow: "rgba(232,105,95,.32)", c1: "#48211f", c2: "#1b0c0b" },
    深海: { el: "#5fe0d0", glow: "rgba(95,224,208,.32)", c1: "#113b38", c2: "#071a19" },
    混沌: { el: "#b06bd9", glow: "rgba(176,107,217,.34)", c1: "#33204a", c2: "#150d1f" },
    超维: { el: "#e3b341", glow: "rgba(227,179,65,.32)", c1: "#45381b", c2: "#1c160b" },
  };
  const NPC_STYLE = { el: "#9fb6d6", glow: "rgba(159,182,214,.3)", c1: "#1d2a3f", c2: "#0b111c" };
  const FALLBACK_STYLE = { el: "#d8bd84", glow: "rgba(216,189,132,.3)", c1: "#3a3020", c2: "#17130c" };

  function styleOf(item) {
    const a = (item && item.attrs) || {};
    if (a.realm && REALM_STYLE[a.realm]) return REALM_STYLE[a.realm];
    if (a.role === "剧情角色") return NPC_STYLE;
    return FALLBACK_STYLE;
  }
  function styleVars(item) {
    const s = styleOf(item);
    return `--el:${s.el};--glow:${s.glow};--c1:${s.c1};--c2:${s.c2}`;
  }

  function imgMarkup(item, lazy) {
    if (item && item.img) {
      return `<img src="${esc(item.img)}" alt="${esc(item.name || "")}"${lazy ? ' loading="lazy"' : ""} draggable="false">`;
    }
    return `<span class="emoji">${esc(item && item.emoji ? item.emoji : "✦")}</span>`;
  }

  function tileHTML(item, lazy) {
    return `<div class="tile" style="${styleVars(item)}">${imgMarkup(item, lazy !== false)}</div>`;
  }

  /* 卡牌副标题：界域 · 定位 · 稀有度；数据里已经按角色类型算好（剧情角色是「剧情角色 · 势力」） */
  function metaText(item) {
    if (item && item.meta) return item.meta;
    const a = (item && item.attrs) || {};
    const parts = [];
    for (const key of ["realm", "role", "rarity", "faction"]) {
      if (a[key]) parts.push(String(a[key]));
    }
    if (parts.length) return parts.join(" · ");
    for (const attr of DATA.attrs) {
      const v = a[attr.key];
      if (v) parts.push(String(v));
      if (parts.length >= 3) break;
    }
    return parts.join(" · ");
  }
  /* 档位副标题按当前人数的真实分档计算，筛选到小范围时也不会硬显示「前 5%」 */
  function tierSubLabels(sizes, n) {
    if (!sizes || !n) return TIER_SUBS.slice();
    let cum = 0;
    return sizes.map((s, i) => {
      cum += s;
      const last = i === sizes.length - 1;
      const pct = Math.round(((last ? s : cum) / n) * 100);
      return last ? `后 ${pct}%` : `前 ${pct}%`;
    });
  }

  /* ================= 一个会话 ================= */
  class Session {
    constructor(items, mode, filterSpec) {
      this.items = items.slice();
      this.mode = MODE_K[mode] ? mode : "r4";
      this.k = MODE_K[this.mode];
      this.props = TIER_PROPS.slice();
      this.answers = [];
      this.pending = null;
      this.qseq = 0;
      this.basicPrompted = false;
      this.startedAt = Date.now();
      this.filterSpec = filterSpec || null;
      this.rng = LA.rng((Date.now() ^ ((Math.random() * 0xffffffff) >>> 0)) >>> 0);
      this.ranker = new Ranker(items.length);
      this.flipHist = [];
    }

    card(i) {
      const it = this.items[i];
      return { i, id: it.id, name: it.name, img: it.img, attrs: it.attrs };
    }

    makeQuestion() {
      if (this.pending) return this.pending;
      const n = this.items.length;
      const k = Math.max(2, Math.min(this.k, n));
      const idx = this.ranker.nextSet(k, this.rng, this.answers.length, this.props);
      this.qseq += 1;
      if (this.k <= 2) {
        this.pending = {
          qid: this.qseq, kind: "1v1",
          i: idx[0], j: idx[1], swapped: this.rng.int(2) === 1,
        };
      } else {
        this.pending = {
          qid: this.qseq, kind: "rank",
          items: this.rng.shuffle(idx),
        };
      }
      return this.pending;
    }

    publicQuestion() {
      const p = this.makeQuestion();
      if (p.kind === "1v1") {
        return {
          qid: p.qid, kind: "1v1",
          left: this.card(p.swapped ? p.j : p.i),
          right: this.card(p.swapped ? p.i : p.j),
        };
      }
      return {
        qid: p.qid, kind: "rank", k: p.items.length,
        items: p.items.map((i) => this.card(i)),
      };
    }

    answer1v1(choice, latency) {
      const p = this.pending;
      if (!p || p.kind !== "1v1") return false;
      if (!["left", "right", "tie"].includes(choice)) return false;
      const leftIdx = p.swapped ? p.j : p.i;
      let y = 1;
      if (choice === "left") y = leftIdx === p.i ? 0 : 2;
      else if (choice === "right") y = leftIdx === p.i ? 2 : 0;
      this.ranker.addPair(p.i, p.j, y);
      this.answers.push({
        kind: "1v1", q: p, choice, y, i: p.i, j: p.j,
        latency: Math.round(latency || 0), ts: Date.now(),
      });
      this.pending = null;
      this.ranker.fit(4);
      return true;
    }

    answerRank(order, latency) {
      const p = this.pending;
      if (!p || p.kind !== "rank") return false;
      const items = p.items.slice();
      if (!Array.isArray(order) || order.length !== items.length) return false;
      const a = order.slice().sort((x, y) => x - y).join(",");
      const b = items.slice().sort((x, y) => x - y).join(",");
      if (a !== b) return false;
      this.ranker.addRank(order);
      this.answers.push({
        kind: "rank", q: p, order: order.slice(),
        latency: Math.round(latency || 0), ts: Date.now(),
      });
      this.pending = null;
      this.ranker.fit(4);
      return true;
    }

    undo() {
      if (!this.answers.length) return false;
      const a = this.answers.pop();
      this.ranker.pop();
      this.pending = a.q && a.q.kind === a.kind ? a.q : null;
      this.flipHist = this.flipHist.filter((x) => x[0] <= this.answers.length);
      return true;
    }

    summary() {
      return this.ranker.summarize(this.props);
    }

    stats() {
      const n = this.items.length;
      const answered = this.answers.length;
      const per = ETA_PER[this.mode] || 1.4;
      const base = {
        answered, n, decided: 0, tau: null, progress: 0,
        basic: false, fine: false, basicAt: BASIC_AT,
        eta: Math.round(n * per), flip: FLIP_START,
      };
      if (answered < MIN_ANSWERS) return base;

      const s = this.summary();
      const f = s.flip;
      const progress = clamp((FLIP_START - f) / (FLIP_START - FLIP_FINE), 0, 1);
      const basic = f <= FLIP_BASIC;
      const fine = f <= FLIP_FINE;

      const h = this.flipHist;
      if (!h.length || h[h.length - 1][0] !== answered) {
        h.push([answered, f]);
        if (h.length > 80) this.flipHist = h.slice(-80);
      }
      let eta = 0;
      if (!basic) {
        const frac = clamp((f - FLIP_BASIC) / (FLIP_START - FLIP_BASIC), 0, 1);
        eta = Math.round(n * per * frac);
        const w = this.flipHist.slice(-Math.min(40, this.flipHist.length));
        if (w.length >= 12) {
          const dq = w[w.length - 1][0] - w[0][0];
          const df = w[0][1] - w[w.length - 1][1];
          if (dq > 5 && df > 1e-4) {
            const dyn = Math.round((f - FLIP_BASIC) / (df / dq));
            eta = Math.min(eta, Math.max(0, dyn));
          }
        }
      }

      let decided = 0;
      for (let i = 0; i < n; i++) {
        let mx = 0;
        for (let k = 0; k < s.tierP[i].length; k++) mx = Math.max(mx, s.tierP[i][k]);
        if (mx > 0.75) decided += 1;
      }

      return {
        answered, n, decided, tau: s.tau, progress, basic, fine,
        basicAt: BASIC_AT, eta, flip: f,
      };
    }

    quality() {
      const ans = this.answers;
      if (!ans.length) return null;
      const lat = ans.map((a) => (a.latency || 0) / 1000).sort((a, b) => a - b);
      const med = lat.length % 2
        ? lat[(lat.length - 1) / 2]
        : (lat[lat.length / 2 - 1] + lat[lat.length / 2]) / 2;
      const p90 = lat[Math.min(lat.length - 1, Math.floor(0.9 * (lat.length - 1)))];
      const q = { latency_med: r2(med), latency_p90: r2(p90) };

      const ties = ans.filter((a) => a.kind === "1v1");
      if (ties.length) {
        q.tie_rate = r3(ties.filter((a) => a.choice === "tie").length / ties.length);
        const lb = ties.filter((a) => a.choice === "left" || a.choice === "right");
        if (lb.length) {
          const l = lb.filter((a) => a.choice === "left").length / lb.length;
          q.left_rate = r3(l);
          q.pos_bias = r3(Math.abs(l - 0.5) * 2);
        }
      }

      const th = this.ranker.theta;
      let contra = 0, tot = 0;
      for (const a of ans) {
        if (a.kind === "1v1") {
          if (a.y === 1) continue;
          tot += 1;
          if (a.y === 0) { if (th[a.i] < th[a.j]) contra += 1; }
          else if (a.y === 2) { if (th[a.i] > th[a.j]) contra += 1; }
        } else {
          for (let x = 0; x < a.order.length; x++) {
            for (let y = x + 1; y < a.order.length; y++) {
              tot += 1;
              if (th[a.order[x]] < th[a.order[y]]) contra += 1;
            }
          }
        }
      }
      q.contradiction = r3(contra / Math.max(tot, 1));
      q.covered = this.ranker.ask.reduce((c, v) => c + (v > 0 ? 1 : 0), 0);
      return q;
    }

    elapsedMin() {
      const ms = this.answers.reduce((s, a) => s + (a.latency || 0), 0);
      return Math.round((ms / 60000) * 10) / 10;
    }

    results() {
      const s = this.summary();
      const n = this.items.length;
      const cards = [];
      for (let i = 0; i < n; i++) {
        const it = this.items[i];
        cards.push({
          i, id: it.id, name: it.name, img: it.img, attrs: it.attrs,
          rank: s.rep[i],
          rankLo: s.lo[i],
          rankHi: s.hi[i],
          theta: this.ranker.theta[i],
          tier: s.tier[i],
          tierP: Array.from(s.tierP[i]),
          conf: s.tierP[i][s.tier[i] - 1],
          asked: this.ranker.ask[i],
        });
      }
      cards.sort((a, b) => a.rank - b.rank || a.i - b.i);
      const tiers = [1, 2, 3, 4, 5].map((k) => cards.filter((c) => c.tier === k));
      const st = this.stats();
      const xp = Analysis.build(this.items, this.ranker.theta, this.ranker.Sigma, s.tier, PROFILE_ATTRS);
      return {
        n, mode: this.mode, answered: this.answers.length,
        elapsedMin: this.elapsedMin(), tau: s.tau, flip: s.flip,
        basic: st.basic, fine: st.fine, progress: st.progress, decided: st.decided,
        sizes: s.sizes, tiers,
        cards: cards.map((c) => ({
          ...c, rankLo: Math.round(c.rankLo), rankHi: Math.round(c.rankHi),
        })),
        quality: this.quality(),
        analysis: xp,
      };
    }

    serialize() {
      return {
        v: 1, dataId: DATA.id, ids: this.items.map((it) => it.id),
        mode: this.mode, answers: this.answers, pending: this.pending,
        qseq: this.qseq, basicPrompted: this.basicPrompted,
        startedAt: this.startedAt, filterSpec: this.filterSpec,
      };
    }

    static restore(raw) {
      if (!raw || raw.dataId !== DATA.id) return null;
      if (!Array.isArray(raw.ids) || raw.ids.length < MIN_ITEMS) return null;
      const items = raw.ids.map((id) => ITEM_BY_ID.get(id));
      if (items.some((x) => !x)) return null;
      const mode = MODE_K[raw.mode] ? raw.mode : "r4";
      const n = items.length;
      const k = Math.min(MODE_K[mode], n);
      const inRange = (x) => Number.isInteger(x) && x >= 0 && x < n;

      const s = Object.create(Session.prototype);
      s.items = items;
      s.mode = mode;
      s.k = MODE_K[mode];
      s.props = TIER_PROPS.slice();
      s.answers = [];
      s.pending = null;
      s.qseq = raw.qseq || 0;
      s.basicPrompted = !!raw.basicPrompted;
      s.startedAt = raw.startedAt || Date.now();
      s.filterSpec = raw.filterSpec || null;
      s.rng = LA.rng((Date.now() ^ 0x9e3779b9) >>> 0);
      s.ranker = new Ranker(n);
      s.flipHist = [];

      for (const a of raw.answers || []) {
        if (!a || !a.kind) return null;
        if (a.kind === "1v1") {
          if (!inRange(a.i) || !inRange(a.j) || ![0, 1, 2].includes(a.y)) return null;
          s.ranker.addPair(a.i, a.j, a.y);
        } else if (a.kind === "rank") {
          if (!Array.isArray(a.order) || a.order.length !== k) return null;
          if (!a.order.every(inRange) || new Set(a.order).size !== k) return null;
          s.ranker.addRank(a.order);
        } else {
          return null;
        }
        if (!a.q || !validQuestion(a.q, a.kind, n, k)) a.q = null;
        s.answers.push(a);
      }
      if (s.answers.length) s.ranker.fit(6);

      if (raw.pending && validQuestion(raw.pending, raw.pending.kind, n, k)) {
        s.pending = raw.pending;
      }
      return s;
    }
  }

  function validQuestion(q, kind, n, k) {
    if (!q || q.kind !== kind) return false;
    const inRange = (x) => Number.isInteger(x) && x >= 0 && x < n;
    if (kind === "1v1") return inRange(q.i) && inRange(q.j) && q.i !== q.j;
    if (kind === "rank") {
      return Array.isArray(q.items) && q.items.length === k &&
        q.items.every(inRange) && new Set(q.items).size === k;
    }
    return false;
  }

  /* ================= 存档 ================= */
  function saveSession() {
    if (!session) return;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(session.serialize())); } catch (_) {}
  }
  function loadSavedSession() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      return raw ? Session.restore(raw) : null;
    } catch (_) { return null; }
  }

  /* ================= 界面状态 ================= */
  let session = null;
  let currentQ = null;
  let picked = [];
  let busy = false;
  let qShownAt = 0;
  let lastResults = null;
  let shareUrl = null;
  let shareBlob = null;
  let tipEl = null;

  const wiz = {
    tab: "all",
    filters: {},
    custom: new Set(),
    mode: "r4",
  };

  function modeEstimate(n, mode) {
    return Math.max(6, Math.round(n * (ETA_PER[mode] || 1.4)));
  }

  /* ================= 向导 ================= */
  function attrValues(attr) {
    const present = new Set();
    for (const it of DATA.items) {
      const v = String(it.attrs[attr.key] === undefined ? "" : it.attrs[attr.key]);
      if (v) present.add(v);
    }
    const out = [];
    for (const v of attr.values || []) {
      if (present.has(v)) { out.push(v); present.delete(v); }
    }
    for (const v of Array.from(present).sort()) out.push(v);
    return out;
  }

  function itemMatches(it, filters, ignoreKey) {
    for (const key of Object.keys(filters || {})) {
      if (key === ignoreKey) continue;
      const set = filters[key];
      if (!set || !set.size) continue;
      if (!set.has(String(it.attrs[key] === undefined ? "" : it.attrs[key]))) return false;
    }
    return true;
  }

  function currentItems() {
    if (wiz.tab === "custom") return DATA.items.filter((it) => wiz.custom.has(it.id));
    const keys = Object.keys(wiz.filters);
    if (!keys.length) return DATA.items.slice();
    return DATA.items.filter((it) => itemMatches(it, wiz.filters));
  }

  function valueCountsExcept(key) {
    const base = DATA.items.filter((it) => itemMatches(it, wiz.filters, key));
    const cnt = new Map();
    for (const it of base) {
      const v = String(it.attrs[key] === undefined ? "" : it.attrs[key]);
      if (!v) continue;
      cnt.set(v, (cnt.get(v) || 0) + 1);
    }
    return cnt;
  }

  function snapshotWizard() {
    return {
      tab: wiz.tab,
      filters: Object.fromEntries(Object.entries(wiz.filters).map(([k, s]) => [k, Array.from(s)])),
      custom: Array.from(wiz.custom),
    };
  }

  function hydrateWizard(spec) {
    wiz.tab = "all";
    wiz.filters = {};
    wiz.custom = new Set();
    if (!spec) return;
    if (spec.tab === "custom" && Array.isArray(spec.custom)) {
      wiz.tab = "custom";
      wiz.custom = new Set(spec.custom.filter((id) => ITEM_BY_ID.has(id)));
      return;
    }
    const validAttrs = new Set(DATA.attrs.map((a) => a.key));
    for (const [key, vals] of Object.entries(spec.filters || {})) {
      if (!validAttrs.has(key) || !Array.isArray(vals)) continue;
      const set = new Set(vals.map(String).filter((v) =>
        DATA.items.some((it) => String(it.attrs[key] === undefined ? "" : it.attrs[key]) === v)));
      if (set.size) wiz.filters[key] = set;
    }
    if (validAttrs.has(spec.tab)) wiz.tab = spec.tab;
  }

  function resetWizardState(spec, mode) {
    hydrateWizard(spec);
    wiz.mode = MODE_K[mode] ? mode : "r4";
  }

  function buildTabs() {
    const box = $("#dimtabs");
    box.innerHTML = "";
    const tabs = [{ key: "all", label: "全部" }]
      .concat(DATA.attrs.map((a) => ({ key: a.key, label: a.label })))
      .concat([{ key: "custom", label: "自选" }]);
    for (const t of tabs) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dimbtn" + (wiz.tab === t.key ? " on" : "");
      b.dataset.tab = t.key;
      b.textContent = t.label;
      const active = (t.key === "custom" && wiz.custom.size > 0) ||
        (t.key !== "all" && t.key !== "custom" && wiz.filters[t.key] && wiz.filters[t.key].size > 0);
      if (active) {
        const dot = document.createElement("i");
        dot.className = "fdot";
        b.appendChild(dot);
      }
      b.onclick = () => switchTab(t.key);
      box.appendChild(b);
    }
  }

  function switchTab(key) {
    if (key === "all") {
      wiz.filters = {};
      wiz.custom.clear();
      wiz.tab = "all";
    } else if (key === "custom") {
      wiz.filters = {};
      wiz.tab = "custom";
    } else {
      wiz.custom.clear();
      wiz.tab = key;
    }
    renderWizardAll();
  }

  function toggleFilterValue(key, value) {
    let set = wiz.filters[key];
    if (!set) { set = new Set(); wiz.filters[key] = set; }
    if (set.has(value)) set.delete(value);
    else set.add(value);
    if (!set.size) delete wiz.filters[key];
    renderWizardAll();
  }

  function clearAllFilters() {
    wiz.filters = {};
    wiz.custom.clear();
    wiz.tab = "all";
    renderWizardAll();
  }

  function renderValues() {
    const box = $("#dimvals");
    const attr = DATA.attrs.find((a) => a.key === wiz.tab);
    if (!attr) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    box.classList.remove("hidden");
    box.innerHTML = "";
    const selected = wiz.filters[attr.key] || new Set();
    const counts = valueCountsExcept(attr.key);
    for (const v of attrValues(attr)) {
      const count = counts.get(v) || 0;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "val" + (selected.has(v) ? " on" : "") + (count === 0 && !selected.has(v) ? " zero" : "");
      b.disabled = count === 0 && !selected.has(v);
      b.dataset.value = v;
      b.innerHTML = `${esc(v)} <em>${count}</em>`;
      b.onclick = () => toggleFilterValue(attr.key, v);
      box.appendChild(b);
    }
  }

  function renderCustom() {
    const box = $("#custom");
    const tools = $("#custom-tools");
    if (wiz.tab !== "custom") {
      box.classList.add("hidden");
      box.innerHTML = "";
      tools.classList.add("hidden");
      return;
    }
    box.classList.remove("hidden");
    tools.classList.remove("hidden");
    const scrollTop = box.scrollTop;
    const hint = tools.querySelector(".custom-hint");
    if (hint) hint.textContent = `点选想参与排序的角色（已选 ${wiz.custom.size} ${UNIT}）`;
    box.innerHTML = "";
    for (const it of DATA.items) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "citem" + (wiz.custom.has(it.id) ? " on" : "");
      b.dataset.id = it.id;
      b.setAttribute("aria-pressed", wiz.custom.has(it.id) ? "true" : "false");
      b.style.cssText = styleVars(it);
      b.innerHTML = `<div class="tile">${imgMarkup(it, true)}</div><span class="cname">${esc(it.name)}</span>`;
      b.onclick = () => {
        if (wiz.custom.has(it.id)) wiz.custom.delete(it.id);
        else wiz.custom.add(it.id);
        renderWizardAll();
      };
      box.appendChild(b);
    }
    box.scrollTop = scrollTop;
  }

  function renderActiveFilters() {
    const box = $("#active-filters");
    const chips = [];
    for (const attr of DATA.attrs) {
      const set = wiz.filters[attr.key];
      if (!set || !set.size) continue;
      for (const v of attrValues(attr)) {
        if (!set.has(v)) continue;
        chips.push({ text: `${attr.label}：${v}`, onclick: () => toggleFilterValue(attr.key, v) });
      }
    }
    if (wiz.tab === "custom" && wiz.custom.size) {
      chips.push({
        text: `自选：${wiz.custom.size} ${UNIT}`,
        onclick: () => { wiz.custom.clear(); wiz.tab = "all"; renderWizardAll(); },
      });
    }
    if (!chips.length) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    box.classList.remove("hidden");
    box.innerHTML = "";
    for (const c of chips) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "fchip";
      b.innerHTML = `${esc(c.text)} <span>×</span>`;
      b.onclick = c.onclick;
      box.appendChild(b);
    }
  }

  function renderModes() {
    $$("#modes .mode").forEach((b) => {
      b.classList.toggle("sel", b.dataset.mode === wiz.mode);
    });
  }

  function updateWizardCounts() {
    const items = currentItems();
    const n = items.length;
    $("#cnt").textContent = String(n);
    $("#btn-start").disabled = n < MIN_ITEMS;
    $$("#modes .mode").forEach((b) => {
      const em = b.querySelector("em");
      if (!em) return;
      em.textContent = n >= MIN_ITEMS ? `≈ ${modeEstimate(n, b.dataset.mode)} 题` : "";
    });
    const note = $("#gonote");
    if (n < MIN_ITEMS) {
      note.textContent = `至少选 ${MIN_ITEMS} ${UNIT}才能开始排序（当前 ${n} ${UNIT}）`;
    } else {
      const q = modeEstimate(n, wiz.mode);
      const clicks = wiz.mode === "1v1" ? q : q * (Number(wiz.mode[1]) - 1);
      note.innerHTML = `预计约 <b>${q}</b> 题（约 ${clicks} 次点击）可以出基础报告。` +
        `<br>题数按「需要做决定」的次数估算；一次排多项信息量更大，但每项也多点几下。`;
    }
    const hasFilter = Object.values(wiz.filters).some((s) => s.size > 0) || wiz.custom.size > 0;
    $("#btn-clear").classList.toggle("hidden", !hasFilter);
  }

  function renderWizardAll() {
    buildTabs();
    renderValues();
    renderCustom();
    renderActiveFilters();
    renderModes();
    updateWizardCounts();
    const resume = $("#btn-resume");
    if (resume) resume.classList.toggle("hidden", !(session && session.items && session.items.length));
  }

  function showWizard(spec, mode) {
    resetWizardState(spec, mode || (session ? session.mode : "r4"));
    $("#game").classList.add("hidden");
    $("#report").classList.add("hidden");
    $("#wizard").classList.remove("hidden");
    hideTip();
    renderWizardAll();
  }

  function showGame() {
    $("#wizard").classList.add("hidden");
    $("#report").classList.add("hidden");
    $("#game").classList.remove("hidden");
    hideTip();
  }

  /* ================= 开始新一局 ================= */
  function startNewSession(items, mode) {
    session = new Session(items, mode, snapshotWizard());
    saveSession();
    showGame();
    applyStats(session.stats(), false);
    renderQuestion(session.publicQuestion());
  }

  /* ================= 游戏界面 ================= */
  function fillPick(btn, card) {
    const tile = btn.querySelector(".tile");
    tile.innerHTML = imgMarkup(card, false);
    for (const key of ["--el", "--glow", "--c1", "--c2"]) btn.style.removeProperty(key);
    const st = styleOf(card);
    btn.style.setProperty("--el", st.el);
    btn.style.setProperty("--glow", st.glow);
    btn.style.setProperty("--c1", st.c1);
    btn.style.setProperty("--c2", st.c2);
    btn.querySelector(".pname").textContent = card.name;
    btn.querySelector(".pmeta").textContent = metaText(card);
    btn.classList.remove("picked", "dimmed");
  }

  function renderRank(items) {
    const row = $("#rankrow");
    row.innerHTML = "";
    picked = [];
    row.dataset.k = String(items.length);
    items.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "rcard";
      b.dataset.i = String(c.i);
      b.style.cssText = styleVars(c);
      b.innerHTML = `<span class="badge"></span>${tileHTML(c, false)}<div class="rn">${esc(c.name)}</div>`;
      b.onclick = () => pickRank(c.i);
      row.appendChild(b);
    });
    paintRank();
  }

  function paintRank() {
    const rankRow = $("#rankrow");
    const k = Number(rankRow.dataset.k || 0);
    $$("#rankrow .rcard").forEach((b) => {
      const i = Number(b.dataset.i);
      const p = picked.indexOf(i);
      b.classList.toggle("on", p >= 0);
      b.querySelector(".badge").textContent = p >= 0 ? String(p + 1) : "";
    });
    const left = k - 1 - picked.length;
    const hint = $("#rankhint");
    if (picked.length === 0) hint.textContent = `点第 1 个 = 最喜欢，依次点到第 ${k - 1} 个`;
    else if (left > 0) hint.textContent = `还差 ${left} 个`;
    else hint.textContent = "提交中…";
  }

  function pickRank(i) {
    if (busy || !currentQ || currentQ.kind !== "rank") return;
    const p = picked.indexOf(i);
    if (p >= 0) {
      picked.splice(p, 1);
      paintRank();
      return;
    }
    picked.push(i);
    paintRank();
    if (picked.length >= currentQ.items.length - 1) finishRank();
  }

  function finishRank() {
    if (busy || !currentQ || currentQ.kind !== "rank") return;
    const all = currentQ.items.map((c) => c.i);
    const rest = all.filter((i) => !picked.includes(i));
    const order = [...picked, ...rest];
    const latency = Math.round(performance.now() - qShownAt);
    busy = true;

    $$("#rankrow .rcard").forEach((b) => {
      const i = Number(b.dataset.i);
      if (rest.includes(i)) {
        b.classList.add("on");
        b.querySelector(".badge").textContent = String(currentQ.items.length);
      }
    });

    const ok = session.answerRank(order, latency);
    if (!ok) {
      busy = false;
      picked = [];
      paintRank();
      showToast("这道题没有提交成功，再点一次试试");
      return;
    }
    saveSession();
    applyStats(session.stats(), true);
    setTimeout(() => {
      if (!session) return;
      renderQuestion(session.publicQuestion());
    }, 160);
  }

  function renderQuestion(q) {
    currentQ = q;
    picked = [];
    busy = false;
    qShownAt = performance.now();
    const is1v1 = q.kind === "1v1";
    $("#q1v1").classList.toggle("hidden", !is1v1);
    $("#qrank").classList.toggle("hidden", is1v1);
    if (is1v1) {
      fillPick($("#pick-left"), q.left);
      fillPick($("#pick-right"), q.right);
    } else {
      renderRank(q.items);
    }
    const toPreload = is1v1 ? [q.left, q.right] : q.items;
    for (const c of toPreload) {
      if (c.img) { const im = new Image(); im.src = c.img; }
    }
    saveSession();
  }

  function answer1v1UI(choice) {
    if (busy || !currentQ || currentQ.kind !== "1v1" || !session) return;
    busy = true;
    const latency = Math.round(performance.now() - qShownAt);
    const left = $("#pick-left"), right = $("#pick-right");
    if (choice === "left") { left.classList.add("picked"); right.classList.add("dimmed"); }
    else if (choice === "right") { right.classList.add("picked"); left.classList.add("dimmed"); }
    else { left.classList.add("dimmed"); right.classList.add("dimmed"); }

    const ok = session.answer1v1(choice, latency);
    if (!ok) { busy = false; return; }
    saveSession();
    applyStats(session.stats(), true);
    setTimeout(() => {
      if (!session) return;
      renderQuestion(session.publicQuestion());
    }, 150);
  }

  function undo() {
    if (busy || !session) return;
    if (!session.answers.length) { showToast("没有可以回退的题了"); return; }
    session.undo();
    saveSession();
    hideTip();
    applyStats(session.stats(), false);
    renderQuestion(session.publicQuestion());
  }

  function applyStats(s, allowPrompt) {
    if (!s) return;
    const p = clamp(Number(s.progress) || 0, 0, 1);
    $("#pfill").style.width = (p * 100).toFixed(1) + "%";
    const tick = $("#ptick");
    tick.style.left = (Number(s.basicAt || BASIC_AT) * 100).toFixed(1) + "%";
    tick.classList.toggle("hit", !!s.basic);

    let txt;
    if (s.fine) {
      txt = "已到「精细报告」线（就绪度 100%）· 现在看报告就很稳了";
    } else if (s.basic) {
      txt = `已过基础报告线（就绪度 ${Math.round(p * 100)}%）· 随时可以看报告，继续排会更精细`;
    } else {
      txt = `报告就绪度 ${Math.round(p * 100)}%`;
      if (s.eta !== null && s.eta !== undefined) txt += ` · 大概还要 ${s.eta} 题`;
    }
    if (s.tau !== null && s.tau !== undefined) txt += ` · 置信度 τ ${s.tau.toFixed(2)}`;
    $("#ptext").textContent = txt;
    $("#counter").textContent = `已答 ${s.answered} 题 · 档位已定 ${s.decided}/${s.n}`;

    if (allowPrompt && s.basic && session && !session.basicPrompted) {
      session.basicPrompted = true;
      saveSession();
      $("#basicdlg").classList.remove("hidden");
    }
  }

  /* ================= 报告 ================= */
  function openReport() {
    if (!session || !session.answers.length) {
      showToast("先答几题，报告才有东西可看");
      return;
    }
    let r;
    try {
      r = session.results();
    } catch (e) {
      showToast("报告计算失败：" + (e && e.message ? e.message : e));
      return;
    }
    lastResults = r;
    hideTip();
    $("#game").classList.add("hidden");
    $("#wizard").classList.add("hidden");
    $("#report").classList.remove("hidden");
    renderReport(r);
    $("#report").scrollTop = 0;
  }

  function closeReport() {
    $("#report").classList.add("hidden");
    hideTip();
    if (session) {
      $("#game").classList.remove("hidden");
      renderQuestion(session.publicQuestion());
      applyStats(session.stats(), false);
    }
  }

  function openWizardForNew() {
    hideTip();
    $("#report").classList.add("hidden");
    showWizard(session ? session.filterSpec : null, session ? session.mode : "r4");
  }

  const pct = (x) => Math.round(x * 100) + "%";

  function renderReport(r) {
    const xp = r.analysis || {};
    const q = r.quality || {};
    const H = [];
    const modeTxt = MODE_LABEL[r.mode] || `${r.mode} 模式`;
    const r2pct = Math.round((xp.r2 || 0) * 100);
    const draws = (window.ENGINE_CONST && window.ENGINE_CONST.N_DRAWS) || 240;

    H.push(`<header class="rp-head">
      <h1>${esc(DATA.reportTitle)}</h1>
      <div class="sub">${r.n} ${UNIT} · ${esc(modeTxt)} · 答了 ${r.answered} 题 · ${r.elapsedMin.toFixed(1)} 分钟 · 置信度 τ = ${(r.tau || 0).toFixed(2)}</div>
      ${!r.basic ? `<div class="rp-warn">基础线还没到：这份名单还会变。继续排几题会更稳。</div>` : ""}
    </header>`);

    const id = xp.identity;
    if (id) {
      H.push(`<div class="idcard orn">
        <div class="idlabel">你的称号</div>
        <div class="idtop">
          <div class="idmain">${esc(id.title)}</div>
          <div class="idcode">${esc(id.code)}</div>
        </div>
        <div class="idsub">${esc(id.sub)}</div>
        <div class="idrule"><i></i><b></b><i></i></div>
        <ul class="idlines">${(id.lines || []).map((l) => `<li>${md(l)}</li>`).join("")}</ul>
      </div>`);
    } else if (xp.insufficient) {
      H.push(`<div class="rp-tip">${esc(xp.summary || "角色太少，这一局暂时给不出称号。")}</div>`);
    }

    if (xp.identity && xp.summary) {
      H.push(`<p class="hero-line">${md(xp.summary)}</p>`);
    }

    if (xp.head && xp.head.length) {
      H.push(`<div class="herotop">`);
      xp.head.forEach((c, i) => {
        const it = ITEM_BY_ID.get(c.id) || { name: c.name, attrs: {} };
        H.push(`<div class="ht" title="${esc(c.name)}">${tileHTML(it, true)}<span><em>${i + 1}</em>${esc(c.name)}</span></div>`);
      });
      H.push(`</div>`);
    }

    H.push(`<div class="hstats">
      <div class="hstat"><b>${(r.tau || 0).toFixed(2)}</b><i>置信度 τ</i></div>
      <div class="hstat"><b>${r.decided}</b><i>档位已定（共 ${r.n}）</i></div>
      <div class="hstat"><b>${q.latency_med !== null && q.latency_med !== undefined ? q.latency_med.toFixed(1) + "s" : "—"}</b><i>每题中位耗时</i></div>
      <div class="hstat"><b>${q.contradiction !== null && q.contradiction !== undefined ? pct(q.contradiction) : "—"}</b><i>作答矛盾率</i></div>
    </div>`);

    /* ---- 五档 ---- */
    H.push(`<section><h2>五档名单</h2>`);
    const tierSubs = tierSubLabels(r.sizes, r.n);
    (r.tiers || []).forEach((items, k) => {
      H.push(`<div class="tier tier-${k + 1}">
        <div class="tlab"><b>${esc(TIER_WORDS[k])}</b><i>${items.length} ${UNIT} · ${esc(tierSubs[k] || "")}</i></div>
        <div class="titems">`);
      if (!items.length) H.push(`<span class="tempty">这一档暂时没有角色</span>`);
      for (const c of items) {
        H.push(`<div class="tcard${c.conf < 0.6 ? " amb" : ""}" data-i="${c.i}">${tileHTML(c, true)}<div class="nm">${esc(c.name)}</div></div>`);
      }
      H.push(`</div></div>`);
    });
    H.push(`</section>`);

    /* ---- 前排声优（彩蛋） ---- */
    const vaAll = new Map();
    for (const it of DATA.items) {
      const v = it.attrs && it.attrs.voice;
      if (v) vaAll.set(v, (vaAll.get(v) || 0) + 1);
    }
    const vaTop = new Map();
    for (const c of (r.tiers[0] || []).concat(r.tiers[1] || [])) {
      const it = ITEM_BY_ID.get(c.id);
      const v = it && it.attrs && it.attrs.voice;
      if (v) vaTop.set(v, (vaTop.get(v) || 0) + 1);
    }
    const vaHits = Array.from(vaTop.entries())
      .filter(([v, n]) => n >= 2 && (vaAll.get(v) || 0) >= 2)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh"));
    if (vaHits.length) {
      H.push(`<section><h2>前排声优</h2>
        <p class="dnote">你的「${esc(TIER_WORDS[0])} + ${esc(TIER_WORDS[1])}」里同一位声优出现了 2 次以上（名单里至少带 2 位的声优才计入）。</p>
        <div class="vaRow">` +
        vaHits.map(([v, n]) => `<span class="vaChip"><b>${esc(v)}</b> ×${n}</span>`).join("") +
        `</div></section>`);
    }

    /* ---- 口味画像 ---- */
    if (xp.dims && xp.dims.length) {
      H.push(`<section><h2>你的口味画像</h2>
        <p class="dnote">把每个角色还原成一个「喜好分」（问得越多越准），再看每个属性组的平均喜好分比全体高多少。正数 = 你更吃这一口。单位是比较噪声，<b>+0.6 大致等于「其他条件相同时，有 65% 概率选它」</b>。<br>
        <b>属性标签能解释你 ${r2pct}% 的偏好，剩下的 ${100 - r2pct}% 是「说不上来但就是喜欢」。</b></p>`);
      if (xp.dim_rank && xp.dim_rank.length > 1) {
        H.push(`<div class="dimrank"><b>维度重要性</b>（跨度越大说明你在这上面越挑）：` +
          xp.dim_rank.map((d, i) => `${i + 1}. ${esc(d.label)} <span>${d.span.toFixed(2)}</span>`).join(" · ") +
          `</div>`);
      }
      const dims = xp.dims.slice().sort((a, b) => b.span - a.span);
      const maxb = Math.max(0.4, ...dims.flatMap((d) => d.rows.map((x) => Math.abs(x.eff))));
      for (const d of dims) {
        H.push(`<div class="dimgroup">
          <div class="dname">${esc(d.label)}<span class="dspan">跨度 ${d.span.toFixed(2)}</span></div>
          <p class="dtext">${md(d.text)}</p>`);
        for (const row of d.rows) {
          const w = (Math.abs(row.eff) / maxb) * 50;
          H.push(`<div class="brow">
            <div class="bv${row.sig ? " win" : ""}">${esc(row.v)}</div>
            <div class="wbar"><i class="${row.eff >= 0 ? "pos" : "neg"}" style="width:${w.toFixed(1)}%"></i></div>
            <div class="bn${row.sig ? " sig" : ""}">${row.eff >= 0 ? "+" : ""}${row.eff.toFixed(2)}<span>n=${row.n}</span></div>
          </div>`);
        }
        H.push(`</div>`);
      }
      H.push(`</section>`);
    } else if (!xp.insufficient) {
      H.push(`<section><h2>你的口味画像</h2><p class="dnote">当前范围的角色属性比较单一，暂时算不出系统偏好。</p></section>`);
    }

    /* ---- 例外 ---- */
    if ((xp.loved && xp.loved.length) || (xp.hated && xp.hated.length)) {
      H.push(`<section><h2>说不清的部分</h2>
        <p class="dnote">这些角色没法被上面的属性解释——要么超出你的常规审美，要么正好踩中你的雷点。</p>`);
      const group = (list, label) => {
        if (!list || !list.length) return;
        H.push(`<div class="exlabel">${esc(label)}</div><div class="exrow">`);
        for (const c of list) {
          const it = ITEM_BY_ID.get(c.id) || { name: c.name, attrs: {} };
          H.push(`<div class="excard">${tileHTML(it, true)}<div class="t"><b>${esc(c.name)}</b><span>第 <em>${c.rank}</em> 名<br>${esc(c.why)}</span></div></div>`);
        }
        H.push(`</div>`);
      };
      group(xp.loved, "你喜欢得比画像预期更多");
      group(xp.hated, "比画像预期更不喜欢");
      H.push(`</section>`);
    }

    /* ---- 数据质量 ---- */
    H.push(`<section><h2>这局数据质量</h2><div class="qgrid">`);
    const cells = [
      ["作答总数", `${r.answered} 题`, ""],
      ["覆盖角色", `${q.covered === undefined ? "—" : q.covered}/${r.n}`, ""],
      ["每题中位耗时", `${q.latency_med !== undefined ? q.latency_med.toFixed(1) + " 秒" : "—"}`, ""],
      ["作答矛盾率", q.contradiction !== undefined ? pct(q.contradiction) : "—",
        q.contradiction > 0.3 ? "warn" : q.contradiction < 0.2 ? "good" : ""],
    ];
    if (q.tie_rate !== undefined) {
      cells.push(["「差不多」比例", pct(q.tie_rate), q.tie_rate > 0.35 ? "warn" : ""]);
    }
    if (q.pos_bias !== undefined) {
      cells.push(["左右位置偏好", pct(q.pos_bias), q.pos_bias > 0.2 ? "warn" : "good"]);
    }
    cells.forEach(([k, v, cls]) => {
      H.push(`<div class="qcell ${cls}"><b>${esc(v)}</b><i>${esc(k)}</i></div>`);
    });
    H.push(`</div></section>`);

    /* ---- 说明 ---- */
    H.push(`<section><h2>怎么读这份报告</h2><ul class="note-list">
      <li><b>五档怎么切</b>：按人数比例强制分配（目标 5% / 15% / 30% / 30% / 20%；每档至少 1 位，角色少于 12 位时会退化成尽量均分），所以「档」表示排名位置，不是绝对分数；名单上标注的百分比按当前范围的实际人数计算。</li>
      <li><b>τ（tau）是什么</b>：从后验里抽 ${draws} 次排名，看它们和眼前这份排名的平均一致度。τ = 0.85 意味着「随便抽一对角色，约有 92% 的概率模型会把它们排成同一个顺序」。它不是准确率——真实偏好本来就没有唯一答案。</li>
      <li><b>虚线框的 ?</b>：这个角色落在当前档位的概率还没过 60%，很可能在相邻两档之间摇摆。想让它确定下来，就继续排。</li>
      <li><b>口味权重的符号</b>：正数表示你比基线更偏爱这个属性值。数字的单位是「比较噪声」，所以 +0.8 大致等于「在其他条件相同时，你有 69% 的概率选它」。</li>
      <li><b>为什么只有 ${r2pct}% 能被解释</b>：角色标签是粗颗粒的。两个属性完全相同的角色，你也可能有天壤之别的喜好——那部分就是个人的私货，任何标签模型都测不出来。</li>
      <li><b>声优不算进口味画像</b>：声优一共 40 多个取值，大半只对应一位角色，放进回归只会把解释度虚高，所以它只用来筛范围，另外单独在「前排声优」里列出来。</li>
      <li><b>剧情角色缺的维度</b>：威廉、N 这些剧情 NPC 没有界域 / 三维 / 身高 / 稀有度，这些维度里会直接跳过他们，不会被塞进「未知」组凑数。</li>
      <li><b>这份报告的边界</b>：它描述的是「你此刻的偏好快照」，不是权威排名，也不是对角色的评价。隔一周重排，相邻名次通常会翻动不少——这是人的正常波动，不是算法出错。</li>
      <li><b>数据存哪</b>：所有答案和报告都只在你的浏览器本地计算、保存在这台设备上，没有上传任何服务器。</li>
    </ul></section>`);

    H.push(`<div class="rp-foot">${esc(DATA.credit || "")}<br>${esc(DATA.reportTitle)} · ${new Date().toLocaleDateString("zh-CN")} · 本地生成</div>`);

    $("#rp-body").innerHTML = H.join("");
    bindReportTips(r);
  }

  function bindReportTips(r) {
    const byI = new Map((r.cards || []).map((c) => [c.i, c]));
    $$("#rp-body .tcard").forEach((node) => {
      const c = byI.get(Number(node.dataset.i));
      if (!c) return;
      node.addEventListener("mouseenter", (ev) => showTip(ev, c));
      node.addEventListener("mousemove", moveTip);
      node.addEventListener("mouseleave", hideTip);
    });
  }

  function showTip(ev, c) {
    hideTip();
    tipEl = document.createElement("div");
    tipEl.className = "tip";
    const tiers = (c.tierP || []).map((p, i) => `${esc(TIER_WORDS[i])} ${Math.round(p * 100)}%`).join(" · ");
    tipEl.innerHTML = `<b>${esc(c.name)}</b><br>第 ${c.rank} 名（90% 区间 ${c.rankLo}–${c.rankHi}）` +
      `<br>被比较 ${c.asked} 次<br><span class="tip-dim">${tiers}</span>`;
    document.body.appendChild(tipEl);
    moveTip(ev);
  }
  function moveTip(ev) {
    if (!tipEl) return;
    tipEl.style.left = Math.min(ev.clientX + 14, window.innerWidth - 270) + "px";
    tipEl.style.top = Math.min(ev.clientY + 14, window.innerHeight - 140) + "px";
  }
  function hideTip() {
    if (tipEl) { tipEl.remove(); tipEl = null; }
  }

  /* ================= 分享长图 ================= */
  function closeShare() {
    $("#share").classList.add("hidden");
    if (shareUrl) { URL.revokeObjectURL(shareUrl); shareUrl = null; }
    shareBlob = null;
  }

  async function generateShare() {
    if (!lastResults) return;
    const btn = $("#btn-share");
    if (btn.disabled) return;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "生成中…";
    try {
      if (typeof window.buildShareCard !== "function") throw new Error("分享图模块尚未加载");
      const canvas = await window.buildShareCard(lastResults, (done, total) => {
        if (total > 6) btn.textContent = `生成中 ${done}/${total}`;
      });
      const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
      if (!blob) throw new Error("浏览器不支持导出图片");
      if (shareUrl) URL.revokeObjectURL(shareUrl);
      shareBlob = blob;
      shareUrl = URL.createObjectURL(blob);
      $("#share-img").src = shareUrl;
      $("#share-img").alt = `${DATA.reportTitle || "喜好报告"} 长图`;
      const dl = $("#share-dl");
      dl.href = shareUrl;
      dl.download = `${DATA.reportTitle || "喜好报告"}.png`;
      let can = false;
      try {
        const file = new File([blob], dl.download, { type: "image/png" });
        can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      } catch (_) {}
      $("#share-native").classList.toggle("hidden", !can);
      $("#share").classList.remove("hidden");
    } catch (e) {
      showToast("生成失败：" + (e && e.message ? e.message : e));
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  }

  async function nativeShare() {
    if (!shareBlob) return;
    const name = `${DATA.reportTitle || "喜好报告"}.png`;
    try {
      const file = new File([shareBlob], name, { type: "image/png" });
      await navigator.share({ files: [file], title: DATA.reportTitle || "喜好报告" });
    } catch (_) {}
  }

  /* ================= 提示 ================= */
  let toastTimer = null;
  function showToast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ================= 初始化与事件 ================= */
  function initStatic() {
    document.title = `从夯到拉 · ${DATA.reportTitle || "忘却前夜XP报告"}`;
    $("#wiz-intro").textContent = DATA.intro || "";
    $("#step-dataset-label").textContent = DATA.datasetLabel || `选${DATA.shortTitle || ""}范围`;
    const foot = $("#wiz-foot");
    if (foot) {
      foot.innerHTML = `${esc(DATA.credit || "")}${DATA.credit ? "<br>" : ""}全部计算与存档都只在这台设备的浏览器里完成。`;
    }
    $$("#modes .mode").forEach((b) => {
      const mode = b.dataset.mode;
      const title = b.querySelector("b");
      if (title) title.textContent = mode === "1v1" ? "1v1" : `${MODE_K[mode]} ${UNIT}排序`;
    });
  }

  function preloadAllImages() {
    for (const it of DATA.items) {
      if (!it.img) continue;
      const im = new Image();
      im.decoding = "async";
      im.src = it.img;
    }
  }

  function bindEvents() {
    $("#modes").addEventListener("click", (e) => {
      const b = e.target.closest(".mode");
      if (!b) return;
      wiz.mode = b.dataset.mode;
      renderModes();
      updateWizardCounts();
    });

    $("#btn-start").onclick = () => {
      const items = currentItems();
      if (items.length < MIN_ITEMS) return;
      startNewSession(items, wiz.mode);
    };

    $("#btn-clear").onclick = clearAllFilters;

    $("#btn-custom-all").onclick = () => {
      wiz.custom = new Set(DATA.items.map((it) => it.id));
      renderWizardAll();
    };
    $("#btn-custom-none").onclick = () => {
      wiz.custom.clear();
      renderWizardAll();
    };

    $("#btn-resume").onclick = () => {
      if (!session) return;
      $("#wizard").classList.add("hidden");
      $("#game").classList.remove("hidden");
      renderQuestion(session.publicQuestion());
      applyStats(session.stats(), false);
    };

    $("#pick-left").onclick = () => answer1v1UI("left");
    $("#pick-right").onclick = () => answer1v1UI("right");
    $("#btn-tie").onclick = () => answer1v1UI("tie");
    $("#btn-undo").onclick = undo;
    $("#btn-report").onclick = openReport;
    $("#btn-back").onclick = closeReport;
    $("#btn-restart").onclick = openWizardForNew;
    $("#btn-share").onclick = generateShare;

    $("#dlg-report").onclick = () => {
      $("#basicdlg").classList.add("hidden");
      openReport();
    };
    $("#dlg-continue").onclick = () => $("#basicdlg").classList.add("hidden");
    $("#basicdlg").addEventListener("click", (e) => {
      if (e.target.id === "basicdlg") $("#basicdlg").classList.add("hidden");
    });

    $("#share-close").onclick = closeShare;
    $("#share-native").onclick = nativeShare;
    $("#share").addEventListener("click", (e) => {
      if (e.target.id === "share") closeShare();
    });

    $("#report").addEventListener("scroll", hideTip, { passive: true });

    document.addEventListener("keydown", (e) => {
      const shareOpen = !$("#share").classList.contains("hidden");
      const dlgOpen = !$("#basicdlg").classList.contains("hidden");
      if (e.key === "Escape") {
        if (shareOpen) { closeShare(); return; }
        if (dlgOpen) { $("#basicdlg").classList.add("hidden"); return; }
        if (!$("#report").classList.contains("hidden")) { closeReport(); return; }
        return;
      }
      if (shareOpen || dlgOpen) return;
      if (!$("#report").classList.contains("hidden")) return;
      if ($("#game").classList.contains("hidden")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
        return;
      }
      const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (currentQ && currentQ.kind === "1v1") {
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A" || e.key === "1") {
          e.preventDefault(); answer1v1UI("left");
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D" || e.key === "3") {
          e.preventDefault(); answer1v1UI("right");
        } else if (e.key === " " || e.key === "2") {
          e.preventDefault(); answer1v1UI("tie");
        }
      }
    });
  }

  function loadScript(src) {
    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  /* file:// 打开时，本地文件图片会污染 canvas，无法导出分享图。
     这种情况下才懒加载 js/avatars.js（内嵌的 data URL 版本）。 */
  async function prepareImages() {
    if (location.protocol === "file:" && !window.AVATARS) {
      await loadScript("js/avatars.js");
    }
    if (window.AVATARS) {
      for (const it of DATA.items) {
        const u = window.AVATARS[it.id];
        if (u) it.img = u;
      }
    }
  }

  async function boot() {
    initStatic();
    bindEvents();
    await prepareImages();
    const saved = loadSavedSession();
    if (saved) {
      session = saved;
      let st;
      try { st = session.stats(); } catch (_) { session = null; }
      if (session) {
        if (st && st.basic) session.basicPrompted = true;
        $("#wizard").classList.add("hidden");
        $("#report").classList.add("hidden");
        $("#game").classList.remove("hidden");
        applyStats(st, false);
        renderQuestion(session.publicQuestion());
        if (location.hash === "#report" && session.answers.length) openReport();
      }
    }
    if (!session) showWizard(null, "r4");
    setTimeout(preloadAllImages, 800);
  }

  /* 调试 / 自动化钩子 */
  window.__hangla = {
    get session() { return session; },
    get results() { return lastResults; },
    get currentQuestion() { return currentQ; },
    get busy() { return busy; },
    get shareBlob() { return shareBlob; },
    startAll(mode) {
      wiz.mode = MODE_K[mode] ? mode : "r4";
      wiz.tab = "all";
      wiz.filters = {};
      wiz.custom = new Set();
      startNewSession(DATA.items.slice(), wiz.mode);
    },
    openReport,
    closeReport,
    closeShare,
    showWizard: () => showWizard(null, "r4"),
  };

  boot();
})();
