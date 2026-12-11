(()=>{
'use strict';
// "玩家近期排名": every player of the latest (up to) 10 D-Zone seasons with rank + score per season, averages, and the lineups of each season on expand.
// Data: data/morimens/eremora/recent/index.json (scripts/build_recent_players.py); lineups come from each season's lowspec file when a row is opened.
if(window.__morimensDtideRecent)return;
window.__morimensDtideRecent=true;
const zh=()=>localStorage.getItem('morimens.language')!=='en';
const ui=(cn,en)=>zh()?cn:en;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const INDEX_URL='data/morimens/eremora/recent/index.json';
const state={active:false,data:null,loading:null,error:false,sort:'avgRank',dir:1,min:2,q:'',limit:100,open:new Set()};
const seasonFiles=new Map(); // season key -> Promise<{d, byPlayer:Map<uid,{p,teams}>}>
const RATES_URL='data/morimens/eremora/rates/aw.json';
let ratesP=null,ratesCache=null;
function loadRates(){
  if(!ratesP)ratesP=fetch(RATES_URL).then(r=>r.ok?r.json():null).catch(()=>null);
  return ratesP;
}
// the same seasons the recent board covers: the character's average rate over them
function avgRates(data,seasonIds){
  if(!data)return new Map();
  const key=seasonIds.join(',');
  if(ratesCache&&ratesCache.key===key)return ratesCache.map;
  const pos=new Map();(data.seasons||[]).forEach((s,i)=>pos.set(s.id,i));
  const map=new Map();
  for(const row of data.rows||[]){
    const it=(data.chars||[])[row.i];if(!it)continue;
    let n=0,d=0;
    for(const sid of seasonIds){const i=pos.get(sid);if(i==null||i<(row.b||0))continue;n+=row.n[i]||0;d+=data.seasons[i].players||0}
    if(d)map.set(String(it[0]),n/d*100);
  }
  ratesCache={key,map};
  return map;
}
// 角色「实装」的那一期：aw.json 的 row.b 是该角色第一个有出场记录的期次下标（神王·图鲁 b=6 → 第74期）。
// 个人出场率的分母只能是实装之后的期次——把实装前的空期也算进去，新角色的比例会被无谓地压低。
let debutCache=null;
function debutOf(data){
  if(!data)return null;
  if(debutCache&&debutCache.d===data)return debutCache.map;
  const ss=data.seasons||[],map=new Map();
  for(const row of data.rows||[]){
    const it=(data.chars||[])[row.i];if(!it)continue;
    const s=ss[row.b||0];if(!s)continue;
    map.set(String(it[0]),s.id);
  }
  debutCache={d:data,map};
  return map;
}
const heatOf=t=>`hsla(${Math.round(215-215*t)},78%,46%,${(.4*t).toFixed(2)})`;
let rowsCache=null;
const detailHtml=new Map(); // uid -> 展开后的成品 HTML

function style(){
  window.MorimensLowspecStyle?.();
  if($('dtideRecentStyle'))return;
  const s=document.createElement('style');s.id='dtideRecentStyle';s.textContent=`
  .dtideRecent td.rc,.dtideRecent th.rc{white-space:nowrap}.dtideRecent td.rc small{display:block;margin-top:1px;font-size:10px;color:#9fb0c4;font-weight:400}
  .dtideRecent td.rc.none{color:#5f6e82}.dtideRecent td.rc b{color:#ecdcb9;font-weight:700}.dtideRecent .rcInp{min-height:34px;border:1px solid rgba(148,163,184,.22);border-radius:8px;background:#0d1621;color:#e9eef5;padding:0 10px;min-width:180px}
  .dtideRecent .rcSeason{margin:0 0 12px}.dtideRecent .rcSeasonHd{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;margin:0 0 6px;color:#ead9b9;font-size:13px}.dtideRecent .rcSeasonHd span{color:#9fb0c4;font-size:11px}
  .dtideRecent th.rcSeasonTh small{display:block;font-size:9px;font-weight:400;color:#8fa0b5}
  .dtideRecent .rcCharW{margin:0 0 12px;padding:10px;border:1px solid rgba(148,163,184,.14);border-radius:11px;background:rgba(9,16,27,.55)}
  .dtideRecent .rcCharHd{display:flex;flex-wrap:wrap;gap:3px 10px;align-items:baseline;margin:0 0 8px;color:#ead9b9;font-size:13px}
  .dtideRecent .rcCharHd span{color:#9fb0c4;font-size:11px}
  .dtideRecent .rcChars{display:grid;grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:7px}
  .dtideRecent .rcChar{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 8px;border:1px solid rgba(148,163,184,.12);border-radius:9px;background:var(--rc-h,rgba(255,255,255,.02))}
  .dtideRecent .rcCmp{font-style:normal;font-size:9px;font-weight:700;margin-left:4px;padding:0 3px;border-radius:4px;font-variant-numeric:tabular-nums;white-space:nowrap}
  .dtideRecent .rcCmp.up{color:#ff9d8c;background:rgba(255,96,72,.16)}
  .dtideRecent .rcCmp.dn{color:#7fd6a2;background:rgba(72,196,132,.14)}
  .dtideRecent .rcCmp.eq{color:#93a3b6;background:rgba(148,163,184,.14)}
  .dtideRecent .rcFrom{font-style:normal;font-size:9px;line-height:14px;margin-right:3px;padding:0 4px;border-radius:4px;background:rgba(227,179,65,.18);color:#e9c884;border:1px solid rgba(227,179,65,.32)}
  .dtideRecent .rcChar img{width:34px;height:34px;border-radius:7px;object-fit:cover;background:#0b1220}
  .dtideRecent .rcChar b{display:block;font-size:12px;color:#edf2f7;font-weight:600;line-height:1.35}
  .dtideRecent .rcChar b em{font-style:normal;font-size:9px;font-weight:400;color:#1b1406;background:#d7a85b;border-radius:4px;padding:0 3px;margin-left:3px}
  .dtideRecent .rcChar small{display:block;font-size:10px;color:#8ea0b6;line-height:1.5;font-variant-numeric:tabular-nums}
  .dtideRecent .rcSs{display:flex;flex-wrap:wrap;gap:3px;margin-top:3px}
  .dtideRecent .rcSs i{font-style:normal;font-size:9px;line-height:14px;padding:0 4px;border-radius:4px;background:rgba(148,163,184,.15);color:#a9b8ca;font-variant-numeric:tabular-nums}
  .dtideRecent .rcEnl{display:block;min-width:44px;font-variant-numeric:tabular-nums;font-weight:800;font-size:14px;padding:3px 7px;border-radius:7px;line-height:1.2;text-align:center;white-space:nowrap}
  .dtideRecent .rcEnl u{display:block;text-decoration:none;font-size:9px;font-weight:400;opacity:.78;letter-spacing:.04em}
  .dtideRecent .rcEnlAlt{margin-top:3px;display:flex;gap:3px;justify-content:flex-end;flex-wrap:wrap}
  .dtideRecent .rcEnlAlt i{font-style:normal;font-size:9px;font-weight:700;line-height:14px;padding:0 4px;border-radius:4px;font-variant-numeric:tabular-nums}
  @media(max-width:760px){
    /* the detail row lives inside a wide, horizontally scrollable table: pin its content
       to the viewport so the enlightenment chip on the right is never clipped */
    .dtideRecent .rcCharW,.dtideRecent .rcSeason{width:calc(100vw - 44px);max-width:calc(100vw - 44px)}
    .dtideRecent .rcChars{grid-template-columns:1fr}
    .dtideRecent .rcChar{padding:6px;gap:6px}
    .dtideRecent .rcEnl{min-width:38px;font-size:13px}
  }`;
  document.head.appendChild(s);
}
function load(){
  if(state.data)return Promise.resolve(state.data);
  if(state.loading)return state.loading;
  state.loading=fetch(INDEX_URL).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{state.loading=null;state.data=d;state.error=!d;rowsCache=null;return d});
  return state.loading;
}
// ---- data access -------------------------------------------------------
// Player shards are pre-bucketed by uid (scripts/build_recent_player_shards.py):
// opening a player costs one ~25 KB request instead of six 1 MB lowspec files.
// The URL carries ?v=<gen>, so a Cache Storage copy can never be stale.
const SHARD_CACHE='morimens-dtide-shards-v1';
const inflight=new Map();
function cachedJson(url){
  if(inflight.has(url))return inflight.get(url);
  const p=(async()=>{
    try{
      if(typeof caches!=='undefined'){
        const c=await caches.open(SHARD_CACHE);
        const hit=await c.match(url);
        if(hit)return await hit.json();
      }
    }catch{}
    const res=await fetch(url);
    if(!res.ok)throw new Error('http '+res.status);
    try{
      if(typeof caches!=='undefined'){
        const c=await caches.open(SHARD_CACHE);
        c.put(url,res.clone()).catch(()=>{});
      }
    }catch{}
    return await res.json();
  })();
  inflight.set(url,p);
  const done=()=>inflight.delete(url);
  p.then(done,done);
  return p;
}
const shardFiles=new Map();
let shardOff=false;
function shardUrl(uid){
  const sh=state.data&&state.data.shard;
  if(!sh||!sh.buckets||shardOff)return null;
  const n=Number(uid);
  if(!Number.isFinite(n))return null;
  const b=((n%sh.buckets)+sh.buckets)%sh.buckets;
  return `data/morimens/eremora/recent/pl/b${String(b).padStart(3,'0')}.json?v=${encodeURIComponent(sh.gen||sh.v||1)}`;
}
function loadShard(uid){
  const url=shardUrl(uid);
  if(!url)return Promise.resolve(null);
  if(shardFiles.has(url))return shardFiles.get(url);
  const p=cachedJson(url).catch(e=>{shardFiles.delete(url);shardOff=true;throw e});
  shardFiles.set(url,p);
  return p;
}
function loadSeason(s){
  if(seasonFiles.has(s.key))return seasonFiles.get(s.key);
  const p=fetch(s.path).then(r=>r.ok?r.json():null).then(d=>{
    if(!d)throw new Error('missing');
    const idx=new Map();d.players.forEach((p,i)=>idx.set(p[0],i));
    const teams=new Map();for(const t of d.teams){let a=teams.get(t[0]);if(!a)teams.set(t[0],a=[]);a.push(t)}
    return {d,idx,teams};
  }).catch(e=>{seasonFiles.delete(s.key);throw e});
  seasonFiles.set(s.key,p);return p;
}
function rowsOf(){
  if(rowsCache)return rowsCache;
  const d=state.data;if(!d)return [];
  rowsCache=d.players.map(([uid,name,rs])=>{
    const got=rs.filter(Boolean),n=got.length;
    return {uid,name,rs,n,avgRank:got.reduce((a,x)=>a+x[0],0)/n,avgScore:got.reduce((a,x)=>a+x[1],0)/n,best:Math.min(...got.map(x=>x[0]))};
  });
  return rowsCache;
}
const num=(x,d=1)=>Number.isInteger(x)?String(x):x.toFixed(d);
function render(){
  const host=$('dtideRecent');if(!host||!state.active)return;
  apply();
  const d=state.data;
  if(!d){host.innerHTML=`<div class="dtideEmpty">${state.error?ui('近期排名数据读取失败，请稍后刷新重试。','Failed to load the recent-ranking data, please refresh and retry.'):ui('正在读取…','Loading…')}</div>`;return}
  const S=d.seasons,all=rowsOf();
  if(state.min>S.length)state.min=S.length;
  const q=state.q.trim().toLowerCase();
  let rows=all.filter(r=>r.n>=state.min&&(!q||r.name.toLowerCase().includes(q)||r.uid.includes(q)));
  const k=state.sort,D=state.dir;
  const val=r=>k==='avgRank'?r.avgRank:k==='avgScore'?r.avgScore:k==='n'?r.n:k==='best'?r.best:k.startsWith('s')?(r.rs[Number(k.slice(1))]?r.rs[Number(k.slice(1))][k.endsWith('r')?0:1]:null):r.avgRank;
  // season columns: s<i>r = rank, s<i>s = score (clicking the season header sorts by rank)
  rows.sort((a,b)=>{const x=val(a),y=val(b);if(x==null&&y==null)return a.avgRank-b.avgRank;if(x==null)return 1;if(y==null)return -1;return (D*(x-y))||(a.avgRank-b.avgRank)||(b.avgScore-a.avgScore)});
  const total=rows.length,shown=rows.slice(0,state.limit);
  const arrow=key=>key===k?(D>0?' ↑':' ↓'):' ↕';
  const minOpts=Array.from({length:S.length},(_,i)=>i+1).map(n=>`<option value="${n}"${n===state.min?' selected':''}>${n}${ui(' 期及以上',' or more')}</option>`).join('');
  const seasonHead=S.map((s,i)=>`<th class="rc rcSeasonTh"><button type="button" class="dtideSortHead" data-rc-sort="s${i}r" title="${esc(ui('按该期排名排序','Sort by this season rank'))}">${esc(ui('第'+s.id+'期','S'+s.id))}${arrow('s'+i+'r')}</button><small>${s.complete?esc(s.period||''):ui('进行中','ongoing')}</small></th>`).join('');
  const head=`<tr><th>#</th><th>${ui('玩家（当前ID / UID）','Player (current ID / UID)')}</th>${seasonHead}<th class="rc"><button type="button" class="dtideSortHead" data-rc-sort="n">${ui('参与期数','Seasons')}${arrow('n')}</button></th><th class="rc"><button type="button" class="dtideSortHead" data-rc-sort="avgScore">${ui('平均分数','Avg score')}${arrow('avgScore')}</button></th><th class="rc"><button type="button" class="dtideSortHead" data-rc-sort="avgRank">${ui('平均排名','Avg rank')}${arrow('avgRank')}</button></th></tr>`;
  const cell=(x,i)=>x?`<td class="rc${k==='s'+i+'r'?' hl':''}"><b>#${x[0]}</b><small>${x[1]}${ui('分','pts')}</small></td>`:`<td class="rc none">—</td>`;
  const body=shown.map((r,i)=>{
    const open=state.open.has(r.uid);
    const tr=`<tr class="lsRow${open?' open':''}" data-rc-key="${esc(r.uid)}" title="${esc(ui('点击展开各期队伍详情','Click for the lineups of every season'))}"><td>${i+1}</td><td class="lsName">${esc(r.name)}<small>UID ${esc(r.uid)}</small></td>${r.rs.map(cell).join('')}<td class="rc${k==='n'?' hl':''}">${r.n}/${S.length}</td><td class="rc${k==='avgScore'?' hl':''}">${num(r.avgScore)}</td><td class="rc${k==='avgRank'?' hl':''}"><b>${num(r.avgRank)}</b></td></tr>`;
    const detail=open?`<tr class="lsDetail"><td colspan="${S.length+5}"><div data-rc-detail="${esc(r.uid)}">${ui('正在读取队伍详情…','Loading lineups…')}</div></td></tr>`:'';
    return tr+detail;
  }).join('');
  const note=zh()
    ?`汇总最近 ${S.length} 期的融灾 Top2000（仅统计第70期起，目前共 ${S.length} 期，满十期后只取最近十期）：显示每期排名与分数，平均分数 / 平均排名只统计该玩家上榜的期次（未上榜的期次不计入，所以建议配合“参与期数”筛选）。点击玩家行展开：顶部是该玩家的角色出场率（出场期次、占比与最常用启灵，颜色越暖启灵越高，后续实装的角色只按实装后的期数算，如神王·图鲁按第74期起、薇薇安按第71期起），下面是每一期出的队伍；点击表头可升序 / 降序。`
    :`The latest ${S.length} seasons (up to ten, counted from Season 70 on) of the D-Zone Top 2000: rank and score per season. Average score / rank only count the seasons the player made the Top 2000 (use the seasons filter). Click a row to open the player’s Awakener appearance rate (seasons, share, most used enlightenment — warmer colour = higher; late-shipped awakeners are rated from their release season, e.g. Tulu: Godking from S74 and Vivian from S71) followed by the lineups of every season; click a header to sort.`;
  host.innerHTML=`<div class="dtideLowspec dtideRecent">
    <div class="lsNote">${note}</div>
    <div class="lsBar"><label>${ui('参与期数','Seasons played')}<select data-rc-min>${minOpts}</select></label><label>${ui('搜索玩家 ID / UID','Search ID / UID')}<input type="search" class="rcInp" data-rc-q value="${esc(state.q)}" placeholder="${esc(ui('输入ID或UID','ID or UID'))}"></label><button type="button" class="dtideTableDownload" data-rc-download style="margin:0 0 0 auto">${ui('下载图片','Download Image')}</button></div>
    <div class="dtideScroll"><table><thead>${head}</thead><tbody>${body||`<tr><td colspan="${S.length+5}">${ui('没有符合条件的玩家','No players match')}</td></tr>`}</tbody></table></div>
    ${total>shown.length?`<button type="button" class="lsMore" data-rc-more>${ui('显示更多','Show more')}（${shown.length}/${total}）</button>`:`<div class="lsNote">${ui('共','Total')} ${total} ${ui('名玩家','players')}</div>`}</div>`;
  const focus=host.querySelector('[data-rc-q]');
  if(state.keepFocus){state.keepFocus=false;if(focus){focus.focus();const l=focus.value.length;focus.setSelectionRange(l,l)}}
  for(const uid of state.open)fillDetail(uid);
}
// Enlightenment colour ramp: 0 = cold blue, 15 = gold (matches the site accent)
const enlStyle=e=>{const t=Math.max(0,Math.min(15,Number(e)||0))/15,h=Math.round(210-165*t);return `background:hsl(${h},58%,23%);color:hsl(${h},86%,76%);border:1px solid hsl(${h},58%,40%)`};
// characters the player used, aggregated over every season: seasons used, appearance rate,
// enlightenment (colour only) and how it compares with the character's recent average
// counted = the season ids this player was actually counted in (already used as the denominator).
// A character that shipped later (薇薇安 S71, 神王·图鲁 S74) is rated only against the seasons
// since it shipped; seasons before it existed would otherwise drag its rate down for free.
function charBlock(list,counted,avg,debut){
  list.sort((a,b)=>b.ss.size-a.ss.size||b.enl.size-a.enl.size||String(a.zh||a.en).localeCompare(String(b.zh||b.en)));
  const total=counted.length;
  const items=list.map(o=>{
    const used=[...o.ss];
    const from=debut?debut.get(String(o.id)):null;
    const denom=from==null?total:(counted.filter(id=>id>=from).length||total);
    const n=from==null?used.length:used.filter(id=>id>=from).length;
    const rate=denom?n/denom*100:0;
    const enls=[...o.enl.entries()].sort((x,y)=>y[1]-x[1]||y[0]-x[0]);
    const main=enls[0][0],alt=enls.slice(1).map(e=>e[0]);
    const ss=used.sort((a,b)=>a-b).map(id=>`<i>${id}</i>`).join('');
    const reshaped=from!=null&&denom<total;
    const fromChip=reshaped?`<i class="rcFrom" title="${esc(ui(`该角色第 ${from} 期起实装，出场率只按实装后的 ${denom} 期计算`,'Shipped in S'+from+'; rated over the '+denom+' seasons since'))}">${ui('第'+from+'期起','S'+from)}</i>`:'';
    const altHtml=alt.length?`<div class="rcEnlAlt">${alt.slice(0,3).map(v=>`<i style="${enlStyle(v)}" title="${esc(ui('也用过启灵 '+v,'also used E'+v))}">${v}</i>`).join('')}</div>`:'';
    const g=avg.get(String(o.id));
    let cmp='',cmpTip='';
    if(g!=null){
      const dv=rate-g;
      const cls=Math.abs(dv)<0.5?'eq':(dv>0?'up':'dn');
      cmp=`<em class="rcCmp ${cls}" title="${esc(ui(`本人 ${rate.toFixed(1)}% · 近期平均 ${g.toFixed(1)}%`,'player '+rate.toFixed(1)+'% · recent average '+g.toFixed(1)+'%'))}">${Math.abs(dv)<0.5?'≈':(dv>0?'↑':'↓')}${Math.abs(dv).toFixed(1)}</em>`;
      cmpTip=ui(`，近期平均 ${g.toFixed(1)}%`,' (recent average '+g.toFixed(1)+'%)');
    }
    const tip=esc(ui(`出场 ${n}/${denom} 期，最常用启灵 ${main}`,'Used in '+n+'/'+denom+' seasons, most used enlightenment '+main)+cmpTip+(reshaped?ui(`（第 ${from} 期起实装，实装前的期次不计入分母）`,` (shipped in S${from}; earlier seasons are not counted) `):''));
    return `<div class="rcChar" style="--rc-h:${heatOf(Math.min(1,rate/100))}" title="${tip}"><img src="${esc(o.img)}" alt="" loading="lazy"><div><b>${esc(o.zh||o.en)}${o.assist?` <em>${ui('助','A')}</em>`:''}</b><small>${n}/${denom} ${ui('期','seasons')} · ${rate.toFixed(1)}%${cmp}</small><div class="rcSs">${fromChip}${ss}</div></div><div><span class="rcEnl" style="${enlStyle(main)}"><u>${ui('启灵','Enl')}</u>${main}</span>${altHtml}</div></div>`;
  }).join('');
  return `<div class="rcCharW" data-rc-chars><div class="rcCharHd">${ui('角色出场率','Awakener appearance rate')}<span>${ui('最近','latest')} ${total} ${ui('期 · ','seasons · ')}${list.length} ${ui('名角色 · 颜色=本人出场率，↑↓=与该角色近期平均的差值；后续实装的角色只按实装后的期数计算','Awakeners · colour = own rate, ↑↓ = gap to the character’s recent average; late-shipped characters count only from their release season')}</span></div><div class="rcChars">${items}</div></div>`;
}
async function fillDetail(uid){
  const box=document.querySelector(`#dtideRecent [data-rc-detail="${CSS.escape(uid)}"]`);if(!box)return;
  // 展开过一次就把成品 HTML 记住：切榜单 / 排序 / 搜索后重画整表时直接贴回来，
  // 不再重跑「逐期取队伍 + 拼卡片」（一个玩家展开后是一万多节点，重建一次几百毫秒）
  const cached=detailHtml.get(uid);
  if(cached){box.innerHTML=cached;return}
  const r=rowsOf().find(x=>x.uid===uid);if(!r)return;
  const S=state.data.seasons,parts=[],chars=new Map();const counted=[];
  // 实装期次在 aw.json 里：和取分片同时开跑，指针悬停时多半已经预热过，基本不额外等
  const ratesP=loadRates();
  let shard=null;
  try{shard=await loadShard(uid)}catch{}
  const sh=shard&&shard.players?shard.players[uid]:null;
  for(let i=0;i<S.length;i++){
    const x=r.rs[i];if(!x)continue;
    const s=S[i],sk=String(s.id);
    let html='';
    try{
      let d=null,teams=[],prow=null;
      const e=sh&&sh.s?sh.s[sk]:null;
      if(e){
        prow=[uid,sh.n||uid,0,0];
        d={season:Number(s.id),diffs:shard.diffs,aw:shard.aw,names:shard.names,players:[prow],teams:e.t};
        teams=e.t;
      }else{
        // shard missing this season (or shards unavailable): the old per-season file
        const f=await loadSeason(s),pi=f.idx.get(uid);
        if(pi!=null){d=f.d;teams=f.teams.get(pi)||[];prow=f.d.players[pi]}
      }
      if(d){
        counted.push(s.id);
        for(const t of teams)for(const m of (t[6]||[])){
          const a=d.aw[m[0]];if(!a)continue;
          const k=String(a[0]);let o=chars.get(k);
          if(!o)chars.set(k,o={id:k,en:a[1],zh:a[2],img:a[3],ss:new Set(),enl:new Map(),assist:false});
          o.ss.add(s.id);o.enl.set(m[1],(o.enl.get(m[1])||0)+1);if(m[5])o.assist=true;
        }
        const sorted=teams.slice().sort((a,b)=>a[1]-b[1]||a[3]-b[3]);
        html=sorted.length?sorted.map(t=>window.MorimensLowspecCard(d,s.id,t,prow)).join(''):`<div class="lsNote">${ui('该期没有可展示的队伍详情。','No lineup details for this season.')}</div>`;
      }else{
        html=`<div class="lsNote">${ui('该期没有可展示的队伍详情。','No lineup details for this season.')}</div>`;
      }
    }catch{html=`<div class="lsNote">${ui('队伍详情读取失败。','Failed to load lineup details.')}</div>`}
    parts.push(`<div class="rcSeason"><div class="rcSeasonHd"><b>${esc(zh()?s.zh:s.en)}</b><span>${ui('排名','Rank')} #${x[0]} · ${x[1]}${ui('分','pts')}</span></div>${html}</div>`);
  }
  const cur=document.querySelector(`#dtideRecent [data-rc-detail="${CSS.escape(uid)}"]`);
  if(!cur)return;
  // the lineups are already in hand: paint them first and let the appearance-rate file arrive afterwards,
  // instead of blocking the whole panel on a second request. 但分母要按角色实装期次算（aw.json 的 row.b），
  // 所以先给 aw.json 250ms——卡片拼装本身就要一两百毫秒，通常这时它已经到了；
  // 真没到就先用「参与期数」画出来，等文件落地再整块替换（下面那条兜底）。
  if(chars.size){
    const list=[...chars.values()],ids=S.map(x=>x.id);
    const rates=await Promise.race([ratesP,new Promise(r=>setTimeout(()=>r(null),250))]);
    cur.innerHTML=charBlock(list,counted,rates?avgRates(rates,ids):new Map(),rates?debutOf(rates):null)+(parts.join(''));
    detailHtml.set(uid,cur.innerHTML);
    if(!rates)ratesP.then(d=>{
      if(!d)return;
      const avg=avgRates(d,ids);
      if(!avg.size)return;
      const slot=document.querySelector(`#dtideRecent [data-rc-detail="${CSS.escape(uid)}"] [data-rc-chars]`);
      if(slot){slot.outerHTML=charBlock(list,counted,avg,debutOf(d));detailHtml.set(uid,cur.innerHTML)}
    }).catch(()=>{});
  }else{
    cur.innerHTML=parts.join('')||`<div class="lsNote">${ui('暂无数据','No data')}</div>`;
    detailHtml.set(uid,cur.innerHTML);
  }
}
// 切到别的榜单时把详情内容卸下来（行留着，否则表格会错位）：
// 一个玩家展开就是一萬多个节点，body 上切一次 class 都要让它们全部重算样式，
// 这就是「展开两个玩家后点标签半天没反应」的直接原因。内容已经存进 detailHtml，切回即还原。
function parkDetails(host){
  if(!host)return;
  host.querySelectorAll('tr.lsDetail [data-rc-detail]').forEach(el=>{if(el.innerHTML)el.innerHTML=''});
}
function unparkDetails(host){
  if(!host)return;
  host.querySelectorAll('tr.lsDetail [data-rc-detail]').forEach(el=>{
    const uid=el.getAttribute('data-rc-detail');
    if(!uid)return;
    const h=detailHtml.get(uid);
    if(h)el.innerHTML=h;else fillDetail(uid);
  });
}
const HIDE=['#dtideMatrix','#dtideTableDownload','.dtideCreationFilter','#dtideRatioLegend'];
let savedTitle=null;
const titleOf=()=>ui('玩家近期排名','Recent Player Ranking');
function apply(){
  const on=state.active;
  const ext=window.__dtideExt=window.__dtideExt||{on:new Set()};
  if(on)ext.on.add('recent');else ext.on.delete('recent');
  // several tabs hide the same native blocks; a shared body class with !important keeps a
  // stale module from un-hiding them when the board re-renders on a filter change
  document.body.classList.toggle('dtide-ext-on',ext.on.size>0);
  if(!ext.on.size)for(const sel of HIDE){const el=document.querySelector(sel);if(el&&el.style.display==='none')el.style.display=''}
  const title=$('dtideMatrixTitle');
  if(title){if(on){if(savedTitle==null&&title.textContent!==titleOf())savedTitle=title.textContent;title.textContent=titleOf()}else if(savedTitle!=null){title.textContent=savedTitle;savedTitle=null}}
  const host=$('dtideRecent');if(host)host.hidden=!on;
  window.MorimensDtideTabsSync?.();
}
async function activate(){
  // 让「角色 / 命轮近期出场率」先退场：两个模块各自 hide 别人的面板容易漏，
  // 漏了就是「两个面板的 state 都算激活」——详情不卸载、body class 一直挂着
  document.dispatchEvent(new CustomEvent('dtide:board',{detail:{board:'recent'}}));
  if(!$('dtideBattle')?.hidden)document.querySelector('[data-dtide-entity="character"]')?.click();
  state.active=true;apply();
  const host=$('dtideRecent');
  // the table is still rendered from the last visit: keep it (and the player rows already expanded)
  if(state.data&&host&&host.querySelector('table')){unparkDetails(host);return}
  state.limit=100;
  if(host)host.innerHTML=`<div class="dtideEmpty">${ui('正在读取…','Loading…')}</div>`;
  await load();render();
}
function deactivate(restore){if(!state.active)return;state.active=false;parkDetails($('dtideRecent'));apply();if(restore)$('dtideEntityType')?.dispatchEvent(new Event('change',{bubbles:true}))}
// 另一个出场率榜抢了标签：这边无条件退场（不 dispatch change，别去触发主榜重画）
document.addEventListener('dtide:board',e=>{if(e.detail&&e.detail.board!=='recent'&&state.active)deactivate(false)});
let titleWatch=null;
function watchTitle(){
  const title=$('dtideMatrixTitle');if(!title||titleWatch)return;
  titleWatch=new MutationObserver(()=>{if(state.active&&title.textContent!==titleOf()){savedTitle=null;title.textContent=titleOf()}});
  titleWatch.observe(title,{childList:true,characterData:true,subtree:true});
}
const mainTabs=()=>[...document.querySelectorAll('.dtideLeaderboardTabs')].find(t=>t.querySelector('[data-dtide-entity]'))||null;
function mountPanel(){
  if($('dtideRecent'))return;
  const after=$('dtideLowspec')||$('dtideBattle')||$('dtideMatrix');if(!after)return;
  style();
  const panel=document.createElement('div');panel.id='dtideRecent';panel.className='dtideBattle';panel.hidden=!state.active;after.after(panel);
  if(state.active)render();
}
function mount(){
  watchTitle();
  const tabs=mainTabs();if(!tabs)return false;
  if(!tabs.querySelector('[data-dtide-recent-tab]')){
    style();
    const b=document.createElement('button');b.type='button';b.className='dtideLeaderboardTab';b.setAttribute('data-dtide-recent-tab','1');b.setAttribute('role','tab');b.setAttribute('aria-selected',String(state.active));b.textContent=ui('玩家近期排名','Recent ranking');
    const anchor=tabs.querySelector('[data-dtide-lowspec-tab]')||tabs.querySelector('[data-dtide-battle-tab]')||tabs.querySelector('[data-dtide-entity="creation"]')||tabs.lastElementChild;
    if(anchor)anchor.after(b);else tabs.appendChild(b);
  }
  mountPanel();
  return true;
}
document.addEventListener('click',e=>{
  const t=e.target;if(!t.closest)return;
  if(t.closest('[data-dtide-recent-tab]')){if(!state.active)activate();return}
  if(state.active&&t.closest('[data-dtide-entity],[data-dtide-battle-tab],[data-dtide-lowspec-tab]')){deactivate(!t.closest('[data-dtide-lowspec-tab]'));return}
  const host=$('dtideRecent');if(!host||!state.active||!host.contains(t))return;
  const dl=t.closest('[data-rc-download]');
  if(dl){
    const seasonLabel=(($('dtideSeason')?.selectedOptions?.[0]?.textContent||'').match(/第\s*\d+\s*期|Season\s*\d+|S\d+/)||[''])[0].replace(/\s+/g,'')||'当前';
    const rows=host.querySelectorAll('tbody tr[data-rc-key]').length;
    window.MorimensDtideExport?.(host,{button:dl,title:`${seasonLabel?seasonLabel+' · ':''}${ui('玩家近期排名','Recent Player Ranking')}`,status:ui(`当前筛选与排序 · ${rows} 名玩家`,`current filters · ${rows} players`),filename:zh()?`融灾玩家近期排名-${seasonLabel||'当前'}.png`:`dzone-recent-ranking.png`})
      .catch(err=>{console.error('recent image export failed',err);alert((zh()?'图片生成失败：':'Image generation failed: ')+(err?.message||err))});
    return;
  }
  const so=t.closest('[data-rc-sort]');if(so){const k=so.dataset.rcSort;if(state.sort===k)state.dir=-state.dir;else{state.sort=k;state.dir=(k==='avgScore'||k==='n')?-1:1}state.limit=100;render();return}
  const row=t.closest('tr[data-rc-key]');if(row&&!t.closest('a,button')){
    const k=row.dataset.rcKey;
    // expand / collapse in place: re-rendering the whole table (100 rows + their cards) on every
    // toggle costs several hundred ms, this only touches the two rows involved
    if(state.open.has(k)){
      state.open.delete(k);row.classList.remove('open');
      const nx=row.nextElementSibling;if(nx&&nx.classList.contains('lsDetail'))nx.remove();
      return;
    }
    state.open.add(k);row.classList.add('open');
    const cols=(state.data&&state.data.seasons?state.data.seasons.length:0)+5;
    const tr=document.createElement('tr');tr.className='lsDetail';
    tr.innerHTML=`<td colspan="${cols}"><div data-rc-detail="${esc(k)}">${ui('正在读取队伍详情…','Loading lineups…')}</div></td>`;
    row.after(tr);
    fillDetail(k);
    return;
  }
  if(t.closest('[data-rc-more]')){state.limit+=100;render()}
});
// warm the shard as soon as the pointer rests on a row, so a click opens instantly
let prefTimer=null;
document.addEventListener('pointerover',e=>{
  if(!state.active)return;
  const row=e.target.closest&&e.target.closest('#dtideRecent tr[data-rc-key]');
  if(!row)return;
  const uid=row.dataset.rcKey;
  if(!uid||state.open.has(uid))return;
  clearTimeout(prefTimer);
  prefTimer=setTimeout(()=>{loadShard(uid).catch(()=>{});loadRates()},200);
});
document.addEventListener('change',e=>{
  const host=$('dtideRecent');if(!state.active||!host||!host.contains(e.target))return;
  if(e.target.matches('[data-rc-min]')){state.min=Number(e.target.value);state.limit=100;render()}
});
document.addEventListener('input',e=>{
  const host=$('dtideRecent');if(!state.active||!host||!host.contains(e.target))return;
  if(e.target.matches('[data-rc-q]')){state.q=e.target.value;state.limit=100;state.keepFocus=true;render()}
});
// keep the tab attached when the leaderboard module redraws its strip
let healQueued=false;
new MutationObserver(()=>{if(healQueued)return;const t=mainTabs();if(t&&t.querySelector('[data-dtide-recent-tab]')&&$('dtideRecent'))return;healQueued=true;requestAnimationFrame(()=>{healQueued=false;if(mainTabs())mount()})}).observe(document.documentElement,{childList:true,subtree:true});
setInterval(()=>{if(mainTabs()&&(!document.querySelector('[data-dtide-recent-tab]')||!$('dtideRecent')))mount()},700);
mount();
})();
