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
const URLS={aw:'data/morimens/eremora/rates/aw.json',wheel:'data/morimens/eremora/rates/wheel.json'};
const TITLE={aw:['角色近期出场率','Awakener appearance rate'],wheel:['命轮近期出场率','Wheel appearance rate']};
const TAB={aw:['角色出场率','Awakener rate'],wheel:['命轮出场率','Wheel rate']};
const state={kind:null,data:{},loading:{},error:{},sort:'total',dir:-1,q:'',open:new Set(),limit:60};
const pct=(n,d)=>d?n/d*100:0;

function style(){
  if($('dtideRatesStyle'))return;
  const s=document.createElement('style');s.id='dtideRatesStyle';s.textContent=`
  #dtideRates .rtNote{margin:0 0 10px;color:#9fb0c4;font-size:11px;line-height:1.65}
  #dtideRates .rtBar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 12px}
  #dtideRates .rtBar label{display:flex;align-items:center;gap:6px;font-size:11px;color:#9fb0c4}
  #dtideRates .rtInp{min-height:32px;border:1px solid rgba(148,163,184,.22);border-radius:8px;background:#0d1621;color:#e9eef5;padding:0 10px;min-width:170px;font-size:12px}
  #dtideRates .rtScroll{overflow:auto;border:1px solid rgba(148,163,184,.16);border-radius:10px;max-height:min(72vh,760px)}
  #dtideRates table{width:auto;min-width:100%;border-collapse:separate;border-spacing:0;font-size:12px;white-space:nowrap}
  #dtideRates th,#dtideRates td{padding:6px 7px;border-bottom:1px solid rgba(148,163,184,.12);text-align:right}
  #dtideRates th.rtSeasonTh,#dtideRates td.rtCell{width:58px;min-width:58px;padding:6px 3px}
  #dtideRates th.rtTotalTh,#dtideRates td.rtTotalTd{width:76px;min-width:76px}
  #dtideRates th.rtDistTh,#dtideRates td.rtDistTd{width:112px;min-width:112px;padding-right:10px}
  #dtideRates th{position:sticky;top:0;z-index:2;background:#121c28;color:#9fb0c4;font-weight:600;font-size:10px}
  #dtideRates th.rtNameTh,#dtideRates td.rtNameTd{text-align:left;position:sticky;left:0;z-index:3;background:#0f1722;width:178px;min-width:178px;max-width:178px}
  #dtideRates th.rtNameTh{z-index:4}
  #dtideRates .rtSort{cursor:pointer;color:inherit;background:none;border:0;font:inherit;padding:0;white-space:nowrap}
  #dtideRates .rtSort:hover{color:#ecdcb9}
  #dtideRates th small{display:block;font-size:8px;font-weight:400;color:#7b8ca1;margin-top:1px}
  #dtideRates tr.rtRow{cursor:pointer}
  #dtideRates tr.rtRow:hover td{background:#15212e}
  #dtideRates tr.rtRow.open td{background:#16232f}
  #dtideRates td.rtCell b{color:#ecdcb9;font-weight:700}
  #dtideRates td.rtCell small{display:block;font-size:9px;color:#8fa0b5;margin-top:1px}
  #dtideRates td.rtCell.none{color:#4f5d6f}
  #dtideRates td.rtCell.hl{background:#1b2a3a}
  #dtideRates .rtName{display:flex;align-items:center;gap:7px;text-align:left}
  #dtideRates .rtName img{width:30px;height:30px;border-radius:50%;object-fit:cover;background:#182430;flex:0 0 auto}
  #dtideRates .rtName img.rtSq{border-radius:6px;object-fit:contain;padding:2px}
  #dtideRates .rtName span{display:flex;flex-direction:column;line-height:1.25;min-width:0}
  #dtideRates .rtName b{font-size:12px;color:#e9eef5;font-weight:600;overflow:hidden;text-overflow:ellipsis}
  #dtideRates .rtName small{font-size:9px;color:#8fa0b5;overflow:hidden;text-overflow:ellipsis}
  #dtideRates .rtDist{display:flex;flex-direction:column;gap:3px;min-width:112px}
  #dtideRates .rtDistBar{display:flex;height:6px;border-radius:3px;overflow:hidden;background:#1b2836}
  #dtideRates .rtDistBar i{display:block;height:100%}
  #dtideRates .rtDistTxt{font-size:8px;color:#8fa0b5;letter-spacing:.2px;white-space:nowrap}
  #dtideRates tr.rtDetail>td{background:#0c141e;padding:10px 12px;text-align:left;white-space:normal}
  #dtideRates .rtSeason{margin:0 0 12px;padding:0 0 10px;border-bottom:1px dashed rgba(148,163,184,.16)}
  #dtideRates .rtSeason:last-child{border-bottom:0;margin:0;padding:0}
  #dtideRates .rtSeasonHd{display:flex;gap:8px;align-items:baseline;margin:0 0 8px;font-size:12px;color:#ead9b9;flex-wrap:wrap}
  #dtideRates .rtSeasonHd em{font-style:normal;font-size:10px;color:#d9a441;border:1px solid rgba(217,164,65,.35);border-radius:999px;padding:1px 7px}
  #dtideRates .rtSeasonHd em.none{color:#8fa0b5;border-color:rgba(148,163,184,.25)}
  #dtideRates .rtSeasonHd span{color:#8fa0b5;font-size:10px}
  #dtideRates .rtGroups{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px 16px}
  #dtideRates .rtGroup h4{margin:0 0 5px;font-size:10px;color:#8fa0b5;font-weight:600;letter-spacing:.3px}
  #dtideRates .rtGears{display:flex;flex-wrap:wrap;gap:5px}
  #dtideRates .rtGear{display:flex;align-items:center;gap:5px;padding:3px 7px;border:1px solid rgba(148,163,184,.16);border-radius:8px;background:#111c27;font-size:10px;color:#cfdae6;max-width:100%}
  #dtideRates .rtGear img{width:18px;height:18px;border-radius:4px;object-fit:contain;background:#0b131c;flex:0 0 auto}
  #dtideRates .rtGear b{font-weight:500;overflow:hidden;text-overflow:ellipsis;max-width:130px}
  #dtideRates .rtGear small{color:#8fa0b5;font-size:9px;flex:0 0 auto}
  #dtideRates .rtCombos{display:flex;flex-wrap:wrap;gap:6px}
  #dtideRates .rtCombo{padding:4px 6px;border:1px solid rgba(148,163,184,.16);border-radius:8px;background:#111c27}
  #dtideRates .rtComboAv{display:flex;gap:2px}
  #dtideRates .rtComboAv img{width:24px;height:24px;border-radius:50%;object-fit:cover;background:#182430}
  #dtideRates .rtCombo small{display:block;margin-top:2px;font-size:9px;color:#8fa0b5;text-align:center}
  #dtideRates .rtMore{margin:10px 0 0;padding:7px 12px;border:1px solid rgba(148,163,184,.22);border-radius:8px;background:#111c27;color:#cfdae6;font-size:11px;cursor:pointer}
  #dtideRates .rtFoot{margin:8px 0 0;color:#8fa0b5;font-size:10px}`;
  document.head.appendChild(s);
}
function load(kind){
  if(state.data[kind])return Promise.resolve(state.data[kind]);
  if(state.loading[kind])return state.loading[kind];
  state.loading[kind]=fetch(URLS[kind],{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{
    state.loading[kind]=null;state.data[kind]=d;state.error[kind]=!d;return d;
  });
  return state.loading[kind];
}
function rowsOf(kind){
  const d=state.data[kind];if(!d)return [];
  const totalTeams=d.seasons.reduce((a,s)=>a+(s.teams||0),0);
  const q=state.q.trim().toLowerCase();
  const rows=[];
  for(const r of d.rows){
    const tot=r.n.reduce((a,b)=>a+b,0);
    if(!tot)continue;
    const it=kind==='aw'?d.chars[r.i]:d.wheels[r.i];
    if(!it)continue;
    const name=zh()?(it[2]||it[1]):(it[1]||it[2]);
    if(q&&!`${it[1]||''} ${it[2]||''}`.toLowerCase().includes(q))continue;
    rows.push({r,it,tot,rate:pct(tot,totalTeams),totalTeams});
  }
  const key=state.sort;
  const val=x=>{
    if(key==='total')return x.rate;
    const i=Number(key.slice(1));
    const s=d.seasons[i];
    return s&&s.teams?pct(x.r.n[i]||0,s.teams):-1;
  };
  rows.sort((a,b)=>{const d2=(val(a)-val(b))*state.dir;return d2||(b.rate-a.rate)});
  return rows;
}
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
function detailHtml(kind,row){
  const d=state.data[kind];
  const chars=d.chars||[],wheels=d.wheels||[],covs=d.covs||[],tokens=d.tokens||[],creas=d.creas||[];
  const parts=[];
  d.seasons.forEach((s,i)=>{
    const n=row.r.n[i]||0;
    if(!n)return;
    const det=row.r.d[i]||{};
    const ringTxt=zh()?s.ringZh:s.ringEn;
    const head=`<div class="rtSeasonHd"><b>${esc(zh()?s.zh:s.en)}</b><em class="${s.ring?'':'none'}">${esc(ringTxt)}</em><span>${n} ${ui('次出场','lineups')} · ${pct(n,s.teams).toFixed(1)}%</span></div>`;
    const groups=[];
    if(kind==='aw'){
      groups.push(`<div class="rtGroup"><h4>${ui('配队 Top 10','Top 10 lineups')}</h4><div class="rtCombos">${comboList(det.a,chars,n)}</div></div>`);
      groups.push(`<div class="rtGroup"><h4>${ui('命轮 Top 10','Top 10 wheels')}</h4><div class="rtGears">${gearList(det.w,wheels,n)}</div></div>`);
      groups.push(`<div class="rtGroup"><h4>${ui('密契 Top 10','Top 10 covenants')}</h4><div class="rtGears">${gearList(det.c,covs,n)}</div></div>`);
      groups.push(`<div class="rtGroup"><h4>${ui('钥令 Top 10','Top 10 posse')}</h4><div class="rtGears">${gearList(det.t,tokens,n)}</div></div>`);
      groups.push(`<div class="rtGroup"><h4>${ui('造物 Top 10','Top 10 creations')}</h4><div class="rtGears">${gearList(det.r,creas,n)}</div></div>`);
    }else{
      groups.push(`<div class="rtGroup"><h4>${ui('携带角色 Top 10','Top 10 carriers')}</h4><div class="rtGears">${gearList(det.a,chars,n)}</div></div>`);
      groups.push(`<div class="rtGroup"><h4>${ui('同队命轮 Top 10','Top 10 team wheels')}</h4><div class="rtGears">${gearList(det.w,wheels,n)}</div></div>`);
      groups.push(`<div class="rtGroup"><h4>${ui('密契 Top 10','Top 10 covenants')}</h4><div class="rtGears">${gearList(det.c,covs,n)}</div></div>`);
      groups.push(`<div class="rtGroup"><h4>${ui('钥令 Top 10','Top 10 posse')}</h4><div class="rtGears">${gearList(det.t,tokens,n)}</div></div>`);
      groups.push(`<div class="rtGroup"><h4>${ui('造物 Top 10','Top 10 creations')}</h4><div class="rtGears">${gearList(det.r,creas,n)}</div></div>`);
    }
    parts.push(`<div class="rtSeason">${head}<div class="rtGroups">${groups.join('')}</div></div>`);
  });
  return parts.join('')||`<div class="rtNote">${ui('该对象暂无明细。','No breakdown available.')}</div>`;
}
function render(){
  const host=$('dtideRates');if(!host||!state.kind)return;
  const kind=state.kind,d=state.data[kind];
  if(!d){host.innerHTML=`<div class="dtideEmpty">${state.error[kind]?ui('数据读取失败，请稍后刷新重试。','Failed to load the data, please refresh and retry.'):ui('正在读取…','Loading…')}</div>`;return}
  const S=d.seasons,rows=rowsOf(kind),shown=rows.slice(0,state.limit);
  const arrow=k=>k===state.sort?(state.dir>0?' ↑':' ↓'):' ↕';
  const head=`<tr><th>#</th><th class="rtNameTh">${ui(kind==='aw'?'角色':'命轮','Name')}</th>${S.map((s,i)=>`<th class="rtSeasonTh"><button type="button" class="rtSort" data-rt-sort="s${i}" title="${esc(ui('按该期出场率排序','Sort by this season'))}">${esc(ui('第'+s.id+'期','S'+s.id))}${arrow('s'+i)}</button><small>${esc(zh()?s.ringZh:s.ringEn)}</small></th>`).join('')}<th class="rtTotalTh"><button type="button" class="rtSort" data-rt-sort="total">${ui('合计','Total')}${arrow('total')}</button></th><th class="rtDistTh">${ui(kind==='aw'?'启灵分布':'叠位分布','Distribution')}</th></tr>`;
  const body=shown.map((x,i)=>{
    const open=state.open.has(`${kind}:${x.r.i}`);
    const cells=S.map((s,si)=>{
      const n=x.r.n[si]||0;
      if(!n)return `<td class="rtCell none">—</td>`;
      const rk=x.r.p[si];
      return `<td class="rtCell${state.sort==='s'+si?' hl':''}"><b>${rk?'#'+rk:''}</b><small>${pct(n,s.teams).toFixed(1)}%</small></td>`;
    }).join('');
    const img=x.it[3]?`<img class="${kind==='aw'?'':'rtSq'}" src="${esc(x.it[3])}" loading="lazy" alt="" onerror="this.style.display='none'">`:'';
    const tr=`<tr class="rtRow${open?' open':''}" data-rt-key="${kind}:${x.r.i}"><td>${i+1}</td><td class="rtNameTd"><div class="rtName">${img}<span><b>${esc(zh()?(x.it[2]||x.it[1]):(x.it[1]||x.it[2]))}</b><small>${esc(zh()?(x.it[1]||''):(x.it[2]||''))}</small></span></div></td>${cells}<td class="rtCell rtTotalTd"><b>${x.rate.toFixed(1)}%</b><small>${x.tot} ${ui('次','×')}</small></td><td class="rtDistTd">${distBar(x.r.e,kind)}</td></tr>`;
    const detail=open?`<tr class="rtDetail"><td colspan="${S.length+4}">${detailHtml(kind,x)}</td></tr>`:'';
    return tr+detail;
  }).join('');
  const totalTeams=S.reduce((a,s)=>a+(s.teams||0),0);
  const note=kind==='aw'
    ?ui(`汇总第 ${S[0].id}–${S[S.length-1].id} 期共 ${S.length} 期融灾的配队明细（最多取最近 10 期）。出场率 = 该期出现该角色的配队行数 ÷ 该期配队行数；同一玩家同一关卡同一队伍只计一次。合计列按各期配队行数加权。点表头可按任一期排序，点行展开逐期 Top 10。`,
        `Lineup breakdown of seasons ${S[0].id}–${S[S.length-1].id} (${S.length} seasons, at most the latest ten). Appearance rate = lineups containing the Awakener ÷ lineups of that season, de-duplicated per player, wave and team. The total column is weighted by each season's lineups. Click a header to sort by a season, click a row for the per-season Top 10.`)
    :ui(`汇总第 ${S[0].id}–${S[S.length-1].id} 期共 ${S.length} 期融灾的命轮携带明细（最多取最近 10 期）。出场率 = 该期出现该命轮的配队行数 ÷ 该期配队行数。点表头可按任一期排序，点行展开逐期 Top 10。`,
        `Wheel usage across seasons ${S[0].id}–${S[S.length-1].id} (${S.length} seasons, at most the latest ten). Appearance rate = lineups carrying the wheel ÷ lineups of that season. Click a header to sort by a season, click a row for the per-season Top 10.`);
  const scope=kind==='aw'
    ?ui('展开明细已剔除各禁区初始造物、锈蚀钥匙、赛季戒指，以及除该角色自己以外的维度影像。','The breakdown drops each zone’s starting creations, the Rusted Key, the season rings and every other Awakener’s Dimensional Image.')
    :ui('展开明细已剔除各禁区初始造物、锈蚀钥匙、赛季戒指与全部维度影像。','The breakdown drops each zone’s starting creations, the Rusted Key, the season rings and all Dimensional Images.');
  host.innerHTML=`<div class="rtWrap"><div class="rtNote">${note}</div>
    <div class="rtBar"><label>${ui('搜索','Search')}<input type="search" class="rtInp" data-rt-q value="${esc(state.q)}" placeholder="${esc(ui(kind==='aw'?'中文名 / 英文名':'中文名 / 英文名','Chinese / English name'))}"></label></div>
    <div class="rtScroll"><table><thead>${head}</thead><tbody>${body||`<tr><td colspan="${S.length+4}">${ui('没有符合条件的记录','No rows match')}</td></tr>`}</tbody></table></div>
    ${rows.length>shown.length?`<button type="button" class="rtMore" data-rt-more>${ui('显示更多','Show more')}（${shown.length}/${rows.length}）</button>`:`<div class="rtFoot">${ui('共','Total')} ${rows.length} ${ui('条','rows')} · ${ui('配队行合计','lineups')} ${totalTeams.toLocaleString('en-US')}</div>`}
    <div class="rtFoot">${scope}</div></div>`;
  const focus=host.querySelector('[data-rt-q]');
  if(state.keepFocus){state.keepFocus=false;if(focus){focus.focus();const l=focus.value.length;focus.setSelectionRange(l,l)}}
}
let savedTitle=null;
const titleOf=()=>state.kind?ui(TITLE[state.kind][0],TITLE[state.kind][1]):'';
const HIDE=['#dtideMatrix','#dtideTableDownload','.dtideCreationFilter','#dtideRatioLegend'];
function apply(){
  const on=!!state.kind;
  document.querySelectorAll('.dtideLeaderboardTab').forEach(x=>{
    const mine=x.getAttribute('data-dtide-rates-tab');
    if(mine)x.setAttribute('aria-selected',String(on&&mine===state.kind));
    else if(on)x.setAttribute('aria-selected','false');
  });
  for(const sel of HIDE){const el=document.querySelector(sel);if(el)el.style.display=on?'none':''}
  for(const id of ['dtideLowspec','dtideBattle','dtideRecent']){const el=$(id);if(el&&on)el.hidden=true}
  const title=$('dtideMatrixTitle');
  if(title){if(on){if(savedTitle==null&&title.textContent!==titleOf())savedTitle=title.textContent;title.textContent=titleOf()}else if(savedTitle!=null){title.textContent=savedTitle;savedTitle=null}}
  const host=$('dtideRates');if(host)host.hidden=!on;
}
async function activate(kind){
  if(!$('dtideBattle')?.hidden)document.querySelector('[data-dtide-entity="character"]')?.click();
  state.kind=kind;state.sort='total';state.dir=-1;state.q='';state.open=new Set();state.limit=60;
  apply();
  const host=$('dtideRates');if(host)host.innerHTML=`<div class="dtideEmpty">${ui('正在读取…','Loading…')}</div>`;
  await load(kind);
  if(state.kind===kind)render();
}
function deactivate(tab){
  if(!state.kind)return;
  state.kind=null;apply();
  $('dtideEntityType')?.dispatchEvent(new Event('change',{bubbles:true}));
  if(tab&&tab.classList.contains('dtideLeaderboardTab'))tab.setAttribute('aria-selected','true');
}
let titleWatch=null;
function watchTitle(){
  const title=$('dtideMatrixTitle');if(!title||titleWatch)return;
  titleWatch=new MutationObserver(()=>{if(state.kind&&title.textContent!==titleOf()){savedTitle=null;title.textContent=titleOf()}});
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
  if(state.kind&&t.closest('[data-dtide-entity],[data-dtide-battle-tab],[data-dtide-lowspec-tab],[data-dtide-recent-tab]')){deactivate(t.closest('.dtideLeaderboardTab'));return}
  const host=$('dtideRates');if(!host||!host.contains(t))return;
  const so=t.closest('[data-rt-sort]');
  if(so){const k=so.dataset.rtSort;if(state.sort===k)state.dir=-state.dir;else{state.sort=k;state.dir=-1}state.limit=60;render();return}
  const row=t.closest('tr[data-rt-key]');
  if(row){const k=row.dataset.rtKey;if(state.open.has(k))state.open.delete(k);else state.open.add(k);render();return}
  if(t.closest('[data-rt-more]')){state.limit+=60;render()}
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
