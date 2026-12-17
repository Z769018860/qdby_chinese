/* ===================================================================
   从夯到拉 · 忘却前夜版 —— 分享长图（改自「从夯到拉」开源项目）
   纯 canvas 手绘，不引任何外部库：不联网、没有跨域图片问题，
   产出的是「设计过的长图」而不是网页截图。
   =================================================================== */
(function () {
  "use strict";
  const DATA = window.DATASET;

  const W = 1080;
  const PAD = 68;
  const CW = W - PAD * 2;

  const GOLD = "#d8bd84";
  const GOLD_HI = "#f4e7c8";
  const GOLD_DP = "#8f7a4f";
  const CREAM = "#e8e3d8";
  const DIM = "#a19da8";
  const DIM2 = "#6f6d7e";
  const LINE = "rgba(216,189,132,0.26)";
  const LINE2 = "rgba(216,189,132,0.42)";
  const LINE3 = "rgba(216,189,132,0.62)";
  const RED = "#d07a68";

  const TIER_COLORS = ["#f0c46a", "#b99ae0", "#7cc4e8", "#8e98a8", "#c47d6a"];
  const TIER_NAMES = DATA.tierNames || ["夯", "顶级", "人上人", "普通", "拉完了"];
  const UNIT = DATA.unit || "位";
  const REALM_COLORS = {
    血肉: "#ff7180", 深海: "#5cb8ff", 混沌: "#e7b65c", 超维: "#b98cff",
  };
  const NPC_COLOR = "#9fb6d6";

  const SERIF = '"Noto Serif SC","Songti SC","STSong","SimSun",Georgia,serif';
  const SANS = '"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei UI","Microsoft YaHei","Noto Sans SC",sans-serif';

  const titleFont = (s) => `700 ${s}px ${SERIF}`;
  const serifFont = (s) => `600 ${s}px ${SERIF}`;
  const bodyFont = (s) => `400 ${s}px ${SANS}`;

  const ITEM_BY_ID = new Map((DATA.items || []).map((it) => [it.id, it]));

  /* ---------------- 小工具 ---------------- */
  function rr(ctx, x, y, w, h, r) {
    const k = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + k, y);
    ctx.arcTo(x + w, y, x + w, y + h, k);
    ctx.arcTo(x + w, y + h, x, y + h, k);
    ctx.arcTo(x, y + h, x, y, k);
    ctx.arcTo(x, y, x + w, y, k);
    ctx.closePath();
  }

  function diamond(ctx, cx, cy, rad) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - rad);
    ctx.lineTo(cx + rad, cy);
    ctx.lineTo(cx, cy + rad);
    ctx.lineTo(cx - rad, cy);
    ctx.closePath();
  }

  function clipText(ctx, s, max) {
    if (s === null || s === undefined) return "";
    const t = String(s);
    if (ctx.measureText(t).width <= max) return t;
    let a = t;
    while (a.length > 1 && ctx.measureText(a + "…").width > max) a = a.slice(0, -1);
    return a + "…";
  }

  /* 放不下时逐号缩小字号，让较长的角色名也能完整显示 */
  function fitFontSize(ctx, text, maxWidth, maxSize, minSize, fontFn) {
    let size = maxSize;
    ctx.font = fontFn(size);
    while (size > minSize && ctx.measureText(text).width > maxWidth) {
      size -= 1;
      ctx.font = fontFn(size);
    }
    return size;
  }

  function wrapLines(ctx, text, maxWidth) {
    if (!text) return [];
    const out = [];
    for (const para of String(text).split("\n")) {
      if (!para) { out.push(""); continue; }
      let line = "";
      for (const ch of para) {
        const test = line + ch;
        if (line && ctx.measureText(test).width > maxWidth) {
          out.push(line);
          line = ch;
        } else {
          line = test;
        }
      }
      if (line) out.push(line);
    }
    return out;
  }

  function hline(ctx, x, y, w, a0, a1) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, `rgba(216,189,132,${a0})`);
    g.addColorStop(1, `rgba(216,189,132,${a1})`);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, 1);
  }

  function goldText(ctx, text, x, y, size) {
    const g = ctx.createLinearGradient(0, y - size, 0, y + size * 0.2);
    g.addColorStop(0, "#fdf7e8");
    g.addColorStop(0.46, "#e6d3a8");
    g.addColorStop(1, "#bda068");
    ctx.fillStyle = g;
    ctx.font = titleFont(size);
    ctx.textAlign = "left";
    ctx.fillText(text, x, y);
  }

  function sectionTitle(ctx, y, text) {
    ctx.fillStyle = GOLD;
    diamond(ctx, PAD + 5, y - 7, 4.5);
    ctx.fill();
    ctx.font = serifFont(22);
    ctx.textAlign = "left";
    ctx.fillText(text, PAD + 22, y);
    const tw = ctx.measureText(text).width;
    const lx = PAD + 22 + tw + 18;
    if (W - PAD - lx > 50) hline(ctx, lx, y - 7, W - PAD - lx, 0.34, 0.02);
  }

  function fmtDate(d) {
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  }

  function modeText(r) {
    if (r.mode === "1v1") return "1v1 模式";
    const k = String(r.mode || "r4").replace(/^r/, "");
    return `${k} ${UNIT}排序`;
  }

  function elColor(item) {
    const a = (item && item.attrs) || {};
    if (a.realm && REALM_COLORS[a.realm]) return REALM_COLORS[a.realm];
    if (a.role === "剧情角色") return NPC_COLOR;
    return GOLD;
  }

  function drawTile(ctx, img, x, y, size, el) {
    ctx.save();
    rr(ctx, x, y, size, size, 2);
    ctx.clip();
    if (img) {
      ctx.drawImage(img, x, y, size, size);
    } else {
      ctx.fillStyle = "#121827";
      ctx.fillRect(x, y, size, size);
      ctx.fillStyle = el || GOLD;
      ctx.font = titleFont(Math.round(size * 0.45));
      ctx.textAlign = "center";
      ctx.fillText("✦", x + size / 2, y + size / 2 + size * 0.16);
      ctx.textAlign = "left";
    }
    ctx.restore();

    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    rr(ctx, x + 0.5, y + 0.5, size - 1, size - 1, 2);
    ctx.stroke();

    ctx.fillStyle = el || GOLD;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x + 2, y, size - 4, 2);
    ctx.globalAlpha = 1;
  }

  /* ---------------- 主绘制 ---------------- */
  /* dry=true 只走一遍累计坐标，用来算总高度 */
  function draw(ctx, r, dry, imgs) {
    const xp = r.analysis || {};
    const id = xp.identity || null;
    const tiers = r.tiers || [];
    const head = (xp.head || []).slice(0, 5);
    let y = 72;

    /* 页眉 */
    if (!dry) {
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";
      ctx.fillStyle = GOLD;
      ctx.font = serifFont(25);
      ctx.fillText("从夯到拉 · 忘却前夜", PAD, y);
      ctx.font = serifFont(18);
      ctx.fillStyle = DIM2;
      ctx.textAlign = "right";
      ctx.fillText(fmtDate(new Date()), W - PAD, y - 2);
      ctx.textAlign = "left";
    }
    y += 24;
    if (!dry) hline(ctx, PAD, y, CW, 0.34, 0.05);
    y += 64;
    if (!dry) goldText(ctx, DATA.reportTitle || "喜好报告", PAD, y, 58);
    y += 30;
    if (!dry) {
      ctx.font = bodyFont(19);
      ctx.fillStyle = DIM;
      ctx.textAlign = "left";
      ctx.fillText(
        `${r.n} ${UNIT} · ${modeText(r)} · 答了 ${r.answered} 题 · 置信度 τ ${(r.tau || 0).toFixed(2)}`,
        PAD, y);
    }
    y += 44;

    /* 称号卡 */
    if (id) {
      const top = y;
      const ip = PAD + 42;
      const ir = W - PAD - 42;
      let cy = top + 44;
      if (!dry) {
        ctx.font = bodyFont(17);
        ctx.fillStyle = GOLD_DP;
        ctx.textAlign = "left";
        ctx.fillText("你的称号", ip, cy);
      }
      cy += 60;
      if (!dry) {
        const bw = 104, bh = 44, bx = ir - bw, by = cy - 36;
        ctx.font = titleFont(60);
        const title = clipText(ctx, id.title, ir - ip - bw - 34);
        goldText(ctx, title, ip, cy, 60);
        ctx.strokeStyle = LINE2;
        ctx.lineWidth = 1;
        rr(ctx, bx + 0.5, by + 0.5, bw, bh, 2);
        ctx.stroke();
        ctx.font = serifFont(18);
        ctx.fillStyle = GOLD;
        ctx.textAlign = "center";
        ctx.fillText(id.code, bx + bw / 2, by + 29);
        ctx.textAlign = "left";
      }
      cy += 38;
      if (!dry) {
        ctx.font = bodyFont(20);
        ctx.fillStyle = DIM;
        ctx.textAlign = "left";
        ctx.fillText(clipText(ctx, id.sub, ir - ip), ip, cy);
      }
      cy += 34;
      if (!dry) {
        hline(ctx, ip, cy, ir - ip, 0.34, 0.06);
        ctx.fillStyle = GOLD;
        diamond(ctx, ip + (ir - ip) / 2, cy + 0.5, 3.5);
        ctx.fill();
      }
      cy += 38;
      for (const line of id.lines || []) {
        ctx.font = bodyFont(20);
        const wrapped = wrapLines(ctx, String(line).replace(/\*\*/g, ""), ir - ip - 24);
        if (!dry) {
          ctx.fillStyle = "rgba(143,122,79,.95)";
          diamond(ctx, ip + 5, cy - 7, 3.5);
          ctx.fill();
          ctx.font = bodyFont(20);
          ctx.fillStyle = "#cfc9bd";
          wrapped.forEach((ln, i) => ctx.fillText(ln, ip + 22, cy + i * 34));
        }
        cy += Math.max(wrapped.length, 1) * 34;
      }
      const bot = cy + 12;
      if (!dry) {
        ctx.strokeStyle = LINE3;
        ctx.lineWidth = 1;
        rr(ctx, PAD + 0.5, top + 0.5, CW - 1, bot - top - 1, 2);
        ctx.stroke();
        const L = 18, o = 7;
        ctx.strokeStyle = "rgba(216,189,132,0.62)";
        [[PAD + o, top + o, 1, 1], [PAD + CW - o, top + o, -1, 1],
         [PAD + o, bot - o, 1, -1], [PAD + CW - o, bot - o, -1, -1]].forEach(([cx0, cy0, sx, sy]) => {
          ctx.beginPath();
          ctx.moveTo(cx0 + L * sx, cy0);
          ctx.lineTo(cx0, cy0);
          ctx.lineTo(cx0, cy0 + L * sy);
          ctx.stroke();
        });
      }
      y = bot + 44;

      /* 一句话总结 */
      if (xp.summary) {
        ctx.font = bodyFont(21);
        const lines = wrapLines(ctx, String(xp.summary).replace(/\*\*/g, ""), CW);
        if (!dry) {
          ctx.fillStyle = DIM;
          ctx.textAlign = "left";
          lines.forEach((ln, i) => ctx.fillText(ln, PAD, y + i * 34));
        }
        y += lines.length * 34 + 22;
      }
    } else if (xp.insufficient && xp.summary) {
      ctx.font = bodyFont(20);
      const lines = wrapLines(ctx, String(xp.summary), CW - 56);
      const boxH = lines.length * 32 + 46;
      if (!dry) {
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 1;
        rr(ctx, PAD + 0.5, y + 0.5, CW - 1, boxH - 1, 2);
        ctx.stroke();
        ctx.font = bodyFont(20);
        ctx.fillStyle = DIM;
        ctx.textAlign = "left";
        lines.forEach((ln, i) => ctx.fillText(ln, PAD + 28, y + 40 + i * 32));
      }
      y += boxH + 30;
    }

    /* TOP 5 */
    if (head.length) {
      sectionTitle(ctx, y, "TOP 5");
      y += 30;
      const size = 172, gap = 12;
      head.forEach((c, i) => {
        const item = ITEM_BY_ID.get(c.id) || c;
        const x = PAD + i * (size + gap);
        if (!dry) {
          drawTile(ctx, imgs.get(c.id), x, y, size, elColor(item));
          ctx.font = serifFont(20);
          ctx.fillStyle = GOLD;
          ctx.textAlign = "left";
          ctx.fillText(String(i + 1), x, y + size + 29);
          fitFontSize(ctx, c.name, size - 22, 17, 11, bodyFont);
          ctx.fillStyle = CREAM;
          ctx.fillText(clipText(ctx, c.name, size - 22), x + 20, y + size + 29);
        }
      });
      y += size + 58;
    }

    /* 五档 */
    const COLS = 11, CELL = 76, GAP = 10;
    const tierSizes = tiers.map((t) => t.length);
    const tierTotal = tierSizes.reduce((a, b) => a + b, 0);
    const tierSubs = tierSizes.map((s, i) => {
      const last = i === tierSizes.length - 1;
      let cum = 0;
      for (let j = 0; j <= i; j++) cum += tierSizes[j];
      const pct = tierTotal ? Math.round(((last ? s : cum) / tierTotal) * 100) : 0;
      return last ? `后 ${pct}%` : `前 ${pct}%`;
    });
    tiers.forEach((items, k) => {
      if (!dry) {
        ctx.font = titleFont(30);
        ctx.fillStyle = TIER_COLORS[k] || GOLD;
        ctx.textAlign = "left";
        ctx.fillText(TIER_NAMES[k] || `T${k + 1}`, PAD, y + 22);
        const lw = ctx.measureText(TIER_NAMES[k] || `T${k + 1}`).width;
        ctx.font = bodyFont(16);
        ctx.fillStyle = DIM2;
        ctx.textAlign = "right";
        ctx.fillText(`${items.length} ${UNIT} · ${tierSubs[k] || ""}`, W - PAD, y + 20);
        ctx.textAlign = "left";
        const lx = PAD + lw + 20;
        if (W - PAD - 180 - lx > 50) hline(ctx, lx, y + 14, W - PAD - 180 - lx, 0.22, 0.02);
      }
      y += 44;
      for (let i = 0; i < items.length; i += COLS) {
        const row = items.slice(i, i + COLS);
        row.forEach((c, j) => {
          const item = ITEM_BY_ID.get(c.id) || c;
          const x = PAD + j * (CELL + GAP);
          if (!dry) {
            drawTile(ctx, imgs.get(c.id), x, y, CELL, elColor(item));
            ctx.font = bodyFont(13);
            ctx.fillStyle = "#c8c3b8";
            ctx.textAlign = "center";
            ctx.fillText(clipText(ctx, c.name, CELL), x + CELL / 2, y + CELL + 19);
            ctx.textAlign = "left";
          }
        });
        y += CELL + 44;
      }
      y += 16;
    });

    /* 口味画像 */
    const dims = (xp.dims || []).slice().sort((a, b) =>
      (b.importance !== undefined ? b.importance : b.span) - (a.importance !== undefined ? a.importance : a.span));
    if (dims.length) {
      y += 6;
      sectionTitle(ctx, y, "你的口味画像");
      y += 38;
      const r2pct = Math.round((xp.r2 || 0) * 100);
      ctx.font = bodyFont(19);
      const noteLines = wrapLines(ctx,
        `属性标签能解释你 ${r2pct}% 的偏好，剩下的 ${100 - r2pct}% 是「说不上来但就是喜欢」。`, CW);
      if (!dry) {
        ctx.fillStyle = DIM;
        ctx.textAlign = "left";
        noteLines.forEach((ln, i) => ctx.fillText(ln, PAD, y + i * 30));
      }
      y += noteLines.length * 30 + 8;
      if (xp.dim_rank && xp.dim_rank.length > 1) {
        ctx.font = bodyFont(17);
        const rankText = "维度重要性（跨度 × 权重）：" + xp.dim_rank.map((d, i) =>
          `${i + 1}. ${d.label} ${(d.importance !== undefined ? d.importance : d.span).toFixed(2)}`).join("  ·  ");
        const lines = wrapLines(ctx, rankText, CW);
        if (!dry) {
          ctx.fillStyle = GOLD_DP;
          ctx.textAlign = "left";
          lines.forEach((ln, i) => ctx.fillText(ln, PAD, y + i * 27));
        }
        y += lines.length * 27 + 18;
      }

      const maxb = Math.max(0.4, ...dims.flatMap((d) => d.rows.map((q) => Math.abs(q.eff))));
      const ip = PAD + 28;
      const ir = W - PAD - 20;
      const barX = PAD + 190;
      const barW = 600;
      const barCX = barX + barW / 2;

      dims.forEach((d) => {
        if (!dry) {
          ctx.font = serifFont(22);
          ctx.fillStyle = CREAM;
          ctx.textAlign = "left";
          ctx.fillText(d.label, ip, y + 21);
          ctx.font = bodyFont(16);
          ctx.fillStyle = DIM2;
          ctx.textAlign = "right";
          ctx.fillText(`跨度 ${d.span.toFixed(2)}`, ir, y + 20);
          ctx.textAlign = "left";
        }
        y += 34;
        ctx.font = bodyFont(16);
        const textLines = wrapLines(ctx, String(d.text || "").replace(/\*\*/g, ""), ir - ip);
        if (!dry) {
          ctx.fillStyle = DIM;
          ctx.textAlign = "left";
          textLines.forEach((ln, i) => ctx.fillText(ln, ip, y + 14 + i * 24));
        }
        y += textLines.length * 24 + 8;

        d.rows.forEach((q) => {
          if (!dry) {
            const w = Math.max(2, (Math.abs(q.eff) / maxb) * (barW / 2 - 6));
            ctx.font = bodyFont(17);
            ctx.fillStyle = q.sig ? CREAM : DIM;
            ctx.textAlign = "left";
            ctx.fillText(clipText(ctx, q.v, 130), ip, y + 15);

            ctx.fillStyle = "rgba(255,255,255,0.05)";
            ctx.fillRect(barX, y + 5, barW, 10);
            ctx.fillStyle = "rgba(216,189,132,0.25)";
            ctx.fillRect(barCX, y + 2, 1, 16);

            if (q.eff >= 0) {
              const g = ctx.createLinearGradient(barCX, 0, barCX + w, 0);
              g.addColorStop(0, "#6d5c30");
              g.addColorStop(1, GOLD);
              ctx.fillStyle = g;
              ctx.fillRect(barCX, y + 5, w, 10);
            } else {
              const g = ctx.createLinearGradient(barCX - w, 0, barCX, 0);
              g.addColorStop(0, "#6a4034");
              g.addColorStop(1, RED);
              ctx.fillStyle = g;
              ctx.fillRect(barCX - w, y + 5, w, 10);
            }

            ctx.font = bodyFont(16);
            ctx.textAlign = "right";
            ctx.fillStyle = q.sig ? GOLD_HI : DIM2;
            ctx.fillText((q.eff >= 0 ? "+" : "") + q.eff.toFixed(2), ir, y + 15);
            ctx.textAlign = "left";
          }
          y += 30;
        });
        y += 16;
      });
    }

    /* 前排声优 */
    const vaAll = new Map();
    for (const it of DATA.items || []) {
      const v = it.attrs && it.attrs.voice;
      if (v) vaAll.set(v, (vaAll.get(v) || 0) + 1);
    }
    const vaTop = new Map();
    for (const c of (tiers[0] || []).concat(tiers[1] || [])) {
      const it = ITEM_BY_ID.get(c.id);
      const v = it && it.attrs && it.attrs.voice;
      if (v) vaTop.set(v, (vaTop.get(v) || 0) + 1);
    }
    const vaHits = Array.from(vaTop.entries())
      .filter(([v, n]) => n >= 2 && (vaAll.get(v) || 0) >= 2)
      .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "zh"));
    if (vaHits.length) {
      y += 6;
      sectionTitle(ctx, y, "前排声优");
      y += 36;
      ctx.font = bodyFont(19);
      const vaText = "你的前排里反复出现的声优：" +
        vaHits.map(([v, n]) => `${v} ×${n}`).join("  ·  ");
      const vaLines = wrapLines(ctx, vaText, CW);
      if (!dry) {
        ctx.fillStyle = GOLD_HI;
        ctx.textAlign = "left";
        vaLines.forEach((ln, i) => ctx.fillText(ln, PAD, y + i * 28));
      }
      y += vaLines.length * 28 + 12;
    }

    /* 例外 */
    const loved = (xp.loved || []).slice(0, 4);
    const hated = (xp.hated || []).slice(0, 4);
    if (loved.length || hated.length) {
      y += 6;
      sectionTitle(ctx, y, "说不清的部分");
      y += 42;
      const group = (list, label) => {
        if (!list.length) return;
        if (!dry) {
          ctx.font = bodyFont(17);
          ctx.fillStyle = DIM2;
          ctx.textAlign = "left";
          ctx.fillText(label, PAD, y);
        }
        y += 24;
        const size = 118, gap = 18;
        list.forEach((c, i) => {
          const item = ITEM_BY_ID.get(c.id) || c;
          const x = PAD + i * (size + gap);
          if (!dry) {
            drawTile(ctx, imgs.get(c.id), x, y, size, elColor(item));
            fitFontSize(ctx, c.name, size, 17, 11, bodyFont);
            ctx.fillStyle = CREAM;
            ctx.textAlign = "left";
            ctx.fillText(clipText(ctx, c.name, size), x, y + size + 24);
            ctx.font = bodyFont(14);
            ctx.fillStyle = DIM2;
            ctx.fillText(`第 ${c.rank} 名`, x, y + size + 44);
          }
        });
        y += size + 78;
      };
      group(loved, "你喜欢得比画像预期更多");
      group(hated, "比画像预期更不喜欢");
    }

    /* 页脚 */
    y += 10;
    if (!dry) hline(ctx, PAD, y, CW, 0.34, 0.04);
    y += 36;
    ctx.font = bodyFont(18);
    const meta = `${r.n} ${UNIT} · ${modeText(r)} · 答了 ${r.answered} 题 · ${(r.elapsedMin || 0).toFixed(1)} 分钟 · τ ${(r.tau || 0).toFixed(2)}`;
    if (!dry) {
      ctx.fillStyle = DIM;
      ctx.textAlign = "left";
      ctx.fillText(meta, PAD, y);
    }
    y += 30;
    if (DATA.credit) {
      ctx.font = bodyFont(16);
      const lines = wrapLines(ctx, DATA.credit, CW);
      if (!dry) {
        ctx.fillStyle = DIM2;
        ctx.textAlign = "left";
        lines.forEach((ln, i) => ctx.fillText(ln, PAD, y + i * 25));
      }
      y += lines.length * 25 + 8;
    }
    if (!dry) {
      ctx.font = bodyFont(15);
      ctx.fillStyle = "rgba(143,122,79,0.85)";
      ctx.textAlign = "right";
      ctx.fillText("忘却前夜 XP 鉴定 · 忘忘看报 · 本地生成 · 未上传", W - PAD, y + 8);
      ctx.textAlign = "left";
    }
    y += 22;
    return y + 34;
  }

  /* ---------------- 背景装饰 ---------------- */
  function starfield(ctx, w, h) {
    let s = 20261215;
    const rnd = () => {
      s |= 0;
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = 0; i < 210; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 0.4 + rnd() * 1.2;
      ctx.fillStyle = `rgba(220,225,255,${0.06 + rnd() * 0.22})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---------------- 图片加载 ---------------- */
  const imgCache = new Map();
  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
    imgCache.set(src, p);
    return p;
  }

  /* ---------------- 对外 ---------------- */
  window.buildShareCard = async function (r, onProgress) {
    const xp = r.analysis || {};
    const ids = new Set();
    for (const tier of r.tiers || []) {
      for (const c of tier) ids.add(c.id);
    }
    for (const c of xp.head || []) ids.add(c.id);
    for (const c of xp.loved || []) ids.add(c.id);
    for (const c of xp.hated || []) ids.add(c.id);

    const imgs = new Map();
    const total = ids.size;
    let done = 0;
    await Promise.all(Array.from(ids).map(async (id) => {
      const item = ITEM_BY_ID.get(id);
      const img = await loadImage(item && item.img);
      imgs.set(id, img);
      done += 1;
      if (onProgress) onProgress(done, total);
    }));

    const probe = document.createElement("canvas").getContext("2d");
    const height = Math.ceil(draw(probe, r, true, imgs));

    /* 角色很多，长图很高，用 1.5 倍渲染，既清晰又不至于动辄十几 MB */
    const scale = 1.5;
    const canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.textBaseline = "alphabetic";

    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#0a0e1b");
    bg.addColorStop(0.5, "#080b15");
    bg.addColorStop(1, "#05070d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, height);

    const glow = ctx.createRadialGradient(W * 0.5, 0, 0, W * 0.5, 0, W);
    glow.addColorStop(0, "rgba(43,46,110,0.55)");
    glow.addColorStop(0.55, "rgba(28,28,66,0.18)");
    glow.addColorStop(1, "rgba(28,28,66,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, height);
    starfield(ctx, W, height);

    draw(ctx, r, false, imgs);
    return canvas;
  };
})();
