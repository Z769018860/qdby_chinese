/* ===================================================================
   从夯到拉 —— 稠密线性代数
   规模只有几十个条目，Cholesky 分解绰绰有余，不依赖任何外部库。
   矩阵统一用「行数组 + Float64Array」表示。
   =================================================================== */
(function (root) {
  "use strict";
  const LA = {};

  LA.mat = (n, m) => {
    const a = new Array(n);
    for (let i = 0; i < n; i++) a[i] = new Float64Array(m);
    return a;
  };

  LA.eye = (n, s = 1) => {
    const a = LA.mat(n, n);
    for (let i = 0; i < n; i++) a[i][i] = s;
    return a;
  };

  /* 就地镜像上三角，保证严格对称 */
  LA.sym = (A) => {
    const n = A.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) A[i][j] = A[j][i];
    }
    return A;
  };

  /* A = L Lᵀ（L 为下三角）；失败时加抖动重试 */
  LA.cholesky = (A) => {
    const n = A.length;
    let jitter = 0;
    for (let attempt = 0; attempt < 10; attempt++) {
      const L = LA.mat(n, n);
      let bad = false;
      for (let i = 0; i < n && !bad; i++) {
        const Li = L[i], Ai = A[i];
        for (let j = 0; j <= i; j++) {
          let s = Ai[j] + (i === j ? jitter : 0);
          const Lj = L[j];
          for (let k = 0; k < j; k++) s -= Li[k] * Lj[k];
          if (i === j) {
            if (!(s > 0) || !isFinite(s)) { bad = true; break; }
            Li[j] = Math.sqrt(s);
          } else {
            Li[j] = s / Lj[j];
          }
        }
      }
      if (!bad) return L;
      jitter = jitter === 0 ? 1e-10 : jitter * 10;
    }
    throw new Error("Cholesky 分解失败");
  };

  function forward(L, b) {
    const n = L.length, y = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const Li = L[i];
      let s = b[i];
      for (let k = 0; k < i; k++) s -= Li[k] * y[k];
      y[i] = s / Li[i];
    }
    return y;
  }

  function backward(L, b) {
    const n = L.length, x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let s = b[i];
      for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k];
      x[i] = s / L[i][i];
    }
    return x;
  }

  LA.solveSym = (A, b) => {
    const L = LA.cholesky(A);
    return backward(L, forward(L, b));
  };

  /* A⁻¹ = L⁻ᵀ L⁻¹ */
  LA.invSym = (A) => {
    const n = A.length, L = LA.cholesky(A);
    const X = LA.mat(n, n);
    for (let i = 0; i < n; i++) {
      X[i][i] = 1 / L[i][i];
      for (let j = 0; j < i; j++) {
        let s = 0;
        for (let k = j; k < i; k++) s += L[i][k] * X[k][j];
        X[i][j] = -s / L[i][i];
      }
    }
    const out = LA.mat(n, n);
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        let s = 0;
        for (let k = j; k < n; k++) s += X[k][i] * X[k][j];
        out[i][j] = s;
        out[j][i] = s;
      }
    }
    return out;
  };

  /* ---------------- 可复现随机数 ---------------- */
  LA.rng = function (seed) {
    let a = seed >>> 0;
    let spare = null;
    const next = () => {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const api = {
      next,
      int: (n) => Math.floor(next() * n),
      normal() {
        if (spare !== null) { const v = spare; spare = null; return v; }
        let u, v, s;
        do {
          u = next() * 2 - 1;
          v = next() * 2 - 1;
          s = u * u + v * v;
        } while (s === 0 || s >= 1);
        const m = Math.sqrt(-2 * Math.log(s) / s);
        spare = v * m;
        return u * m;
      },
      shuffle(arr) {
        const b = arr.slice();
        for (let i = b.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          [b[i], b[j]] = [b[j], b[i]];
        }
        return b;
      },
    };
    return api;
  };

  root.LA = LA;
  if (typeof module !== "undefined" && module.exports) module.exports = LA;
})(typeof window !== "undefined" ? window : globalThis);
