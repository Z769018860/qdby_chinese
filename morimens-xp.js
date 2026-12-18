/* 忘忘看报 · XP 排名鉴定
   主体是 morimens-xp/ 下的独立静态子页（自己的 css / js / 数据集，样式与看报完全隔离，
   直接打开 https://…/morimens-xp/ 也能用）。这里只负责把它塞进标签栏：
   · 首次点开标签时才给 iframe 赋 src（看报首屏已经有一堆数据和脚本，别跟着抢带宽）
   · 支持直接深链 #xp（看报初始化会把 hash 改写成 #dtide，所以优先读 MorimensInitialHash） */
(() => {
  const V = "20261217.6";
  const PAGE = `morimens-xp/index.html?v=${V}`;
  let booted = false, tries = 0;

  function ensureStyle() {
    if (document.getElementById("morimensXpStyle")) return;
    const s = document.createElement("style");
    s.id = "morimensXpStyle";
    s.textContent = `
      .morimensXpShell{padding:10px;overflow:hidden}
      .morimensXpHint{margin:2px 4px 9px;color:#8b99ac;font-size:12px;line-height:1.75}
      .morimensXpHint a{color:#e2c797;text-decoration:none;border-bottom:1px dashed rgba(226,199,151,.4)}
      .morimensXpFrame{display:block;width:100%;height:calc(100vh - 150px);min-height:640px;border:1px solid rgba(148,163,184,.16);border-radius:14px;background:#080b15}
      @media(max-width:820px){
        .morimensXpShell{padding:6px}
        .morimensXpFrame{height:calc(100vh - 130px);min-height:560px;border-radius:10px}
      }`;
    document.head.appendChild(s);
  }

  function loadFrame(frame) {
    if (!frame || frame.dataset.loaded === "1") return;
    frame.dataset.loaded = "1";
    frame.src = frame.dataset.src || PAGE;
  }

  function boot() {
    if (booted) return;
    if (!window.MorimensTabs) { if (tries++ < 100) setTimeout(boot, 120); return; }
    const existingPanel = document.getElementById("morimensXpPanel");
    if (existingPanel && existingPanel.dataset.xpReady === "1") { booted = true; return; }
    booted = true;
    ensureStyle();
    const ui = window.MorimensTabs.ui || ((zh) => zh);
    const panel = existingPanel || document.createElement("div");
    panel.id = "morimensXpPanel";
    panel.setAttribute("role", "tabpanel");
    if (!existingPanel) panel.hidden = true;
    panel.innerHTML = `<section class="panel morimensXpShell">
        <p class="morimensXpHint">从「夯」到「拉」排出你的《忘却前夜》XP：63 位唤醒体 + 17 位剧情角色，22 个维度（界域 / 发色 / 瞳色 / 性别 / 身高 / 体重 / 三维 / 定位 / 稀有度 / 出场率 / 势力 / 克苏鲁原型 / 触手 / 断肢 / 异色皮 等）。答题给全身立绘、报告给头像，排完一键生成分享长图，也可以上传到「大家的报告」和大众口味对比。也可以<a href="${PAGE}" target="_blank" rel="noopener">在新页面打开 ↗</a></p>
        <iframe class="morimensXpFrame" id="morimensXpFrame" title="忘却前夜 XP 排名鉴定" data-src="${PAGE}"></iframe>
      </section>`;
    panel.dataset.xpReady = "1";
    const entry = window.MorimensTabs.add({ name: "xp", label: ui("XP排名鉴定", "XP Rank Test"), panel });
    if (entry && entry.tab && !entry.tab.querySelector(".morimensTabBeta")) {
      entry.tab.insertAdjacentHTML("beforeend", '<span class="morimensTabBeta">new</span>');
    }
    const frame = panel.querySelector("#morimensXpFrame");
    /* 这个脚本只在用户点开 XP 标签（或直接深链 #xp）时才加载，所以创建面板后立刻开始载入子页，
       不用再等面板显示 / 悬停事件。 */
    loadFrame(frame);
    const openIt = (scroll) => {
      loadFrame(frame);
      // 看报的页头很高，标签栏到 iframe 之间还有一大截；点进来直接滚到面板顶部，让子页占满视口
      if (scroll && panel.scrollIntoView) {
        requestAnimationFrame(() => {
          try {
            // 看报的标签栏是 sticky（top:56px + 两行按钮 ≈ 160px），滚过去时要给它留位置
            const nav = document.getElementById("morimensTabs");
            let off = 16;
            if (nav) {
              const cs = getComputedStyle(nav);
              if (cs.position === "sticky") off = (parseFloat(cs.top) || 0) + nav.offsetHeight + 12;
            }
            panel.style.scrollMarginTop = off + "px";
            panel.scrollIntoView({ behavior: "smooth", block: "start" });
          } catch (_) {}
        });
      }
    };
    // 悬停 / 触摸时先把 iframe 拉起来，真正点下去就不用再等子页加载
    const warm = () => loadFrame(frame);
    try {
      const mo = new MutationObserver(() => { if (!panel.hidden) openIt(false); });
      mo.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    } catch (_) {}
    if (entry && entry.tab) {
      entry.tab.addEventListener("pointerenter", warm);
      entry.tab.addEventListener("touchstart", warm, { passive: true });
      entry.tab.addEventListener("click", () => openIt(true));
    }
    const hash = window.MorimensInitialHash || location.hash;
    if (hash === "#xp") {
      if (panel.hidden && window.MorimensTabs.activate) window.MorimensTabs.activate("xp");
      setTimeout(() => openIt(true), 400);
    } else if (!panel.hidden) {
      openIt(false);
    }
    window.MorimensXp = {
      get frame() { return frame; },
      get loaded() { return !!(frame && frame.dataset.loaded === "1"); },
      ensure: () => window.MorimensTabs && window.MorimensTabs.activate && window.MorimensTabs.activate("xp"),
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 0));
  else setTimeout(boot, 0);
})();
