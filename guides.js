// guides.js — 攻略站：攻略卡片列表、关键词搜索与类型筛选
import { mountToolbox } from "./toolbox.js";

const URL_GUIDES = "./data/guides.json";

const el = {
  stats: document.getElementById("gStats"),
  chips: document.getElementById("gChips"),
  grid: document.getElementById("gGrid"),
  result: document.getElementById("gResult"),
  empty: document.getElementById("gEmpty"),
  q: document.getElementById("gq"),
  sort: document.getElementById("gsort"),
  year: document.getElementById("gYear")
};

const state = { guides: [], updated: "", tag: "全部", q: "", sort: "default" };

const esc = s => String(s == null ? "" : s)
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#39;");

function unique(list){ return [...new Set(list)]; }

function allTags(){
  return unique(state.guides.flatMap(g => g.tags || []));
}

function countTag(tag){
  if(tag === "全部") return state.guides.length;
  return state.guides.filter(g => (g.tags || []).includes(tag)).length;
}

function haystack(g){
  return [g.game, g.orig, g.title, g.desc, (g.hi || []).join(" "), (g.tags || []).join(" ")].join(" ").toLowerCase();
}

function filtered(){
  const q = state.q.trim().toLowerCase();
  let list = state.guides.filter(g => {
    if(state.tag !== "全部" && !(g.tags || []).includes(state.tag)) return false;
    if(q && !haystack(g).includes(q)) return false;
    return true;
  });
  if(state.sort === "name"){
    list = [...list].sort((a, b) => (a.game || "").localeCompare(b.game || "", "zh-Hans-CN"));
  }
  return list;
}

function renderStats(){
  const games = unique(state.guides.map(g => g.game)).length;
  const inter = state.guides.filter(g => (g.tags || []).includes("可交互")).length;
  el.stats.innerHTML = `
    <span class="gStat"><b>${state.guides.length}</b> 篇攻略</span>
    <span class="gStat"><b>${games}</b> 款游戏</span>
    <span class="gStat"><b>${inter}</b> 篇可交互</span>
    <span class="gStat">更新 <b>${esc(state.updated)}</b></span>`;
}

function renderChips(){
  const tags = ["全部", ...allTags()];
  el.chips.innerHTML = tags.map(t => {
    const active = t === state.tag ? " isActive" : "";
    return `<button type="button" class="gChip${active}" data-tag="${esc(t)}" aria-pressed="${t === state.tag}">${esc(t)}<span class="gChipNum">${countTag(t)}</span></button>`;
  }).join("");
}

function cardHtml(g){
  const orig = g.orig && g.orig !== g.game ? `<em>${esc(g.orig)}</em>` : "";
  const hi = (g.hi || []).map(x => `<span>${esc(x)}</span>`).join("");
  const tags = (g.tags || []).map(x => `<span class="gTag">${esc(x)}</span>`).join("");
  const style = `--from:${esc(g.from || "#1f2937")};--to:${esc(g.to || "#4b5563")};--ink:${esc(g.ink || "#ffffff")}`;
  return `<a class="gCard" href="./${esc(g.file)}">
    <div class="gCover" style="${style}">
      <span class="gSpoil">含剧透</span>
      <span class="gCoverGame">${esc(g.game)}</span>
      <span class="gEmoji" aria-hidden="true">${esc(g.emoji || "📖")}</span>
    </div>
    <div class="gBody">
      <div class="gGame"><strong>${esc(g.game)}</strong>${orig}</div>
      <h3 class="gTitle">${esc(g.title)}</h3>
      <p class="gDesc">${esc(g.desc)}</p>
      <div class="gHi">${hi}</div>
      <div class="gTags">${tags}</div>
      <span class="gGo">打开攻略 <span aria-hidden="true">→</span></span>
    </div>
  </a>`;
}

function render(){
  const list = filtered();
  el.grid.innerHTML = list.map(cardHtml).join("");
  el.empty.hidden = list.length > 0;
  el.result.textContent = `共 ${state.guides.length} 篇攻略，当前显示 ${list.length} 篇${state.tag !== "全部" ? ` · 类型：${state.tag}` : ""}${state.q.trim() ? ` · 关键词：${state.q.trim()}` : ""}`;
  renderChips();
  const params = new URLSearchParams(location.search);
  if(state.tag !== "全部") params.set("tag", state.tag); else params.delete("tag");
  const qs = params.toString();
  history.replaceState(null, "", location.pathname + (qs ? `?${qs}` : "") + location.hash);
}

function bind(){
  el.q.addEventListener("input", () => { state.q = el.q.value; render(); });
  el.sort.addEventListener("change", () => { state.sort = el.sort.value; render(); });
  el.chips.addEventListener("click", e => {
    const btn = e.target.closest(".gChip");
    if(!btn) return;
    state.tag = btn.dataset.tag || "全部";
    render();
  });
}

async function boot(){
  if(el.year) el.year.textContent = new Date().getFullYear();
  const tagFromUrl = new URLSearchParams(location.search).get("tag");
  if(tagFromUrl) state.tag = tagFromUrl;
  try{
    const res = await fetch(URL_GUIDES, { cache: "no-cache" });
    if(!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    state.guides = Array.isArray(data.guides) ? data.guides : [];
    state.updated = data.updated || "";
    if(state.tag !== "全部" && !allTags().includes(state.tag)) state.tag = "全部";
    renderStats();
    bind();
    render();
  }catch(err){
    console.error(err);
    el.result.textContent = "攻略列表加载失败，请刷新页面重试。";
    el.grid.innerHTML = "";
  }
}

mountToolbox();
boot();
