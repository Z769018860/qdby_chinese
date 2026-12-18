/* ===================================================================
   从夯到拉 · 忘却前夜版 —— 报告墙 & 大众口味
   存储借用小游戏站现有 Waline 兼容层的评论接口（EdgeOne Blob）：
     · 上传：POST  https://morimens.qingdengbuyi.top/api/waline/api/comment
              body { url: PATH, nick, comment: "MORIMENS_XP_REPORT_V1:<base64url(json)>" }
     · 列表：GET   .../api/comment?path=PATH&page=N&pageSize=100
   前缀 MORIMENS_XP_REPORT_V1: 以 MORIMENS_*_V*: 开头，会被服务端识别为机器记录，
   不会混进留言板的「全站最新」。载荷里只有称号、五档顺序、维度效应与一句话总结，
   不含答题明细。
   =================================================================== */
(function (root) {
  "use strict";

  const API = root.XP_API_BASE || "https://morimens.qingdengbuyi.top/api/waline/api";
  const PATH = "/__morimens_xp_reports__/";
  const PREFIX = "MORIMENS_XP_REPORT_V1:";
  const PAGE_SIZE = 100;
  const MAX_PAGES = 8;
  const CACHE_TTL = 60 * 1000;
  const MINE_KEY = "hangla.morimens.xp.mine.v1";
  const NICK_KEY = "hangla.morimens.xp.nick.v1";

  /* ---------- base64url（UTF-8 安全） ---------- */
  function encodePayload(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodePayload(text) {
    let s = text;
    if (s[0] === "{") return JSON.parse(s);
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    const bin = atob(s);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  /* ---------- 本机记录 ---------- */
  function getMine() {
    try {
      const a = JSON.parse(localStorage.getItem(MINE_KEY) || "[]");
      return new Set(Array.isArray(a) ? a.map(String) : []);
    } catch (_) { return new Set(); }
  }
  function addMine(id) {
    if (!id) return;
    const s = getMine();
    s.add(String(id));
    try { localStorage.setItem(MINE_KEY, JSON.stringify(Array.from(s).slice(-60))); } catch (_) {}
  }
  function getNick() {
    try { return localStorage.getItem(NICK_KEY) || ""; } catch (_) { return ""; }
  }
  function setNick(nick) {
    try { localStorage.setItem(NICK_KEY, String(nick || "").slice(0, 16)); } catch (_) {}
  }

  /* ---------- 上传 ---------- */
  function buildPayload(r) {
    const xp = (r && r.analysis) || {};
    const idn = xp.identity;
    const dims = {};
    for (const d of xp.dims || []) {
      if (!d.rows || d.rows.length < 2) continue;
      dims[d.key] = d.rows.map((row) => [String(row.v), Math.round(row.eff * 100) / 100]);
    }
    const cards = (r.cards || []).slice().sort((a, b) => a.rank - b.rank);
    return {
      v: 1,
      m: r.mode,
      n: r.n,
      a: r.answered,
      tau: Math.round((r.tau || 0) * 100) / 100,
      r2: Math.round((xp.r2 || 0) * 100) / 100,
      t: idn && idn.title ? String(idn.title).slice(0, 24) : "神秘派",
      c: idn && idn.code ? String(idn.code).slice(0, 8) : "X-X",
      s: String(xp.summary || "").slice(0, 160),
      z: (r.sizes || []).slice(0, 5),
      o: cards.map((c) => c.id),
      d: dims,
    };
  }

  async function uploadReport(r, nick) {
    const name = String(nick || "").trim().slice(0, 16) || "匿名";
    const payload = buildPayload(r);
    const res = await fetch(API + "/comment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: PATH, nick: name, comment: PREFIX + encodePayload(payload) }),
    });
    let j = null;
    try { j = await res.json(); } catch (_) {}
    if (!res.ok || !j || j.errno) {
      throw new Error((j && j.errmsg) || "HTTP " + res.status);
    }
    const id = j.data && j.data.objectId ? String(j.data.objectId) : "";
    addMine(id);
    setNick(name);
    mem = null;
    return { id, nick: name, payload };
  }

  /* ---------- 列表 ---------- */
  let mem = null;

  function parseRow(row) {
    const raw = typeof row.orig === "string" && row.orig
      ? row.orig
      : String((row && row.comment) || "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    if (!raw.startsWith(PREFIX)) return null;
    let d;
    try { d = decodePayload(raw.slice(PREFIX.length)); } catch (_) { return null; }
    if (!d || d.v !== 1) return null;
    const order = Array.isArray(d.o) ? d.o.filter((x) => typeof x === "string") : [];
    if (!order.length) return null;
    const sizes = Array.isArray(d.z) && d.z.length === 5
      ? d.z.map((x) => Math.max(0, Number(x) || 0))
      : null;
    const dims = {};
    if (d.d && typeof d.d === "object") {
      for (const key of Object.keys(d.d)) {
        if (!Array.isArray(d.d[key])) continue;
        const rows = [];
        for (const pair of d.d[key]) {
          if (!Array.isArray(pair) || pair.length < 2) continue;
          const v = String(pair[0]);
          const eff = Number(pair[1]);
          if (!Number.isFinite(eff)) continue;
          rows.push([v, eff]);
        }
        if (rows.length >= 2) dims[key] = rows;
      }
    }
    const n = Number(d.n) || order.length;
    return {
      id: String(row.objectId || ""),
      nick: String(row.nick || "匿名").slice(0, 20),
      time: Number(row.time || row.objectId) || Date.parse(row.insertedAt) || 0,
      mode: String(d.m || "r4"),
      n,
      answered: Number(d.a) || 0,
      tau: Number(d.tau) || 0,
      r2: Number(d.r2) || 0,
      title: String(d.t || "神秘派").slice(0, 24),
      code: String(d.c || "X-X").slice(0, 8),
      summary: String(d.s || "").slice(0, 160),
      sizes,
      order: order.slice(0, 120).map((x) => x.slice(0, 48)),
      dims,
    };
  }

  async function listReports(force) {
    if (!force && mem && Date.now() - mem.at < CACHE_TTL) return mem;
    const reports = [];
    let total = 0;
    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = API + "/comment?path=" + encodeURIComponent(PATH) +
        "&page=" + page + "&pageSize=" + PAGE_SIZE + "&sortBy=insertedAt_desc&lang=zh-CN";
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const j = await res.json();
      if (!j || j.errno) throw new Error((j && j.errmsg) || "接口返回错误");
      const data = j.data || {};
      const rows = Array.isArray(data.data) ? data.data : Array.isArray(data) ? data : [];
      total = Number(data.count) || rows.length;
      for (const row of rows) {
        const rep = parseRow(row);
        if (rep) reports.push(rep);
      }
      if (rows.length < PAGE_SIZE || page * PAGE_SIZE >= total) break;
    }
    reports.sort((a, b) => b.time - a.time);
    mem = { at: Date.now(), reports, total };
    return mem;
  }

  /* ---------- 大众汇总 ---------- */
  function aggregate(reports, opts) {
    const exclude = (opts && opts.exclude) || null;
    const list = (reports || []).filter((r) => !(exclude && exclude.has(String(r.id))));
    const itemAcc = new Map();
    const dimAcc = new Map();
    const titleCount = new Map();
    let timeMax = 0;

    for (const r of list) {
      const n = r.order.length;
      for (let i = 0; i < n; i++) {
        const p = n > 1 ? 1 - i / (n - 1) : 0.5;
        const e = itemAcc.get(r.order[i]) || { sum: 0, cnt: 0 };
        e.sum += p; e.cnt += 1;
        itemAcc.set(r.order[i], e);
      }
      if (r.title) titleCount.set(r.title, (titleCount.get(r.title) || 0) + 1);
      if (r.time > timeMax) timeMax = r.time;
      for (const key of Object.keys(r.dims || {})) {
        let m = dimAcc.get(key);
        if (!m) { m = new Map(); dimAcc.set(key, m); }
        for (const [v, eff] of r.dims[key]) {
          const e = m.get(v) || { sum: 0, n: 0 };
          e.sum += eff; e.n += 1;
          m.set(v, e);
        }
      }
    }

    const items = Array.from(itemAcc.entries())
      .map(([id, e]) => ({ id, score: e.sum / e.cnt, cnt: e.cnt }))
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    const rankOf = new Map();
    items.forEach((x, i) => rankOf.set(x.id, i + 1));

    const props = (root.DATASET && root.DATASET.tierProps) || [0.05, 0.15, 0.3, 0.3, 0.2];
    const sizes = typeof root.tierSizes === "function" ? root.tierSizes(items.length, props) : [];

    const dims = {};
    for (const [key, m] of dimAcc.entries()) {
      const rows = Array.from(m.entries())
        .map(([v, e]) => ({ v, eff: e.sum / e.n, n: e.n }))
        .sort((a, b) => b.eff - a.eff);
      if (rows.length >= 2) {
        dims[key] = { rows, span: rows[0].eff - rows[rows.length - 1].eff };
      }
    }
    const titles = Array.from(titleCount.entries())
      .map(([title, cnt]) => ({ title, cnt, pct: cnt / Math.max(list.length, 1) }))
      .sort((a, b) => b.cnt - a.cnt || a.title.localeCompare(b.title));

    return { n: list.length, itemCount: items.length, items, rankOf, sizes, dims, titles, timeMax };
  }

  /* ---------- 和「我」对比 ---------- */
  function pearson(xs, ys) {
    const n = xs.length;
    if (n < 3) return null;
    let mx = 0, my = 0;
    for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
    mx /= n; my /= n;
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) {
      const dx = xs[i] - mx, dy = ys[i] - my;
      sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
    }
    if (sxx <= 0 || syy <= 0) return null;
    return sxy / Math.sqrt(sxx * syy);
  }

  function compare(r, crowd) {
    const cards = (r.cards || []).slice().sort((a, b) => a.rank - b.rank);
    const n = cards.length;
    const crowdBy = new Map(crowd.items.map((x) => [x.id, x]));
    const common = [];
    for (let i = 0; i < n; i++) {
      const c = cards[i];
      const g = crowdBy.get(c.id);
      if (!g) continue;
      common.push({
        id: c.id,
        pUser: n > 1 ? 1 - i / (n - 1) : 0.5,
        pCrowd: g.score,
        userRank: i + 1,
        crowdRank: crowd.rankOf.get(c.id) || 0,
        diff: 0,
      });
    }
    for (const x of common) x.diff = x.pUser - x.pCrowd;
    const phi = common.length >= 5
      ? pearson(common.map((x) => x.pUser), common.map((x) => x.pCrowd))
      : null;

    const sorted = common.slice().sort((a, b) => b.diff - a.diff);
    const more = sorted.slice(0, 4).filter((x) => x.diff > 0.06);
    const less = sorted.slice().reverse().slice(0, 4).filter((x) => x.diff < -0.06);

    const dimRows = [];
    for (const d of (r.analysis && r.analysis.dims) || []) {
      const cd = crowd.dims[d.key];
      if (!cd || !cd.rows.length) continue;
      const uTop = d.rows[0];
      const cTop = cd.rows[0];
      dimRows.push({
        key: d.key,
        label: d.label,
        uVal: uTop.v, uEff: uTop.eff,
        cVal: cTop.v, cEff: cTop.eff, cN: cTop.n,
        match: uTop.v === cTop.v,
        weight: Math.max(Math.abs(uTop.eff), Math.abs(cTop.eff)),
      });
    }
    dimRows.sort((a, b) => b.weight - a.weight || a.label.localeCompare(b.label, "zh"));

    const myTitle = r.analysis && r.analysis.identity ? r.analysis.identity.title : "神秘派";
    const sameTitle = crowd.titles.find((t) => t.title === myTitle) || null;

    return {
      phi,
      compared: common.length,
      more, less,
      dimRows,
      myTitle,
      sameTitle,
    };
  }

  root.XPCommunity = {
    PATH, PREFIX, API,
    buildPayload, uploadReport, listReports, aggregate, compare,
    getMine, getNick, setNick,
    _parseRow: parseRow, _encode: encodePayload,
  };
})(typeof window !== "undefined" ? window : globalThis);
