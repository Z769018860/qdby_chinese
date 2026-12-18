/* ===================================================================
   从夯到拉 —— 属性画像
   输入排序引擎得到的 θ 与后验协方差，输出：
     1) 每个属性组的边际效应（比全体平均高多少 / 低多少）
     2) 岭回归：属性标签能解释多少偏好（R²），以及每个条目的预测残差
     3) 称号、例外（「说不上来但就是喜欢」的私货）
   这些全部是描述性的，不是因果推断。
   =================================================================== */
(function (root) {
  "use strict";
  const LA = root.LA;

  const mean = (a) => { let s = 0; for (const v of a) s += v; return a.length ? s / a.length : 0; };
  const variance = (a) => {
    const m = mean(a);
    let s = 0;
    for (const v of a) s += (v - m) * (v - m);
    return a.length ? s / a.length : 0;
  };
  const sigmoid = (x) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, x))));
  const r3 = (x) => Math.round(x * 1000) / 1000;

  function strengthWord(b) {
    const a = Math.abs(b);
    if (a >= 1.0) return "非常明显";
    if (a >= 0.55) return "明显";
    if (a >= 0.25) return "有一点";
    return "几乎没有";
  }

  function valueOf(item, key) {
    const v = item && item.attrs ? item.attrs[key] : undefined;
    return v === null || v === undefined ? "" : String(v);
  }

  /* 列出某个属性在当前数据集里实际出现的取值，并保持 meta.values 里的顺序 */
  function presentValues(items, attr) {
    const have = new Set(items.map((it) => valueOf(it, attr.key)).filter(Boolean));
    const ordered = [];
    for (const v of attr.values || []) {
      if (have.has(v)) { ordered.push(v); have.delete(v); }
    }
    for (const v of [...have].sort()) ordered.push(v);
    return ordered;
  }

  function design(items, attrs) {
    const cols = [];
    for (const attr of attrs) {
      const vals = presentValues(items, attr);
      if (vals.length < 2) continue;
      for (const v of vals.slice(1)) {
        cols.push(items.map((it) => (valueOf(it, attr.key) === v ? 1 : 0)));
      }
    }
    const n = items.length;
    const d = cols.length;
    const X = new Array(n);
    for (let i = 0; i < n; i++) {
      const row = new Float64Array(d);
      for (let j = 0; j < d; j++) row[j] = cols[j][i];
      X[i] = row;
    }
    return { X, d };
  }

  function fitRidge(X, y, varDiag) {
    const n = X.length;
    const d = X[0] ? X[0].length : 0;
    if (!d) return null;
    const A = new Array(d);
    for (let i = 0; i < d; i++) A[i] = new Float64Array(d);
    const b = new Float64Array(d);

    for (let r = 0; r < n; r++) {
      const wr = 1 / Math.max(varDiag[r] || 1, 1e-6);
      const Xr = X[r];
      for (let i = 0; i < d; i++) {
        const xi = Xr[i];
        if (!xi) continue;
        b[i] += xi * wr * y[r];
        for (let j = 0; j < d; j++) A[i][j] += xi * wr * Xr[j];
      }
    }

    let tr = 0;
    for (let i = 0; i < d; i++) tr += A[i][i];
    const lam = Math.max(tr / d, 1e-6);
    for (let i = 0; i < d; i++) A[i][i] += lam;

    let inv;
    try { inv = LA.invSym(A); } catch (_) { return null; }
    const beta = new Float64Array(d);
    for (let i = 0; i < d; i++) {
      let s = 0;
      for (let j = 0; j < d; j++) s += inv[i][j] * b[j];
      beta[i] = s;
    }
    return beta;
  }

  function build(items, theta, Sigma, tier, attrs) {
    const n = items.length;
    const out = { ok: true, n, insufficient: false, attrs: attrs || [] };

    const order = [];
    for (let i = 0; i < n; i++) order.push(i);
    order.sort((a, b) => theta[b] - theta[a] || a - b);
    const rank = new Int16Array(n);
    order.forEach((i, r) => { rank[i] = r + 1; });

    const head = order.slice(0, 5).map((i) => ({
      i, id: items[i].id, name: items[i].name, emoji: items[i].emoji,
      rank: rank[i], tier: tier ? tier[i] : null,
    }));
    out.head = head;

    if (n < 12) {
      out.insufficient = true;
      out.r2 = 0;
      out.dims = [];
      out.dim_rank = [];
      out.identity = null;
      out.loved = [];
      out.hated = [];
      out.summary = "当前范围里角色太少，属性画像先不展开（至少需要 12 位角色）；放宽筛选后就能看到，现有的排序与五档仍然有效。";
      return out;
    }

    const varDiag = Sigma.map((row, i) => Math.max(row[i], 1e-9));
    const varT = variance(theta);
    const { X, d } = design(items, attrs || []);
    const beta = fitRidge(X, theta, varDiag);

    let pred, resid, r2;
    if (beta) {
      pred = X.map((row) => {
        let s = 0;
        for (let j = 0; j < row.length; j++) s += row[j] * beta[j];
        return s;
      });
      resid = theta.map((t, i) => t - pred[i]);
      r2 = 1 - variance(resid) / Math.max(varT, 1e-9);
      r2 = Math.max(0, Math.min(1, r2));
    } else {
      pred = new Array(n).fill(0);
      resid = theta.map((t) => t - mean(theta));
      r2 = 0;
    }
    out.r2 = r3(r2);

    /* ---------------- 边际效应 ---------------- */
    const dims = [];
    for (const attr of attrs || []) {
      const vals = presentValues(items, attr);
      if (vals.length < 2) continue;
      const rows = [];
      for (const v of vals) {
        const idx = [];
        items.forEach((it, i) => { if (valueOf(it, attr.key) === v) idx.push(i); });
        const m = idx.length;
        if (m < 2) continue;
        const eff = mean(idx.map((i) => theta[i]));
        let vsum = 0;
        for (const i of idx) vsum += varDiag[i];
        const se = Math.sqrt(vsum / (m * m) + varT / Math.max(m, 1));
        const z = se > 0 ? eff / se : 0;
        rows.push({
          v, eff: r3(eff), se: r3(se), z: Math.round(z * 100) / 100,
          n: m, p_win: r3(sigmoid(eff)), sig: Math.abs(z) >= 2.0,
        });
      }
      rows.sort((a, b) => b.eff - a.eff || b.n - a.n);
      if (rows.length < 2) continue;
      const span = rows[0].eff - rows[rows.length - 1].eff;
      const top = rows[0], bot = rows[rows.length - 1];
      const bits = [];
      if (top.sig && top.eff > 0) {
        bits.push(`${strengthWord(top.eff)}偏爱 **${top.v}**` +
          `（${top.eff >= 0 ? "+" : ""}${top.eff.toFixed(2)}，其他条件相同时有 ` +
          `${Math.round(top.p_win * 100)}% 的概率选它）`);
      }
      if (bot.sig && bot.eff < 0) {
        bits.push(`相对不太吃 **${bot.v}**（${bot.eff >= 0 ? "+" : ""}${bot.eff.toFixed(2)}）`);
      }
      if (!bits.length) {
        if (span >= 0.9) {
          bits.push(`你在「${attr.label}」上看起来有差距（组间最大差距 ${span.toFixed(2)}），` +
            `但每组样本不多、不确定性也大，目前统计上还不显著`);
        } else {
          bits.push(`你在「${attr.label}」上基本没有系统性偏好` +
            `（组间最大差距只有 ${span.toFixed(2)}，统计上不显著）`);
        }
      }
      const tw = typeof attr.titleWeight === "number" && attr.titleWeight > 0 ? attr.titleWeight : 1;
      dims.push({
        key: attr.key, label: attr.label, rows,
        hint: attr.hint || "",
        span: r3(span),
        weight: tw,
        importance: r3(span * tw),
        text: bits.join("，") + "。",
      });
    }

    const dimsSorted = dims.slice().sort((a, b) => b.span - a.span);
    out.dims = dims;
    /* 报告的维度重要性也按「跨度 × 称号权重」排：势力取值多、跨度天然大，
       直接按跨度排会一直挂在第一，看起来像势力占了很大比重。 */
    out.dim_rank = dims.slice()
      .sort((a, b) => b.importance - a.importance || b.span - a.span)
      .map((d) => ({ label: d.label, span: d.span, weight: d.weight, importance: d.importance }));
    /* 称号候选按「效应 × 权重」排：势力取值多（11 组），组间跨度天然比 4 组的界域大，
       直接按跨度排会长期霸占称号；权重写在数据集各维度的 titleWeight 里
       （界域 / 发色 / 瞳色 / 性别 / 身高 / 体重等自身属性加权，势力大幅降权）。
       各维度的原始 span 仍保留在 dims / dim_rank 里，可对照查看。 */
    const titleDims = dims.map((d) => {
      const meta = (attrs || []).find((a) => a.key === d.key);
      const top = d.rows[0], bot = d.rows[d.rows.length - 1];
      const w = d.weight;
      const excl = Array.isArray(meta && meta.titleExclude) ? meta.titleExclude : [];
      const minN = meta && typeof meta.titleMinN === "number" ? meta.titleMinN : 3;
      /* 自身属性（权重 >= 1）门槛略放宽，避免小样本维度被排除后「杂食党」变多 */
      const cut = meta && meta.titleWeight >= 1 ? 0.2 : 0.25;
      const ok = (row, sign) => row.sig && row.n >= minN && excl.indexOf(row.v) < 0 &&
        (sign > 0 ? row.eff > cut : row.eff < -cut);
      const pos = ok(top, 1) ? top.eff * w : 0;
      const neg = ok(bot, -1) ? -bot.eff * w : 0;
      return { d, w, pos, neg, score: Math.max(pos, neg) };
    }).sort((a, b) => b.score - a.score || b.d.span - a.d.span);
    /* 有明确方向的维度：最高或最低的那一组显著、且效应不太小。
       和下面每维的「偏爱 / 不太吃」文案保持同一口径。 */
    const signalDims = titleDims.filter((x) => x.pos > 0 || x.neg > 0).map((x) => x.d);

    /* ---------------- 称号 ---------------- */
    const cands = titleDims
      .filter((x) => x.pos > 0)
      .sort((a, b) => b.pos - a.pos || b.d.span - a.d.span);
    let title, dom, domVal;
    const strong = cands.length > 0;
    if (strong) {
      /* 维度带 alias 的（如「出场率」→「强度党」）直接用称号，不再拼「X控」 */
      const parts = cands.slice(0, 2).map(({ d }) => {
        const t = d.rows[0];
        const meta = (attrs || []).find((a) => a.key === d.key);
        if (meta && meta.alias) return meta.alias;
        if (meta && meta.valueTitle && meta.valueTitle[t.v]) return `${meta.valueTitle[t.v]}控`;
        return `${t.v}控`;
      });
      title = parts.join("·");
      dom = cands[0].d;
      domVal = cands[0].d.rows[0];
    } else {
      title = "杂食党";
      dom = titleDims[0] ? titleDims[0].d : null;
      domVal = dom ? dom.rows[0] : null;
    }

    let driver, dcode;
    if (r2 >= 0.5) { driver = "标签驱动型"; dcode = "T"; }
    else if (r2 >= 0.35) { driver = "半标签半直觉型"; dcode = "H"; }
    else { driver = "直觉驱动型"; dcode = "S"; }

    const attrMeta = (attrs || []).find((a) => dom && a.key === dom.key);
    const dimCode = attrMeta && attrMeta.code ? attrMeta.code : (dom ? "X" : "X");
    const code = `${dcode}-${dimCode}`;
    const sub = dom
      ? `${driver} · ${strong ? `最挑「${dom.label}」 · ` : ""}标签解释度 ${Math.round(r2 * 100)}%`
      : `${driver} · 标签解释度 ${Math.round(r2 * 100)}%`;

    const lines = [];
    if (strong && domVal) {
      lines.push(`「${domVal.v}」是你的第一加分项——其他条件相同时，你有 ` +
        `${Math.round(domVal.p_win * 100)}% 的概率选它。`);
    } else if (signalDims.length) {
      lines.push("你目前的显著偏好更多表现为「不太吃」某些属性，还没有一个稳定的正向加分项。");
    } else {
      lines.push("目前还没有哪个属性表现出显著偏好——这不一定是没口味，也可能只是排得还不够多。");
    }
    const weak = titleDims.length ? titleDims[titleDims.length - 1].d : null;
    if (weak && weak !== dom) {
      const weakHasSignal = weak.rows.some((r) => r.sig && Math.abs(r.eff) >= 0.25);
      if (weakHasSignal) {
        lines.push(`在你相对最不设限的「${weak.label}」上，也已经有属性组出现了统计上显著的差距（跨度 ` +
          `${weak.span.toFixed(2)}）——你的口味挺鲜明。`);
      } else {
        lines.push(`在你相对最不设限的「${weak.label}」上，组间最大差距是 ` +
          `${weak.span.toFixed(2)}，统计上还不显著。`);
      }
    }
    lines.push(`属性标签能解释你 ${Math.round(r2 * 100)}% 的偏好，剩下的 ` +
      `${100 - Math.round(r2 * 100)}% 是别人模仿不来的私货。`);

    out.identity = { title, code, sub, lines, driver };

    /* ---------------- 私货（残差大的例外） ---------------- */
    const predOrder = [];
    for (let i = 0; i < n; i++) predOrder.push(i);
    predOrder.sort((a, b) => pred[b] - pred[a] || a - b);
    const predRank = new Int16Array(n);
    predOrder.forEach((i, r) => { predRank[i] = r + 1; });

    const sdR = Math.sqrt(variance(resid)) || 1.0;
    const byResid = [];
    for (let i = 0; i < n; i++) byResid.push(i);
    byResid.sort((a, b) => resid[b] - resid[a] || a - b);
    const loved = [], hated = [];
    for (const i of byResid) {
      const zr = resid[i] / sdR;
      const t = tier ? tier[i] : 3;
      if (zr > 0.8 && t <= 2 && loved.length < 4) {
        loved.push({
          i, id: items[i].id, name: items[i].name, emoji: items[i].emoji,
          rank: rank[i], resid: Math.round(zr * 100) / 100,
          why: `按画像本该第 ${predRank[i]} 名`,
        });
      }
      if (zr < -0.8 && t >= 4 && hated.length < 4) {
        hated.push({
          i, id: items[i].id, name: items[i].name, emoji: items[i].emoji,
          rank: rank[i], resid: Math.round(zr * 100) / 100,
          why: `按画像本该第 ${predRank[i]} 名`,
        });
      }
    }
    out.loved = loved;
    out.hated = hated;

    /* ---------------- 一句话总结 ---------------- */
    let s = "";
    if (signalDims.length) {
      s = `你在「${signalDims[0].label}」上最有讲究`;
      const weakest = titleDims.length ? titleDims[titleDims.length - 1].d : null;
      if (weakest && weakest !== signalDims[0]) s += `，在「${weakest.label}」上相对最不设限`;
      s += "。";
    } else if (dimsSorted.length) {
      s = "目前还没看出你特别挑哪个属性——继续排几题，答案会更清楚。";
    }
    if (loved.length) {
      s += `最典型的例外是「${loved[0].name}」——它并不符合你的标签画像。`;
    } else if (!s) {
      s = "数据还不够，再排几题会更清楚。";
    }
    out.summary = s;

    return out;
  }

  root.Analysis = { build };
  if (typeof module !== "undefined" && module.exports) module.exports = { build };
})(typeof window !== "undefined" ? window : globalThis);
