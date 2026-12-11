(()=>{
'use strict';
// "角色近期出场率" / "命轮近期出场率": per-season appearance rate of every Awakener / wheel across the
// recent D-Zone seasons (Season 68 on, up to the latest ten), with the rank inside each season, the
// aggregate Enlightenment (or wheel stack) distribution and, on expand, the Top 10 lineups / wheels /
// covenants / key tokens / creations of every season.  Data: data/morimens/eremora/rates/{aw,wheel}.json
// (scripts/build_appearance_rates.py).
if(window.__morimensDtideRates)return;
window.__morimensDtideRates=true;
const zh=()=>localStorage.getItem('morimens.language')!=='en';
const ui=(cn,en)=>zh()?cn:en;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
// one file per difficulty: the board follows the difficulty select above the tabs
const scopeOf=()=>{const v=$('dtideDifficulty')?.value||'all';return v==='all'?'all':v};
const ratesUrl=(kind,scope)=>`data/morimens/eremora/rates/${kind}${scope==='all'?'':'-'+scope}.json`;
const diffLabel=()=>{const sel=$('dtideDifficulty');const o=sel&&sel.selectedOptions&&sel.selectedOptions[0];return o?String(o.textContent||'').trim():ui('全部难度','All difficulties')};
const TITLE={aw:['角色近期出场率','Awakener appearance rate'],wheel:['命轮近期出场率','Wheel appearance rate']};
const TAB={aw:['角色近期出场率','Awakener rate'],wheel:['命轮近期出场率','Wheel rate']};
const state={kind:null,data:{},loading:{},error:{},sort:'total',dir:-1,q:'',open:new Set(),limit:60};
const pct=(n,d)=>d?n/d*100:0;

// 榜单范围 / 融灾总得分：数据里每行还带一份按 (rank 档 × 分数档) 拆开的稀疏人次 nb / ab，
// 以及每期每桶的玩家数 db（scripts/build_appearance_rates.py）。这里把选中的桶加起来，
// 就能在任意组合下重算出场率，而不用为每种组合单独出一份文件。
const RANK_CAPS=[50,200,500,1000,2000];
const scoreBand=i=>i===0?[520,525]:i===20?[-1,329]:[519-10*(i-1)-9,519-10*(i-1)];
function bucketSel(){
  const capRaw=String($('dtideRankScope')?.value||'all');
  const scoreRaw=String($('dtideTotalScore')?.value||'all');
  const rIdx=new Set(),sIdx=new Set();
  if(capRaw==='all'){for(let i=0;i<6;i++)rIdx.add(i)}
  else{const cap=Number(capRaw)||0;for(let i=0;i<5;i++)if(RANK_CAPS[i]<=cap)rIdx.add(i)}
  if(scoreRaw==='all'){for(let i=0;i<21;i++)sIdx.add(i)}
  else{
    const parts=scoreRaw.split(':');
    const lo=parts[0]===''?-Infinity:Number(parts[0]);
    const hi=parts[1]===undefined||parts[1]===''?Infinity:Number(parts[1]);
    for(let i=0;i<21;i++){const b=scoreBand(i);if(b[1]>=lo&&b[0]<=hi)sIdx.add(i)}
  }
  return {rIdx,sIdx,active:capRaw!=='all'||scoreRaw!=='all'};
}
function sumBuckets(flat,sel){
  if(!flat||!flat.length)return 0;
  let n=0;
  for(let i=0;i<flat.length;i+=2){
    const b=flat[i];
    if(sel.rIdx.has(Math.floor(b/21))&&sel.sIdx.has(b%21))n+=flat[i+1]||0;
  }
  return n;
}
function scopeKey(){return scopeOf()+'|'+String($('dtideRankScope')?.value||'all')+'|'+String($('dtideTotalScore')?.value||'all')}
// 界域 / 唤醒体类型：主榜上的筛选芯片同样作用于角色出场率榜（都是角色自身的属性）。
// 命轮没有这两个属性，所以只在 aw 榜过滤。
let dimsCache=new Map(),dimsStamp='';
function dimsOf(id){
  const db=window.MorimensData?.db?.records||[];
  const stamp=String(db.length);
  if(stamp!==dimsStamp){dimsStamp=stamp;dimsCache=new Map()}
  const k=String(id||'');
  if(dimsCache.has(k))return dimsCache.get(k);
  const rec=db.find(x=>String(x.id)===k||String(x.ingameId)===k);
  const dims={realm:rec?.realm??rec?.realmId??rec?.domain??'',role:rec?.role??rec?.roleId??rec?.type??''};
  dimsCache.set(k,dims);return dims;
}
const sameText=(a,b)=>String(a||'').toLowerCase()===String(b||'').toLowerCase();
function activeChips(sel,attr){
  return [...document.querySelectorAll(sel+' .dtideFilterChip.isActive')].map(x=>String(x.dataset[attr]||''));
}
function matchDims(id){
  const realms=activeChips('#dtideRealmFilters','realm'),roles=activeChips('#dtideRoleFilters','role');
  if(!realms.length&&!roles.length)return true;
  const d=dimsOf(id);
  if(realms.length&&!realms.some(r=>sameText(r,d.realm)))return false;
  if(roles.length&&!roles.some(r=>sameText(r,d.role)))return false;
  return true;
}

function style(){
  if($('dtideRatesStyle'))return;
  const s=document.createElement('style');s.id='dtideRatesStyle';s.textContent=`
  #dtideRates .rtNote{margin:0 0 10px;color:#9fb0c4;font-size:11px;line-height:1.65}
  #dtideRates .rtBar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 12px}
  #dtideRates .rtBar label{display:flex;align-items:center;gap:6px;font-size:11px;color:#9fb0c4}
  #dtideRates .rtInp{min-height:32px;border:1px solid rgba(148,163,184,.22);border-radius:8px;background:#0d1621;color:#e9eef5;padding:0 10px;min-width:170px;font-size:12px}
  #dtideRates .rtScroll{overflow-x:auto;overflow-y:visible;border:1px solid rgba(148,163,184,.13);border-radius:12px}
  #dtideRates table{width:100%;min-width:1000px;table-layout:fixed;border-collapse:separate;border-spacing:0;font-size:12px;white-space:nowrap}
  #dtideRates th,#dtideRates td{padding:7px 8px;border-bottom:1px solid rgba(148,163,184,.1);text-align:right}
  #dtideRates th.rtSeasonTh,#dtideRates td.rtCell{padding:6px 4px;text-align:center}
  #dtideRates th.rtTotalTh,#dtideRates td.rtTotalTd{padding:6px 6px}
  #dtideRates th.rtDistTh,#dtideRates td.rtDistTd{padding-right:10px}
  #dtideRates th{position:sticky;top:0;z-index:2;background:#121c28;color:#9fb0c4;font-weight:600;font-size:10px}
  #dtideRates th.rtNameTh,#dtideRates td.rtNameTd{text-align:left;position:sticky;left:0;z-index:3;background:#0f1722}
  #dtideRates th.rtNameTh{z-index:4}
  #dtideRates .rtSort{cursor:pointer;color:inherit;background:none;border:0;font:inherit;padding:0;white-space:nowrap}
  #dtideRates .rtSort:hover{color:#ecdcb9}
  #dtideRates th small{display:block;font-size:8px;font-weight:400;color:#7b8ca1;margin-top:1px}
  #dtideRates tr.rtRow{cursor:pointer}
  #dtideRates tr.rtRow:hover td{background:#15212e}
  #dtideRates tr.rtRow.open td{background:#16232f}
  #dtideRates td.rtCell b{color:#ecdcb9;font-weight:700}
  #dtideRates td.rtCell small{display:block;font-size:9.5px;color:#9fb0c4;margin-top:1px;font-variant-numeric:tabular-nums}
  #dtideRates td.rtCell em{display:block;font-style:normal;font-size:9px;color:#aab8c8;margin-top:1px;font-variant-numeric:tabular-nums}
  #dtideRates td.rtCell.pre{color:#3f4b5c;background:transparent;font-size:11px}
  #dtideRates td.rtCell{background:var(--rt-h,transparent)}
  #dtideRates td.rtCell.none{color:#4f5d6f;background:transparent}
  #dtideRates td.rtTotalTd b{font-size:13px}
  #dtideRates td.rtTotalTd em{color:#8ea0b6}
  #dtideRates td.rtCell.hl{outline:1px solid rgba(110,168,255,.55);outline-offset:-1px}
  #dtideRates tr.rtRow:hover td.rtCell{box-shadow:inset 0 0 0 9999px rgba(255,255,255,.05)}
  #dtideRates .rtName{display:flex;align-items:center;gap:7px;text-align:left}
  #dtideRates .rtName img{width:30px;height:30px;border-radius:50%;object-fit:cover;background:#182430;flex:0 0 auto}
  #dtideRates .rtName img.rtSq{border-radius:6px;object-fit:contain;padding:2px}
  #dtideRates .rtName span{display:flex;flex-direction:column;line-height:1.25;min-width:0}
  #dtideRates .rtName b{font-size:12px;color:#e9eef5;font-weight:600;overflow:hidden;text-overflow:ellipsis}
  #dtideRates .rtName small{font-size:9px;color:#8fa0b5;overflow:hidden;text-overflow:ellipsis}
  #dtideRates .rtDist{display:flex;flex-direction:column;gap:3px;min-width:0}
  #dtideRates .rtDistBar{display:flex;height:6px;border-radius:3px;overflow:hidden;background:#1b2836}
  #dtideRates .rtDistBar i{display:block;height:100%}
  #dtideRates .rtDistTxt{font-size:8px;color:#8fa0b5;letter-spacing:.2px;white-space:normal;line-height:1.35}
  #dtideRates tr.rtDetail>td{padding:0;background:#0a121a;text-align:left;white-space:normal;border-bottom:0}
  #dtideRates .rtDetailInner{position:sticky;left:0;width:min(1160px,calc(100vw - 92px));padding:12px 14px 4px}
  #dtideRates .rtSeason{margin:0 0 10px;padding:10px 12px 12px;border:1px solid rgba(148,163,184,.13);border-radius:10px;background:#0e1823}
  #dtideRates .rtSeason:last-child{margin:0}
  #dtideRates .rtSeasonHd{display:flex;gap:8px;align-items:baseline;margin:0 0 10px;font-size:12px;color:#ead9b9;flex-wrap:wrap;padding:0 0 8px;border-bottom:1px solid rgba(148,163,184,.1)}
  #dtideRates .rtSeasonHd em{font-style:normal;font-size:10px;color:#d9a441;border:1px solid rgba(217,164,65,.35);border-radius:999px;padding:1px 7px}
  #dtideRates .rtSeasonHd em.none{color:#8fa0b5;border-color:rgba(148,163,184,.25)}
  #dtideRates .rtSeasonHd span{color:#8fa0b5;font-size:10px;margin-left:auto}
  #dtideRates .rtSumHd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 7px;font-size:12px;color:#ead9b9}
  #dtideRates .rtSumHd b{font-size:13px}
  #dtideRates .rtSumHd span{color:#8fa0b5;font-size:11px}
  #dtideRates .rtSumHd em{font-style:normal;margin-left:auto;color:#7b8ca1;font-size:10px}
  #dtideRates .rtRings{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 11px}
  #dtideRates .rtRing{font-size:9px;color:#9fb0c4;border:1px solid rgba(148,163,184,.16);border-radius:999px;padding:2px 8px;background:#101b26;white-space:nowrap}
  #dtideRates .rtRing b{color:#d9a441;margin-right:4px;font-weight:600}
  #dtideRates .rtGroups{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px 16px;align-items:start}
  #dtideRates .rtGroup.wide{grid-column:span 2}
  #dtideRates .rtGroup.wide .rtGears{display:grid;grid-template-columns:repeat(auto-fill,minmax(152px,1fr));gap:5px}
  #dtideRates .rtGroup.wide .rtGear{max-width:none}
  #dtideRates .rtGroup.wide .rtGear b{max-width:none}
  #dtideRates .rtGroup.wide .rtCombos{display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:6px}
  #dtideRates .rtGroup h4{display:flex;align-items:center;gap:7px;margin:0 0 6px;font-size:10px;color:#9fb0c4;font-weight:600;letter-spacing:.3px}
  #dtideRates .rtGroup h4:after{content:'';flex:1;height:1px;background:rgba(148,163,184,.12)}
  #dtideRates .rtGears{display:flex;flex-wrap:wrap;gap:5px}
  #dtideRates .rtGear{display:flex;align-items:center;gap:5px;padding:3px 6px;border:1px solid rgba(148,163,184,.14);border-radius:8px;background:#101b26;font-size:10px;color:#cfdae6;max-width:100%}
  #dtideRates .rtGear img{width:18px;height:18px;border-radius:4px;object-fit:contain;background:#0b131c;flex:0 0 auto}
  #dtideRates .rtGear b{font-weight:500;overflow:hidden;text-overflow:ellipsis;max-width:112px}
  #dtideRates .rtGear small{color:#8fa0b5;font-size:9px;flex:0 0 auto}
  #dtideRates .rtCombos{display:flex;flex-wrap:wrap;gap:6px}
  #dtideRates .rtCombo{display:flex;flex-direction:column;gap:3px;padding:5px 7px;border:1px solid rgba(148,163,184,.14);border-radius:9px;background:#101b26}
  #dtideRates .rtComboAv{display:flex}
  #dtideRates .rtComboAv img{width:26px;height:26px;border-radius:50%;object-fit:cover;background:#182430;border:1px solid #0d1621;margin-right:-5px}
  #dtideRates .rtComboAv img:last-child{margin-right:0}
  #dtideRates .rtCombo small{font-size:9px;color:#8fa0b5;white-space:nowrap}
  #dtideRates .rtHeat{display:inline-flex;align-items:center;gap:6px;font-size:10px;color:#8fa0b5}
  #dtideRates .rtHeat i{display:block;width:74px;height:8px;border-radius:4px;background:linear-gradient(90deg,hsla(215,78%,46%,.06),hsla(0,78%,46%,.55))}
  @media (max-width:820px){#dtideRates .rtGroup.wide{grid-column:span 1}}
  #dtideRates .rtMore{margin:10px 0 0;padding:7px 12px;border:1px solid rgba(148,163,184,.22);border-radius:8px;background:#111c27;color:#cfdae6;font-size:11px;cursor:pointer}
  #dtideRates .rtFoot{margin:8px 0 0;color:#8fa0b5;font-size:10px}`;
  document.head.appendChild(s);
}
function load(kind){
  const scope=scopeOf();
  state.data[kind]=state.data[kind]||{};
  state.loading[kind]=state.loading[kind]||{};
  state.error[kind]=state.error[kind]||{};
  if(state.data[kind][scope])return Promise.resolve(state.data[kind][scope]);
  if(state.loading[kind][scope])return state.loading[kind][scope];
  const ctrl=typeof AbortController==='function'?new AbortController():null;
  const timer=ctrl?setTimeout(()=>ctrl.abort(),20000):null;
  state.loading[kind][scope]=fetch(ratesUrl(kind,scope),ctrl?{signal:ctrl.signal}:{}).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{
    if(timer)clearTimeout(timer);
    state.loading[kind][scope]=null;state.data[kind][scope]=d;state.error[kind][scope]=!d;return d;
  });
  return state.loading[kind][scope];
}
function rowsOf(kind){
  const d=(state.data[kind]||{})[scopeOf()];if(!d)return [];
  const q=state.q.trim().toLowerCase();
  const sel=bucketSel();
  // 老缓存里的文件没有 nb：这时按全部范围统计，页面顶部会说明
  const useBucket=sel.active&&d.rows.some(r=>Array.isArray(r.nb)&&r.nb.length);
  const rows=[];
  for(const r of d.rows){
    const debut=r.b||0;
    let den=0,tot=0,as=0;
    const nS=[],aS=[],dS=[];
    for(let i=0;i<d.seasons.length;i++){
      const dv=useBucket?sumBuckets(d.db&&d.db[i],sel):(d.seasons[i].players||0);
      const nv=useBucket?sumBuckets(r.nb&&r.nb[i],sel):(r.n[i]||0);
      const av=useBucket?sumBuckets(r.ab&&r.ab[i],sel):((r.as&&r.as[i])||0);
      nS.push(nv);aS.push(av);dS.push(dv);
      if(i<debut)continue;                       // the item did not exist yet: leave the season out
      den+=dv;
      tot+=nv;
      as+=av;
    }
    if(!tot)continue;
    const it=kind==='aw'?d.chars[r.i]:d.wheels[r.i];
    if(!it)continue;
    const name=zh()?(it[2]||it[1]):(it[1]||it[2]);
    if(q&&!`${it[1]||''} ${it[2]||''}`.toLowerCase().includes(q))continue;
    if(kind==='aw'&&!matchDims(it[0]))continue;
    rows.push({r,it,tot,as,den,debut,nS,aS,dS,rate:pct(tot,den),asRate:pct(as,den)});
  }
  const key=state.sort;
  const val=x=>{
    if(key==='total')return x.rate;
    const i=Number(key.slice(1));
    if(i<x.debut||!x.dS[i])return -1;
    return pct(x.nS[i]||0,x.dS[i]);
  };
  rows.sort((a,b)=>{const dd=(val(a)-val(b))*state.dir;return dd||(b.rate-a.rate)});
  return rows;
}
const heatOf=t=>`hsla(${Math.round(215-215*t)},78%,46%,${(.52*t).toFixed(2)})`;
function distBar(e,kind){
  const bins=kind==='aw'?[[0,2],[3,6],[7,14],[15,15]]:[[0,2],[3,11],[12,14],[15,15]];
  const colors=['#7b8798','#d9a441','#62b7ff','#d978d0'];
  const labels=kind==='aw'
    ?[ui('0-2启','E0-2'),ui('3启-+3','E3-+3'),ui('+4-+11','+4-+11'),ui('+12','+12')]
    :[ui('0-2叠','0-2'),ui('3-11叠','3-11'),ui('12-14叠','12-14'),ui('15叠','15')];
  const sum=e.reduce((a,b)=>a+b,0);
  if(!sum)return `<div class="rtDist"><div class="rtDistBar"></div><div class="rtDistTxt">—</div></div>`;
  const parts=bins.map(([a,b],i)=>{let n=0;for(let k=a;k<=b;k++)n+=e[k]||0;return {n,p:n/sum*100,c:colors[i],l:labels[i]}});
  const bar=parts.filter(p=>p.p>0).map(p=>`<i style="width:${p.p.toFixed(1)}%;background:${p.c}"></i>`).join('');
  const txt=parts.filter(p=>p.p>=1).map(p=>`${p.l} ${p.p.toFixed(0)}%`).join(' · ');
  return `<div class="rtDist"><div class="rtDistBar">${bar}</div><div class="rtDistTxt">${esc(txt||'—')}</div></div>`;
}
function gearList(items,pool,denom){
  return (items||[]).map(([i,n])=>{
    const it=pool[i]||[];
    const nm=zh()?(it[2]||it[1]):(it[1]||it[2]);
    return `<span class="rtGear">${it[3]?`<img src="${esc(it[3])}" loading="lazy" alt="" onerror="this.style.display='none'">`:''}<b title="${esc(it[1]||'')}">${esc(nm||'#'+i)}</b><small>${n} · ${pct(n,denom).toFixed(1)}%</small></span>`;
  }).join('')||`<span class="rtGear"><b>—</b></span>`;
}
function comboList(items,chars,denom){
  return (items||[]).map(([n,ids])=>`<div class="rtCombo"><div class="rtComboAv">${(ids||[]).map(i=>{
    const c=chars[i]||[];
    return c[3]?`<img src="${esc(c[3])}" loading="lazy" alt="" title="${esc(c[2]||c[1]||'')}" onerror="this.style.display='none'">`:`<span style="font-size:9px;color:#8fa0b5">${esc(c[2]||i)}</span>`;
  }).join('')}</div><small>${n} · ${pct(n,denom).toFixed(1)}%</small></div>`).join('')||`<span class="rtGear"><b>—</b></span>`;
}
function mergedDetail(kind,row){
  const combos=new Map(),flat=new Map(),g={w:new Map(),c:new Map(),t:new Map(),r:new Map()};
  let total=0;
  (row.r.d||[]).forEach((det,i)=>{
    total+=row.r.n[i]||0;
    if(!det)return;
    for(const it of det.a||[]){
      if(kind==='aw'){const key=it[1].join(',');const old=combos.get(key);combos.set(key,[(old?old[0]:0)+it[0],it[1]]);}
      else flat.set(it[0],(flat.get(it[0])||0)+it[1]);
    }
    for(const k of ['w','c','t','r'])for(const it of det[k]||[])g[k].set(it[0],(g[k].get(it[0])||0)+it[1]);
  });
  const top=(m,n=10)=>[...m.entries()].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,n).map(([k,v])=>[k,v]);
  const lines=[...combos.values()].sort((a,b)=>b[0]-a[0]).slice(0,10);
  return {total,lines,a:top(flat),w:top(g.w),c:top(g.c),t:top(g.t),r:top(g.r)};
}
function detailHtml(kind,row){
  // state.data[kind] 是按难度分层的容器（{all:{…},hard:{…}}），这里必须取当前难度那一层；
  // 取错层会让 seasons / chars 全是 undefined（展开行报错、名字退化成 #12）
  const d=(state.data[kind]||{})[scopeOf()]||{};
  const m=mergedDetail(kind,row);
  const chars=d.chars||[],wheels=d.wheels||[],covs=d.covs||[],tokens=d.tokens||[],creas=d.creas||[];
  const seasons=d.seasons||[];
  const from=Math.min(Math.max(row.r.b||0,0),seasons.length);
  const span=seasons.slice(from);
  const rings=span.map(s=>`<span class="rtRing"><b>${s.id}</b>${esc(zh()?s.ringZh:s.ringEn)}</span>`).join('');
  const g=(title,body,wide)=>`<section class="rtGroup${wide?' wide':''}"><h4>${title}</h4>${body}</section>`;
  const groups=[];
  if(kind==='aw'){
    groups.push(g(ui('配队 Top 10','Top 10 lineups'),`<div class="rtCombos">${comboList(m.lines,chars,m.total)}</div>`,true));
    groups.push(g(ui('命轮 Top 10','Top 10 wheels'),`<div class="rtGears">${gearList(m.w,wheels,m.total)}</div>`));
    groups.push(g(ui('密契 Top 10','Top 10 covenants'),`<div class="rtGears">${gearList(m.c,covs,m.total)}</div>`));
    groups.push(g(ui('钥令 Top 10','Top 10 posse'),`<div class="rtGears">${gearList(m.t,tokens,m.total)}</div>`));
    groups.push(g(ui('造物 Top 10','Top 10 creations'),`<div class="rtGears">${gearList(m.r,creas,m.total)}</div>`));
  }else{
    groups.push(g(ui('携带角色 Top 10','Top 10 carriers'),`<div class="rtGears">${gearList(m.a,chars,m.total)}</div>`,true));
    groups.push(g(ui('同队命轮 Top 10','Top 10 team wheels'),`<div class="rtGears">${gearList(m.w,wheels,m.total)}</div>`));
    groups.push(g(ui('密契 Top 10','Top 10 covenants'),`<div class="rtGears">${gearList(m.c,covs,m.total)}</div>`));
    groups.push(g(ui('钥令 Top 10','Top 10 posse'),`<div class="rtGears">${gearList(m.t,tokens,m.total)}</div>`));
    groups.push(g(ui('造物 Top 10','Top 10 creations'),`<div class="rtGears">${gearList(m.r,creas,m.total)}</div>`));
  }
  if(!m.total||!span.length)return `<div class="rtDetailInner"><div class="rtNote">${ui('该对象暂无明细。','No breakdown available.')}</div></div>`;
  // 逐期 Top 10 没有按 (排名档 × 分数档) 拆分，选中榜单范围时明细仍是全部范围，这里明说
  const bucketHint=bucketSel().active?`<div class="rtNote" style="margin:0 0 8px;color:#d9a441">${ui('展开明细按全部榜单范围统计，不受上方「榜单范围 / 融灾总得分」筛选影响。','The breakdown always covers every rank; the rank / score filters above do not apply to it.')}</div>`:'';
  return `<div class="rtDetailInner">${bucketHint}<div class="rtSeason">
    <div class="rtSumHd"><b>${ui('第 '+span[0].id+'–'+span[span.length-1].id+' 期合计','Seasons '+span[0].id+'–'+span[span.length-1].id)}</b><span>${m.total} ${ui('人次使用','players')}</span><em>${ui('各期戒指','Season rings')}</em></div>
    <div class="rtRings">${rings}</div>
    <div class="rtGroups">${groups.join('')}</div>
  </div></div>`;
}
function render(){
  const host=$('dtideRates');if(!host||!state.kind)return;
  const kind=state.kind,curScope=scopeOf(),d=(state.data[kind]||{})[curScope];
  if(!d){host.innerHTML=`<div class="dtideEmpty">${(state.error[kind]||{})[curScope]?ui('数据读取失败，请稍后刷新重试。','Failed to load the data, please refresh and retry.'):ui('正在读取…','Loading…')}</div>`;return}
  host.dataset.scope=scopeKey();
  const S=d.seasons,rows=rowsOf(kind),shown=rows.slice(0,state.limit);
  const sel=bucketSel();
  let maxRate=1;
  for(const x of rows)for(let i=0;i<S.length;i++){if(i<x.debut)continue;const v=pct(x.nS[i]||0,x.dS[i]||1);if(v>maxRate)maxRate=v;}
  const arrow=k=>k===state.sort?(state.dir>0?' ↑':' ↓'):' ↕';
  const cols=`<colgroup><col style="width:48px"><col style="width:198px">${S.map(()=>'<col>').join('')}<col style="width:94px"><col style="width:178px"></colgroup>`;
  const head=`<tr><th>#</th><th class="rtNameTh">${ui(kind==='aw'?'角色':'命轮','Name')}</th>${S.map((s,i)=>`<th class="rtSeasonTh"><button type="button" class="rtSort" data-rt-sort="s${i}" title="${esc(ui('按该期出场率排序','Sort by this season'))}">${esc(ui('第'+s.id+'期','S'+s.id))}${arrow('s'+i)}</button><small>${esc(zh()?s.ringZh:s.ringEn)}</small></th>`).join('')}<th class="rtTotalTh"><button type="button" class="rtSort" data-rt-sort="total">${ui('合计','Total')}${arrow('total')}</button></th><th class="rtDistTh">${ui(kind==='aw'?'启灵分布':'叠位分布','Distribution')}</th></tr>`;
  const body=shown.map((x,i)=>{
    const open=state.open.has(`${kind}:${x.r.i}`);
    const cells=S.map((s,si)=>{
      const n=x.nS[si]||0,a=x.aS[si]||0,dp=x.dS[si]||0;
      if(si<x.debut)return `<td class="rtCell pre" title="${esc(ui('第'+s.id+'期尚未上线','Not released in S'+s.id))}">·</td>`;
      if(!n)return `<td class="rtCell none">—</td>`;
      const rk=sel.active?'':x.r.p[si],rate=pct(n,dp),t=Math.min(1,rate/maxRate);
      return `<td class="rtCell${state.sort==='s'+si?' hl':''}" style="--rt-h:${heatOf(t)}"><b>${rk?'#'+rk:''}</b><small>${rate.toFixed(1)}%</small><em>${ui('助','A')} ${pct(a,dp).toFixed(1)}%</em></td>`;
    }).join('');
    const img=x.it[3]?`<img class="${kind==='aw'?'':'rtSq'}" src="${esc(x.it[3])}" loading="lazy" alt="" onerror="this.style.display='none'">`:'';
    const tr=`<tr class="rtRow${open?' open':''}" data-rt-key="${kind}:${x.r.i}"><td>${i+1}</td><td class="rtNameTd"><div class="rtName">${img}<span><b>${esc(zh()?(x.it[2]||x.it[1]):(x.it[1]||x.it[2]))}</b><small>${esc(zh()?(x.it[1]||''):(x.it[2]||''))}</small></span></div></td>${cells}<td class="rtCell rtTotalTd"><b>${x.rate.toFixed(1)}%</b><small>${x.tot} ${ui('人','players')}</small><em>${ui('助','A')} ${x.asRate.toFixed(1)}%</em></td><td class="rtDistTd">${distBar(x.r.e,kind)}</td></tr>`;
    const detail=open?`<tr class="rtDetail"><td colspan="${S.length+4}">${detailHtml(kind,x)}</td></tr>`:'';
    return tr+detail;
  }).join('');
  const totalPlayers=S.reduce((a,s)=>a+(s.players||0),0);
  const note=kind==='aw'
    ?ui(`${curScope==='all'?'':`【${diffLabel()}】`}汇总第 ${S[0].id}–${S[S.length-1].id} 期共 ${S.length} 期融灾的配队明细（最多取最近 10 期）。出场率按“人次”算：该期用过该角色的玩家数 ÷ 该期玩家数，一名玩家无论上几支队、几个禁区都只算一次；助战率是其中以助战身份出场的玩家占比。合计列只统计该角色上线之后的期次，早于上线的期次显示“·”。点表头可按任一期排序，点行展开逐期 Top 10。`,
        `${curScope==='all'?'':`[${diffLabel()}] `}Lineup breakdown of seasons ${S[0].id}–${S[S.length-1].id} (${S.length} seasons, at most the latest ten). The rate counts players: players who used the Awakener ÷ players of that season — a player counts once however many lineups or zones they played. The assist rate is the share of those who brought it as a borrowed Awakener. The total column only covers the seasons from the Awakener’s release on; earlier seasons show “·”. Click a header to sort by a season, click a row for the per-season Top 10.`)
    :ui(`${curScope==='all'?'':`【${diffLabel()}】`}汇总第 ${S[0].id}–${S[S.length-1].id} 期共 ${S.length} 期融灾的命轮携带明细（最多取最近 10 期）。出场率按“人次”算：该期用过该命轮的玩家数 ÷ 该期玩家数，一名玩家只算一次；助战率是命轮挂在助战角色身上的玩家占比。合计列只统计该命轮上线之后的期次。点表头可按任一期排序，点行展开逐期 Top 10。`,
        `${curScope==='all'?'':`[${diffLabel()}] `}Wheel usage across seasons ${S[0].id}–${S[S.length-1].id} (${S.length} seasons, at most the latest ten). The rate counts players: players carrying the wheel ÷ players of that season, once per player. The assist rate is the share of players carrying it on a borrowed Awakener. The total column only covers the seasons from the wheel’s release on. Click a header to sort by a season, click a row for the per-season Top 10.`);
  const scope=kind==='aw'
    ?ui('展开明细已剔除各禁区初始造物、锈蚀钥匙、赛季戒指，以及除该角色自己以外的维度影像。','The breakdown drops each zone’s starting creations, the Rusted Key, the season rings and every other Awakener’s Dimensional Image.')
    :ui('展开明细已剔除各禁区初始造物、锈蚀钥匙、赛季戒指与全部维度影像。','The breakdown drops each zone’s starting creations, the Rusted Key, the season rings and all Dimensional Images.');
  
  const capSel=String($('dtideRankScope')?.value||'all'),scoreSel=String($('dtideTotalScore')?.value||'all');
  const scopeNote=((capSel!=='all'||scoreSel!=='all')&&!d.rows.some(r=>Array.isArray(r.nb)))
    ?`<div class="rtFoot" style="color:#d9a441">${ui('这份数据还是旧版（没有分桶明细），榜单范围与融灾总得分暂时按全部统计。刷新页面即可。','This data file predates the rank/score buckets; rank scope and total score are ignored. Reload the page.')}</div>`:'';
  const chipsNote=(kind==='wheel'&&(activeChips('#dtideRealmFilters','realm').length||activeChips('#dtideRoleFilters','role').length))
    ?`<div class="rtFoot" style="color:#d9a441">${ui('界域 / 唤醒体类型对命轮不适用，已忽略。','Realm / type filters do not apply to wheels and were ignored.')}</div>`:'';
host.innerHTML=`<div class="rtWrap"><div class="rtNote">${note}</div>${scopeNote}${chipsNote}
    <div class="rtBar"><label>${ui('搜索','Search')}<input type="search" class="rtInp" data-rt-q value="${esc(state.q)}" placeholder="${esc(ui('中文名 / 英文名','Chinese / English name'))}"></label><span class="rtHeat"><i></i>${ui('出场率 低 → 高','rate low → high')}</span><button type="button" class="dtideTableDownload" data-rt-download style="margin:0 0 0 auto">${ui('下载图片','Download Image')}</button></div>
    <div class="rtScroll"><table>${cols}<thead>${head}</thead><tbody>${body||`<tr><td colspan="${S.length+4}">${ui('没有符合条件的记录','No rows match')}</td></tr>`}</tbody></table></div>
    ${rows.length>shown.length?`<button type="button" class="rtMore" data-rt-more>${ui('显示更多','Show more')}（${shown.length}/${rows.length}）</button>`:`<div class="rtFoot">${ui('共','Total')} ${rows.length} ${ui('条','rows')} · ${ui('玩家人次合计','player-seasons')} ${totalPlayers.toLocaleString('en-US')}</div>`}
    <div class="rtFoot">${scope}</div></div>`;
  const focus=host.querySelector('[data-rt-q]');
  if(state.keepFocus){state.keepFocus=false;if(focus){focus.focus();const l=focus.value.length;focus.setSelectionRange(l,l)}}
}
let savedTitle=null;
const titleOf=()=>state.kind?ui(TITLE[state.kind][0],TITLE[state.kind][1]):'';
const HIDE=['#dtideMatrix','#dtideTableDownload','.dtideCreationFilter','#dtideRatioLegend'];
function apply(){
  const on=!!state.kind;
  const ext=window.__dtideExt=window.__dtideExt||{on:new Set()};
  if(on)ext.on.add('rates');else ext.on.delete('rates');
  window.__dtideRatesKind=state.kind;         // 角色 / 命轮共用一个槽位，选中态由 syncDtideTabs 统一决定
  // several tabs hide the same native blocks; a shared body class with !important keeps a
  // stale module from un-hiding them when the board re-renders on a filter change
  document.body.classList.toggle('dtide-ext-on',ext.on.size>0);
  if(!ext.on.size)for(const sel of HIDE){const el=document.querySelector(sel);if(el&&el.style.display==='none')el.style.display=''}
  for(const id of ['dtideLowspec','dtideBattle','dtideRecent']){const el=$(id);if(el&&on)el.hidden=true}
  const title=$('dtideMatrixTitle');
  if(title){if(on){if(savedTitle==null&&title.textContent!==titleOf())savedTitle=title.textContent;title.textContent=titleOf()}else if(savedTitle!=null){title.textContent=savedTitle;savedTitle=null}}
  const host=$('dtideRates');if(host)host.hidden=!on;
  window.MorimensDtideTabsSync?.();
}
function activate(kind){
  document.dispatchEvent(new CustomEvent('dtide:board',{detail:{board:'rates'}}));
  if(!$('dtideBattle')?.hidden)document.querySelector('[data-dtide-entity="character"]')?.click();
  const host=$('dtideRates');
  // coming back to the same board with the same filters: the DOM is still there, just show it again
  const reuse=state.kind===kind&&host&&host.dataset.scope===scopeKey()&&!!host.querySelector('table');
  state.kind=kind;
  if(!reuse){state.sort='total';state.dir=-1;state.q='';state.open=new Set();state.limit=60}
  apply();
  if(reuse)return;
  const cached=(state.data[kind]||{})[scopeOf()];
  if(host&&!cached)host.innerHTML=`<div class="dtideEmpty">${ui('正在读取…','Loading…')}</div>`;
  load(kind).then(()=>queueRender());
}
// rapid tab flipping used to queue one full table render per click; coalesce them
let renderTimer=null;
function queueRender(){
  if(renderTimer)return;
  renderTimer=setTimeout(()=>{renderTimer=null;if(state.kind)render()},50);
}
function deactivate(){
  if(!state.kind)return;
  state.kind=null;apply();
  $('dtideEntityType')?.dispatchEvent(new Event('change',{bubbles:true}));
}
// 玩家近期排名抢了标签：这边无条件退场（详情在 recent 那边自己卸）
document.addEventListener('dtide:board',e=>{if(e.detail&&e.detail.board!=='rates'&&state.kind)deactivate(null)});
let titleWatch=null;
function watchTitle(){
  const title=$('dtideMatrixTitle');if(!title||titleWatch)return;
  let writes=0,writeAt=0;
  titleWatch=new MutationObserver(()=>{
    if(!state.kind||title.textContent===titleOf())return;
    const now=Date.now();
    if(now-writeAt>1000){writes=0;writeAt=now}
    if(++writes>8){titleWatch.disconnect();titleWatch=null;return}   // 两个模块互相改标题时立刻止损
    savedTitle=null;title.textContent=titleOf();
  });
  titleWatch.observe(title,{childList:true,characterData:true,subtree:true});
}
const mainTabs=()=>[...document.querySelectorAll('.dtideLeaderboardTabs')].find(t=>t.querySelector('[data-dtide-entity]'))||null;
function mountPanel(){
  if($('dtideRates'))return;
  const after=$('dtideRecent')||$('dtideLowspec')||$('dtideBattle')||$('dtideMatrix');if(!after)return;
  style();
  const panel=document.createElement('div');panel.id='dtideRates';panel.className='dtideBattle';panel.hidden=!state.kind;after.after(panel);
  if(state.kind)render();
}
function mountTabs(tabs){
  style();
  for(const kind of ['aw','wheel']){
    if(tabs.querySelector(`[data-dtide-rates-tab="${kind}"]`))continue;
    const b=document.createElement('button');b.type='button';b.className='dtideLeaderboardTab';
    b.setAttribute('data-dtide-rates-tab',kind);b.setAttribute('role','tab');
    b.setAttribute('aria-selected',String(state.kind===kind));
    b.textContent=ui(TAB[kind][0],TAB[kind][1]);
    const anchor=tabs.querySelector('[data-dtide-rates-tab="aw"]')||tabs.querySelector('[data-dtide-recent-tab]')||tabs.querySelector('[data-dtide-lowspec-tab]')||tabs.lastElementChild;
    if(anchor&&anchor!==b)anchor.after(b);else tabs.appendChild(b);
  }
}
function mount(){
  watchTitle();
  const tabs=mainTabs();if(!tabs)return false;
  mountTabs(tabs);mountPanel();
  return true;
}
document.addEventListener('click',e=>{
  const t=e.target;if(!t.closest)return;
  const tab=t.closest('[data-dtide-rates-tab]');
  if(tab){const kind=tab.getAttribute('data-dtide-rates-tab');if(state.kind!==kind)activate(kind);return}
  if(state.kind&&t.closest('[data-dtide-entity],[data-dtide-battle-tab],[data-dtide-lowspec-tab],[data-dtide-recent-tab]')){deactivate();return}
  if(state.kind&&t.closest('#dtideRealmFilters .dtideFilterChip,#dtideRoleFilters .dtideFilterChip')){setTimeout(()=>{if(state.kind)render()},0);return}
  const host=$('dtideRates');if(!host||!host.contains(t))return;
  const dl=t.closest('[data-rt-download]');
  if(dl){
    const seasonLabel=(($('dtideSeason')?.selectedOptions?.[0]?.textContent||'').match(/第\s*\d+\s*期|Season\s*\d+|S\d+/)||[''])[0].replace(/\s+/g,'')||'当前';
    const rows=host.querySelectorAll('tbody tr[data-rt-key]').length;
    const label=state.kind?ui(TITLE[state.kind][0],TITLE[state.kind][1]):ui('近期出场率','Appearance Rate');
    window.MorimensDtideExport?.(host,{button:dl,title:`${seasonLabel?seasonLabel+' · ':''}${label}`,status:ui(`当前筛选与排序 · ${rows} 行`,`current filters · ${rows} rows`),filename:zh()?`融灾${TITLE[state.kind]?TITLE[state.kind][0]:'出场率'}榜-${seasonLabel||'当前'}.png`:`dzone-rates-${state.kind||'aw'}.png`})
      .catch(err=>{console.error('rates image export failed',err);alert((zh()?'图片生成失败：':'Image generation failed: ')+(err?.message||err))});
    return;
  }
  const so=t.closest('[data-rt-sort]');
  if(so){const k=so.dataset.rtSort;if(state.sort===k)state.dir=-state.dir;else{state.sort=k;state.dir=-1}state.limit=60;render();return}
  const row=t.closest('tr[data-rt-key]');
  if(row){const k=row.dataset.rtKey;if(state.open.has(k))state.open.delete(k);else state.open.add(k);render();return}
  if(t.closest('[data-rt-more]')){state.limit+=60;render()}
});
// the difficulty select above the tabs drives this board too: reload that scope's file
document.addEventListener('change',e=>{
  if(!state.kind)return;
  if(e.target.id!=='dtideDifficulty'){
    // 榜单范围 / 融灾总得分：数据已经在本地，按桶重算就行，不用重新下载
    if(e.target.id==='dtideRankScope'||e.target.id==='dtideTotalScore'){state.open=new Set();state.limit=60;render()}
    return
  }
  const host=$('dtideRates');
  state.open=new Set();state.limit=60;
  const d=(state.data[state.kind]||{})[scopeOf()];
  if(!d&&host)host.innerHTML=`<div class="dtideEmpty">${ui('正在读取…','Loading…')}</div>`;
  load(state.kind).then(()=>{if(state.kind)render()});
});
document.addEventListener('input',e=>{
  const host=$('dtideRates');if(!host||!host.contains(e.target))return;
  if(e.target.matches('[data-rt-q]')){state.q=e.target.value;state.limit=60;state.keepFocus=true;render()}
});
let healQueued=false;
new MutationObserver(()=>{
  if(healQueued)return;
  const t=mainTabs();
  if(t&&t.querySelector('[data-dtide-rates-tab="aw"]')&&$('dtideRates'))return;
  healQueued=true;requestAnimationFrame(()=>{healQueued=false;if(mainTabs())mount()});
}).observe(document.documentElement,{childList:true,subtree:true});
setInterval(()=>{const t=mainTabs();if(t&&(!t.querySelector('[data-dtide-rates-tab="wheel"]')||!$('dtideRates')))mount()},900);
mount();
})();
