/* ===================================================================
   从夯到拉 —— 排序引擎
   支持「二选一（含差不多）」与「k 人全排序」。

   模型：每个条目一个潜在喜好分 θ。
     · 二选一：带死区的有序 logit（θi-θj 很小时算差不多）
     · 多人排序：Plackett-Luce 全排名似然
   推断：MAP（牛顿法 + 回溯线搜索）→ 拉普拉斯后验 → 蒙特卡洛排名抽样
          → 每个条目的档位概率 / 排序区间 / 总体置信度 τ
   出题：期望信息增益（EIG）× 档位相关性 × 覆盖率惩罚；多人模式贪心组队
   =================================================================== */
(function (root) {
  "use strict";
  const LA = root.LA;

  const ELL = 0.45;            // 死区宽度：差距小于它就可能判「差不多」
  const PRIOR_SD = 2.0;        // θ 的先验标准差
  const N_DRAWS = 240;         // 后验抽样次数
  const MIN_UNCLAIMED = 1e-9;

  /* 20 点 Gauss-Hermite 节点与权重（标准正态积分用） */
  const GH_X = [-7.6190485416797591, -6.5105901570136551, -5.5787388058932015,
    -4.7345813340460552, -3.9439673506573163, -3.18901481655339,
    -2.4586636111723679, -1.745247320814127, -1.0429453488027511,
    -0.34696415708135592, 0.34696415708135592, 1.0429453488027511,
    1.745247320814127, 2.4586636111723679, 3.18901481655339,
    3.9439673506573163, 4.7345813340460552, 5.5787388058932015,
    6.5105901570136551, 7.6190485416797591];
  const GH_W = [1.2578006724379234e-13, 2.4820623623151755e-10,
    6.127490259982928e-08, 4.402121090230851e-06, 0.00012882627996192928,
    0.00183010313108049, 0.013997837447101022, 0.061506372063976897,
    0.16173933398399998, 0.26079306344955488, 0.26079306344955488,
    0.16173933398399998, 0.061506372063976897, 0.013997837447101022,
    0.00183010313108049, 0.00012882627996192928, 4.402121090230851e-06,
    6.127490259982928e-08, 2.4820623623151755e-10, 1.2578006724379234e-13];

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const sigmoid = (x) => 1 / (1 + Math.exp(-clamp(x, -30, 30)));

  function entropy3(a, b, c) {
    let s = 0;
    if (a > 0) s -= a * Math.log(a);
    if (b > 0) s -= b * Math.log(b);
    if (c > 0) s -= c * Math.log(c);
    return s;
  }

  /* 把目标比例换成每档人数。
     n 太小（<12）时退化为尽量均分；n 够大时保留 5%/15%/30%/30%/20%。 */
  function tierSizes(n, props) {
    const k = props.length;
    if (n <= 0) return new Array(k).fill(0);
    if (n < 12) {
      const base = Math.floor(n / k);
      const out = new Array(k).fill(base);
      for (let i = 0; i < n - base * k; i++) out[i] += 1;
      return out;
    }
    const raw = props.map((p) => p * n);
    const sizes = raw.map((v) => Math.max(1, Math.floor(v)));
    let diff = n - sizes.reduce((a, b) => a + b, 0);
    const order = raw
      .map((v, i) => [v - Math.floor(v), i])
      .sort((a, b) => b[0] - a[0] || a[1] - b[1])
      .map((x) => x[1]);
    for (let i = 0; diff > 0 && i < 10000; i++) {
      sizes[order[i % k]] += 1;
      diff -= 1;
    }
    for (let i = 0; diff < 0 && i < 10000; i++) {
      const idx = order[(order.length - 1) - (i % k)];
      if (sizes[idx] > 1) { sizes[idx] -= 1; diff += 1; }
    }
    return sizes;
  }

  class Ranker {
    constructor(n, delta = ELL, priorSd = PRIOR_SD) {
      this.n = n;
      this.delta = delta;
      this.priorSd = priorSd;
      this.priorPrec = 1 / (priorSd * priorSd);

      this.theta = new Float64Array(n);
      this.Sigma = LA.eye(n, priorSd * priorSd);

      this.obs = [];
      this.ask = new Float64Array(n);
      this.pairSeen = new Map();

      this._rev = 0;
      this._cache = null;
    }

    /* ---------------- 观测整理 ---------------- */
    _pairArrays() {
      const a = [], b = [], y = [];
      for (const o of this.obs) {
        if (o.type === "p") { a.push(o.i); b.push(o.j); y.push(o.y); }
      }
      return [a, b, y];
    }

    /* 把一次完整排序拆成若干 Plackett-Luce 事件：每个后缀都是一个「谁排第一」的选择 */
    _events() {
      const events = [];
      for (const o of this.obs) {
        if (o.type !== "r") continue;
        for (let t = 0; t < o.seq.length - 1; t++) events.push(o.seq.slice(t));
      }
      return events;
    }

    _arrays() {
      return { pairs: this._pairArrays(), events: this._events() };
    }

    _logPosterior(theta, pairs, events) {
      const [a, b, y] = pairs;
      let ll = 0;
      for (let e = 0; e < y.length; e++) {
        const d = theta[a[e]] - theta[b[e]];
        const s1 = sigmoid(d + this.delta);
        const s2 = sigmoid(d - this.delta);
        const p = y[e] === 0 ? s2 : y[e] === 1 ? s1 - s2 : 1 - s1;
        ll += Math.log(Math.max(p, MIN_UNCLAIMED));
      }
      for (const ev of events) {
        let mx = -Infinity;
        for (const idx of ev) if (theta[idx] > mx) mx = theta[idx];
        let sum = 0;
        for (const idx of ev) sum += Math.exp(theta[idx] - mx);
        ll += theta[ev[0]] - mx - Math.log(sum);
      }
      let quad = 0;
      for (let i = 0; i < this.n; i++) quad += theta[i] * theta[i];
      return ll - 0.5 * this.priorPrec * quad;
    }

    /* 返回 [梯度, 负海森矩阵] */
    _gradHess(theta, pairs, events) {
      const n = this.n;
      const [a, b, y] = pairs;
      const g = new Float64Array(n);
      const H = LA.mat(n, n);

      for (let i = 0; i < n; i++) {
        g[i] = -this.priorPrec * theta[i];
        H[i][i] = this.priorPrec;
      }

      for (let e = 0; e < y.length; e++) {
        const d = theta[a[e]] - theta[b[e]];
        const s1 = sigmoid(d + this.delta);
        const s2 = sigmoid(d - this.delta);
        const A = s1 * (1 - s1);
        const B = s2 * (1 - s2);
        let ge, he;
        if (y[e] === 0) { ge = 1 - s2; he = B; }
        else if (y[e] === 2) { ge = -s1; he = A; }
        else {
          const p = Math.max(s1 - s2, MIN_UNCLAIMED);
          const dA = A * (1 - 2 * s1);
          const dB = B * (1 - 2 * s2);
          ge = (A - B) / p;
          he = -(dA - dB) / p + ((A - B) * (A - B)) / (p * p);
        }
        if (!(he > 1e-9)) he = 1e-9;
        g[a[e]] += ge; g[b[e]] -= ge;
        H[a[e]][a[e]] += he; H[b[e]][b[e]] += he;
        H[a[e]][b[e]] -= he; H[b[e]][a[e]] -= he;
      }

      for (const ev of events) {
        let mx = -Infinity;
        for (const idx of ev) if (theta[idx] > mx) mx = theta[idx];
        const p = ev.map((idx) => Math.exp(theta[idx] - mx));
        let sum = 0;
        for (const v of p) sum += v;
        for (let t = 0; t < ev.length; t++) p[t] /= sum;

        g[ev[0]] += 1;
        for (let t = 0; t < ev.length; t++) g[ev[t]] -= p[t];

        for (let u = 0; u < ev.length; u++) {
          for (let v = 0; v < ev.length; v++) {
            let info = -p[u] * p[v];
            if (u === v) info += p[u];
            H[ev[u]][ev[v]] += info;
          }
        }
      }

      LA.sym(H);
      return [g, H];
    }

    /* ---------------- 拟合 ---------------- */
    fit(iters = 4) {
      const n = this.n;
      const { pairs, events } = this._arrays();
      let theta = Float64Array.from(this.theta);
      let f = this._logPosterior(theta, pairs, events);

      for (let it = 0; it < iters; it++) {
        const [g, H] = this._gradHess(theta, pairs, events);
        let step;
        try { step = LA.solveSym(H, g); } catch (_) { break; }

        let maxStep = 0;
        for (let i = 0; i < n; i++) {
          step[i] = clamp(step[i], -2.5, 2.5);
          if (Math.abs(step[i]) > maxStep) maxStep = Math.abs(step[i]);
        }
        if (maxStep < 1e-10) break;

        let t = 1, ok = false, cand = null, fc = f;
        for (let ls = 0; ls < 10; ls++) {
          cand = new Float64Array(n);
          for (let i = 0; i < n; i++) cand[i] = theta[i] + t * step[i];
          fc = this._logPosterior(cand, pairs, events);
          if (fc >= f - 1e-12) { ok = true; break; }
          t *= 0.5;
        }
        if (!ok) break;
        theta = cand;
        f = fc;
        if (t * maxStep < 1e-8) break;
      }

      /* 去掉整体平移（只有相对差距有意义） */
      let mean = 0;
      for (let i = 0; i < n; i++) mean += theta[i];
      mean /= n;
      for (let i = 0; i < n; i++) theta[i] -= mean;

      /* 在最终点重算海森矩阵，取逆作为后验协方差 */
      const [, H2] = this._gradHess(theta, pairs, events);
      let Sigma;
      try {
        Sigma = LA.invSym(H2);
      } catch (_) {
        Sigma = LA.eye(n, this.priorSd * this.priorSd);
      }

      /* 中心化参数下的协方差：P Σ P */
      const rowMean = new Float64Array(n);
      let grand = 0;
      for (let i = 0; i < n; i++) {
        let s = 0;
        for (let j = 0; j < n; j++) s += Sigma[i][j];
        rowMean[i] = s / n;
        grand += rowMean[i];
      }
      grand /= n;
      const centered = LA.mat(n, n);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const v = Sigma[i][j] - rowMean[i] - rowMean[j] + grand;
          centered[i][j] = v;
        }
      }
      /* 对称化，避免浮点误差让 Cholesky 失败 */
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const v = (centered[i][j] + centered[j][i]) / 2;
          centered[i][j] = v;
          centered[j][i] = v;
        }
      }

      this.theta = theta;
      this.Sigma = centered;
      this._cache = null;
      return this;
    }

    /* ---------------- 后验抽样与汇总 ---------------- */
    draws(rng, nDraws = N_DRAWS) {
      const n = this.n;
      const A = LA.mat(n, n);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) A[i][j] = this.Sigma[i][j];
        A[i][i] += 1e-8;
      }
      const L = LA.cholesky(A);
      const ranks = new Int16Array(n * nDraws);
      const z = new Float64Array(n);
      const eps = new Float64Array(n);
      const idx = new Array(n);
      for (let d = 0; d < nDraws; d++) {
        for (let i = 0; i < n; i++) eps[i] = rng.normal();
        for (let i = 0; i < n; i++) {
          const Li = L[i];
          let s = this.theta[i];
          for (let k = 0; k <= i; k++) s += Li[k] * eps[k];
          z[i] = s;
          idx[i] = i;
        }
        idx.sort((p, q) => z[q] - z[p] || p - q);
        for (let r = 0; r < n; r++) ranks[idx[r] * nDraws + d] = r + 1;
      }
      return ranks;
    }

    summarize(props) {
      const key = String(this._rev) + "|" + props.join(",");
      if (this._cache && this._cache.key === key) return this._cache.summary;

      const n = this.n, nd = N_DRAWS, K = props.length;
      const rng = LA.rng(20260101);
      const ranks = this.draws(rng, nd);
      const sizes = tierSizes(n, props);
      const cuts = [];
      let acc = 0;
      for (let i = 0; i < sizes.length - 1; i++) { acc += sizes[i]; cuts.push(acc); }

      const order = [];
      for (let i = 0; i < n; i++) order.push(i);
      order.sort((p, q) => this.theta[q] - this.theta[p] || p - q);
      const rep = new Int16Array(n);
      for (let r = 0; r < n; r++) rep[order[r]] = r + 1;

      const tier = new Int8Array(n);
      for (let i = 0; i < n; i++) {
        let t = 1;
        for (const c of cuts) if (rep[i] > c) t++;
        tier[i] = t;
      }

      const tierP = LA.mat(n, K);
      for (let i = 0; i < n; i++) {
        for (let d = 0; d < nd; d++) {
          const rk = ranks[i * nd + d];
          let t = 1;
          for (const c of cuts) if (rk > c) t++;
          tierP[i][t - 1] += 1;
        }
      }
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < K; k++) tierP[i][k] /= nd;
      }

      /* 排序名的 5% / 95% 分位（线性插值） */
      const lo = new Float64Array(n), hi = new Float64Array(n);
      const buf = new Float64Array(nd);
      const pct = (q) => {
        const pos = (nd - 1) * q;
        const b = Math.floor(pos);
        const c = Math.min(b + 1, nd - 1);
        const w = pos - b;
        return buf[b] * (1 - w) + buf[c] * w;
      };
      for (let i = 0; i < n; i++) {
        for (let d = 0; d < nd; d++) buf[d] = ranks[i * nd + d];
        buf.sort();
        lo[i] = pct(0.05);
        hi[i] = pct(0.95);
      }

      /* 平均 Kendall τ：以第 0 次抽样为基准，看后验里有多少概率与它同序 */
      let agreeSum = 0, nPairs = 0;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const base = ranks[i * nd] < ranks[j * nd];
          let agree = 0;
          for (let d = 0; d < nd; d++) {
            if ((ranks[i * nd + d] < ranks[j * nd + d]) === base) agree++;
          }
          agreeSum += agree / nd;
          nPairs++;
        }
      }
      const tau = 2 * (agreeSum / Math.max(nPairs, 1)) - 1;

      /* 档位摇摆程度：1 - 最可能的档位概率，取平均 */
      let flip = 0;
      for (let i = 0; i < n; i++) {
        let mx = 0;
        for (let k = 0; k < K; k++) if (tierP[i][k] > mx) mx = tierP[i][k];
        flip += 1 - mx;
      }
      flip /= n;

      const summary = { tier, tierP, tau, order, rep, flip, lo, hi, ranks, nd, cuts, sizes };
      this._cache = { key, summary };
      return summary;
    }

    /* ---------------- 出题 ---------------- */
    _eigAll() {
      const n = this.n, th = this.theta, Sig = this.Sigma;
      const s = new Float64Array(n);
      for (let i = 0; i < n; i++) s[i] = Sig[i][i];
      const E = LA.mat(n, n);
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const mu = th[i] - th[j];
          const v = Math.max(s[i] + s[j] - 2 * Sig[i][j], 1e-8);
          const sd = Math.sqrt(v);
          let pb0 = 0, pb1 = 0, pb2 = 0, ee = 0;
          for (let k = 0; k < 20; k++) {
            const z = mu + sd * GH_X[k];
            const s1 = sigmoid(z + this.delta);
            const s2 = sigmoid(z - this.delta);
            const p0 = s2, p1 = s1 - s2, p2 = 1 - s1;
            pb0 += GH_W[k] * p0;
            pb1 += GH_W[k] * p1;
            pb2 += GH_W[k] * p2;
            ee += GH_W[k] * entropy3(p0, p1, p2);
          }
          const info = Math.max((entropy3(pb0, pb1, pb2) - ee) / Math.LN2, 1e-6);
          E[i][j] = info;
          E[j][i] = info;
        }
      }
      return E;
    }

    _score(props, answered) {
      const n = this.n;
      const E = this._eigAll();
      let W;
      if (this.obs.length < 6) {
        W = E;
      } else {
        const tp = this.summarize(props).tierP;
        const K = props.length;
        W = LA.mat(n, n);
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            let dot = 0;
            for (let k = 0; k < K; k++) dot += tp[i][k] * tp[j][k];
            const relevance = 1 - dot;
            const v = E[i][j] * (0.30 + 0.70 * relevance);
            W[i][j] = v;
            W[j][i] = v;
          }
        }
      }
      const sc = LA.mat(n, n);
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const seen = this.pairSeen.get(i * n + j) || 0;
          let v = W[i][j] / ((1 + 0.55 * (this.ask[i] + this.ask[j])) * (1 + 4 * seen));
          if (answered < 2 * n && (this.ask[i] === 0 || this.ask[j] === 0)) v *= 1.9;
          sc[i][j] = v;
          sc[j][i] = v;
        }
      }
      return [W, sc];
    }

    nextSet(k, rng, answered, props) {
      const n = this.n;
      const [W, sc] = this._score(props, answered);
      let best = -Infinity, bi = 0, bj = 1;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (sc[i][j] > best) { best = sc[i][j]; bi = i; bj = j; }
        }
      }
      if (k <= 2) return [bi, bj];
      const chosen = [bi, bj];
      const want = Math.min(k, n);
      while (chosen.length < want) {
        let bestG = -Infinity, bestC = -1;
        for (let c = 0; c < n; c++) {
          if (chosen.indexOf(c) >= 0) continue;
          let sumW = 0;
          for (const ch of chosen) sumW += W[ch][c];
          const g = sumW / (1 + 0.55 * this.ask[c]);
          if (g > bestG) { bestG = g; bestC = c; }
        }
        if (bestC < 0) break;
        chosen.push(bestC);
      }
      return chosen;
    }

    predict(i, j) {
      const d = this.theta[i] - this.theta[j];
      const v = this.Sigma[i][i] + this.Sigma[j][j] - 2 * this.Sigma[i][j];
      const z = d / Math.sqrt(Math.max(1 + (Math.PI * v) / 8, 1e-8));
      const s1 = sigmoid(z + this.delta);
      const s2 = sigmoid(z - this.delta);
      return [s2, Math.max(s1 - s2, 0), Math.max(1 - s1, 0)];
    }

    /* ---------------- 记录 ---------------- */
    addPair(i, j, y) {
      this.obs.push({ type: "p", i, j, y });
      const key = Math.min(i, j) * this.n + Math.max(i, j);
      this.pairSeen.set(key, (this.pairSeen.get(key) || 0) + 1);
      this.ask[i] += 1;
      this.ask[j] += 1;
      this._rev += 1;
      this._cache = null;
    }

    addRank(seq) {
      this.obs.push({ type: "r", seq: seq.slice() });
      for (const i of seq) this.ask[i] += 1;
      for (let a = 0; a < seq.length; a++) {
        for (let b = a + 1; b < seq.length; b++) {
          const key = Math.min(seq[a], seq[b]) * this.n + Math.max(seq[a], seq[b]);
          this.pairSeen.set(key, (this.pairSeen.get(key) || 0) + 1);
        }
      }
      this._rev += 1;
      this._cache = null;
    }

    pop() {
      if (!this.obs.length) return null;
      const o = this.obs.pop();
      const dec = (i, j) => {
        const key = Math.min(i, j) * this.n + Math.max(i, j);
        const c = (this.pairSeen.get(key) || 0) - 1;
        if (c <= 0) this.pairSeen.delete(key);
        else this.pairSeen.set(key, c);
      };
      if (o.type === "p") {
        this.ask[o.i] -= 1;
        this.ask[o.j] -= 1;
        dec(o.i, o.j);
      } else {
        for (const i of o.seq) this.ask[i] -= 1;
        for (let a = 0; a < o.seq.length; a++) {
          for (let b = a + 1; b < o.seq.length; b++) dec(o.seq[a], o.seq[b]);
        }
      }
      this._rev += 1;
      this._cache = null;
      if (this.obs.length) this.fit(5);
      else {
        this.theta = new Float64Array(this.n);
        this.Sigma = LA.eye(this.n, this.priorSd * this.priorSd);
      }
      return o;
    }
  }

  root.Ranker = Ranker;
  root.tierSizes = tierSizes;
  root.ENGINE_CONST = { ELL, PRIOR_SD, N_DRAWS };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { Ranker, tierSizes, ENGINE_CONST: root.ENGINE_CONST };
  }
})(typeof window !== "undefined" ? window : globalThis);
