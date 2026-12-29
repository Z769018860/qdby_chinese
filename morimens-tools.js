function setupMorimensCgSlideshow(){
  const layers=[document.getElementById("morimensCgA"),document.getElementById("morimensCgB")];
  if(layers.some(layer=>!layer))return;
  const images=Array.from({length:10},(_,index)=>`assets/morimens/cg/cg-${String(index+1).padStart(2,"0")}.webp`);
  let index=Math.abs(new Date().getDate()-1)%images.length,active=0,timer=null;
  layers[0].style.backgroundImage=`url("${images[index]}")`;
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(showNext,12000)};
  const showNext=()=>{
    if(document.hidden){schedule();return}
    const nextIndex=(index+1)%images.length,nextLayer=layers[1-active],preload=new Image();
    preload.onload=()=>{nextLayer.style.backgroundImage=`url("${images[nextIndex]}")`;requestAnimationFrame(()=>{nextLayer.classList.add("isActive");layers[active].classList.remove("isActive");active=1-active;index=nextIndex;schedule()})};
    preload.onerror=schedule;preload.src=images[nextIndex];
  };
  if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)schedule();
}
setupMorimensCgSlideshow();

function setupMorimensMascotToggle(){
  const button=document.getElementById("morimensMascotToggle"),image=document.getElementById("morimensMascot");
  if(!button||!image)return;
  const characters=[
    {zh:"杜勒赛因",en:"Doresain",src:"images/杜勒赛因-防御.webp?v=20261229.1"},
    {zh:"卡拉布",en:"Caraboo",src:"images/卡拉布-技能2.webp?v=20261229.1"}
  ];
  let index=image.src.includes("卡拉布")?1:0;
  const isEn=()=>localStorage.getItem("morimens.language")==="en";
  const refreshText=()=>{
    const current=characters[index],next=characters[1-index];
    image.alt=isEn()?current.en:current.zh;
    button.setAttribute("aria-label",isEn()?("Switch to "+next.en):("切换为"+next.zh));
  };
  const preloadMascots=()=>{if(window.matchMedia('(max-width: 820px)').matches||navigator.connection?.saveData)return;for(const character of characters){const preload=new Image();preload.src=character.src}};   // phones fetch the second mascot (650 KB) only when it is clicked
  if(document.readyState==='complete')(window.requestIdleCallback||setTimeout)(preloadMascots);else window.addEventListener('load',()=>(window.requestIdleCallback||setTimeout)(preloadMascots),{once:true});
  button.addEventListener("click",()=>{
    index=1-index;const current=characters[index];
    button.classList.remove("isSwapping");void button.offsetWidth;button.classList.add("isSwapping");
    image.src=current.src;refreshText();
    setTimeout(()=>button.classList.remove("isSwapping"),450);
  });
  window.addEventListener("morimens-language-change",refreshText);
  refreshText();
}
setupMorimensMascotToggle();

function setupMorimensReplayShell(){
  const tabs=document.getElementById('morimensTabs');
  if(!tabs)return;
  const isEn=()=>localStorage.getItem('morimens.language')==='en';
  const ui=(zh,en)=>isEn()?en:zh;
  if(!document.getElementById('morimensReplayShellStyle')){
  const style=document.createElement('style');style.id='morimensReplayShellStyle';style.textContent=`
      .mrReplayShellDemo{display:inline-flex;margin-left:5px;padding:1px 5px;border:1px solid rgba(213,177,118,.32);border-radius:999px;color:#e2c797;font-size:8px;line-height:1.2;vertical-align:1px}
      .mrReplayShell{display:grid;gap:12px}.mrReplayShellIntro{padding:18px;border:1px solid rgba(148,163,184,.14);border-radius:14px;background:linear-gradient(145deg,rgba(20,28,41,.56),rgba(9,15,24,.52))}.mrReplayShellIntro h2{margin:0;color:#ead9b9;font-size:20px}.mrReplayShellIntro p{margin:7px 0 0;color:#8b99ac;font-size:12px;line-height:1.7}
      .mrReplayShellSkeleton{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.mrReplayShellSkeleton i{display:block;height:92px;border:1px solid rgba(148,163,184,.1);border-radius:12px;background:linear-gradient(100deg,rgba(255,255,255,.025) 20%,rgba(255,255,255,.07) 38%,rgba(255,255,255,.025) 56%);background-size:220% 100%;animation:mrReplayShellPulse 1.35s linear infinite}.mrReplayShellState{display:flex;align-items:center;gap:8px;color:#78879a;font-size:11px}.mrReplayShellState:before{content:'';width:7px;height:7px;border-radius:50%;background:#d2ad6c;box-shadow:0 0 10px rgba(210,173,108,.35)}
      @keyframes mrReplayShellPulse{to{background-position:-220% 0}}@media(max-width:700px){.mrReplayShellSkeleton{grid-template-columns:1fr}.mrReplayShellSkeleton i{height:64px}}@media(prefers-reduced-motion:reduce){.mrReplayShellSkeleton i{animation:none}}
    `;document.head.appendChild(style);
  }
  if(document.getElementById('morimensReplayPanel')?.querySelector('.mr2'))return;
  let tab=document.getElementById('morimensReplayTab');
  if(!tab){
    tab=document.createElement('button');tab.className='morimensTab';tab.id='morimensReplayTab';tab.setAttribute('role','tab');tab.setAttribute('aria-selected','false');tab.setAttribute('aria-controls','morimensReplayPanel');
    const anchor=document.getElementById('morimensZonesTab')||document.getElementById('morimensDtideTab');anchor?.insertAdjacentElement('afterend',tab)||tabs.appendChild(tab);
  }
  tab.innerHTML=`${ui('战斗回放复盘','Replay Review')}<span class="mrReplayShellDemo">demo</span>`;
  let panel=document.getElementById('morimensReplayPanel');
  if(!panel){panel=document.createElement('div');panel.id='morimensReplayPanel';panel.setAttribute('role','tabpanel');panel.hidden=true;tabs.insertAdjacentElement('afterend',panel);}
  panel.innerHTML=`<section class="panel"><div class="mrReplayShell"><div class="mrReplayShellIntro"><h2>${ui('战斗回放复盘','Battle Replay Review')}</h2><p>${ui('复盘标签已就绪。回放解析模块正在异步加载；加载完成后可直接输入 battleUuid 或完整回放码。','The replay tab is ready. The decoder is loading asynchronously; once ready you can enter a battleUuid or full replay code.')}</p></div><div class="mrReplayShellSkeleton"><i></i><i></i><i></i></div><div class="mrReplayShellState">${ui('正在加载回放解码、评分与导出模块…','Loading replay decoder, scoring and export modules…')}</div></div></section>`;
  panel.dataset.replayShell='1';
  const activate=()=>{
    tabs.querySelectorAll('.morimensTab').forEach(item=>item.setAttribute('aria-selected',String(item===tab)));
    document.querySelectorAll('[role="tabpanel"]').forEach(item=>{if(item.closest('main,body'))item.hidden=item!==panel});
    panel.hidden=false;history.replaceState(null,'','#replay');
  };
  if(!tab.dataset.replayShellBound){
    tab.dataset.replayShellBound='1';
    tab.addEventListener('click',activate);
    tabs.addEventListener('click',event=>{const target=event.target.closest('.morimensTab');if(target&&target!==tab){panel.hidden=true;tab.setAttribute('aria-selected','false')}},true);
  }
  if(location.hash==='#replay'||window.MorimensInitialHash==='#replay')activate();
}

// the same data file is requested by several modules while the page boots (rank index, skeydb asset index ...): share one in-flight request and drop the copy a few seconds later
(()=>{if(window.__morimensFetchShare)return;window.__morimensFetchShare=true;const nativeFetch=window.fetch.bind(window),live=new Map();
  window.fetch=function(input,init){try{const method=String((init&&init.method)||(input&&input.method)||'GET').toUpperCase(),mode=(init&&init.cache)||(input&&input.cache)||'default';
    if(method!=='GET'||mode==='no-store'||mode==='reload')return nativeFetch(input,init);const url=new URL(typeof input==='string'?input:input.url,location.href);
    if(url.origin!==location.origin||!/\/data\/morimens\//.test(url.pathname)||/\.(b64|txt)$/.test(url.pathname))return nativeFetch(input,init);
    const key=url.pathname;let p=live.get(key);if(!p){p=nativeFetch(input,init);live.set(key,p);const drop=()=>setTimeout(()=>live.delete(key),4000);p.then(drop,()=>live.delete(key))}
    return p.then(r=>r.clone())}catch{return nativeFetch(input,init)}};
})();

/* 忘忘看报 · 标签懒加载：首页只显示标签卡片，点进标签后才按需加载该标签的模块与数据 */
(()=>{
  'use strict';
  const assetVersion="20261229.2";
  const $=id=>document.getElementById(id);
  const isEn=()=>{try{return localStorage.getItem('morimens.language')==='en'}catch{return false}};
  const ui=(zh,en)=>isEn()?en:zh;

  /* 首页标签卡片（顺序与标签栏一致；只展示标签与一句话说明，不加载任何标签内容） */
  const LANDING=[
    {tab:'dtide',zh:'融灾榜单',en:'D-Zone Leaderboard',descZh:'当期融灾 Top 2000 配队榜、低配榜、玩家近期排名、角色/命轮出场率与战斗数据。',descEn:'Current-season D-Zone Top 2000 lineups, low-investment board, recent players, appearance rates and battle stats.',tagsZh:['榜单','配队','出场率'],tagsEn:['Ranking','Lineups','Rates']},
    {tab:'zones',zh:'地图怪物总览',en:'Map & Monster Overview',descZh:'各期禁区地图、关卡怪物、行动意图与技能数值，以及客户端全部地图总览。',descEn:'Zone maps by season, monsters, intents and skill values, plus every map from the client data.',tagsZh:['地图','怪物'],tagsEn:['Maps','Monsters']},
    {tab:'replay',zh:'战斗回放复盘',en:'Replay Review',descZh:'输入 battleUuid 或完整回放码，在本地解码回放，查看时间线、配队与评分。',descEn:'Enter a battleUuid or replay code to decode a replay locally with timeline, lineup and scoring.',tagsZh:['回放','复盘'],tagsEn:['Replay','Review']},
    {tab:'mainhard',zh:'主线困难榜单',en:'Hard Main-story',descZh:'主线困难关卡的通关回放统计、速通榜与常用配队。',descEn:'Clear-replay statistics, speed ranks and common teams for hard main-story stages.',tagsZh:['主线','回放'],tagsEn:['Story','Clears']},
    {tab:'tier',zh:'自定义T表',en:'Custom Tier List',descZh:'唤醒体 / 命轮 / 造物 / 好感度戒指 / 密契等图片池，拖拽排出自己的 T 表并导出分享图。',descEn:'Drag awakeners, wheels, creations, affinity rings and covenants from the pool into your own tier list and export it.',tagsZh:['T表','分享'],tagsEn:['Tier list','Share']},
    {tab:'assist',zh:'互助助战列表',en:'Assist List',descZh:'玩家互助助战登记与查询，按赛季查看可借用的助战。',descEn:'Community assist registrations and lookups by season.',tagsZh:['互助','助战'],tagsEn:['Assist','Community']},
    {tab:'calc',zh:'伤害计算器',en:'Damage Calculator',descZh:'基于 SKeyDB 数据的技能 / 事件伤害计算，支持命轮、密契、启灵与专属状态。',descEn:'Skill and event damage calculator built on SKeyDB data, with wheels, covenants, enlightenment and signature states.',tagsZh:['计算器','配装'],tagsEn:['Calculator','Builds']},
    {tab:'summon',zh:'卡池活动复刻日历',en:'Banner & Rerun Calendar',descZh:'卡池、复刻与角色活动日历，含「银河闪耀时」逐日换池日程。',descEn:'Banners, reruns and character events, including the daily galaxy awaken schedule.',tagsZh:['卡池','日历'],tagsEn:['Banners','Calendar']},
    {tab:'fortune',zh:'每日签',en:'Daily Fortune',descZh:'每天随机一位唤醒体与命轮，生成今日运势、关键词与角色语录。',descEn:'A daily random awakener and wheel with fortune, keywords and a character quote.',tagsZh:['每日','运势'],tagsEn:['Daily','Fortune']},
    {tab:'love',zh:'爱的节奏榜',en:'Love Rhythm',descZh:'给喜欢的唤醒体点赞或点踩，按净分实时排序的社区热度榜。',descEn:'Vote up or down on awakeners; a community heat ranking by net score.',tagsZh:['社区','排行'],tagsEn:['Community','Ranking']},
    {tab:'catlog',zh:'校猫日志',en:"Schoolcat's Notes",descZh:'制作人 Mythag Cat 在官方 Discord 的发言归档，可筛选检索。',descEn:'Searchable archive of producer Mythag Cat’s posts from the official Discord.',tagsZh:['归档','校猫'],tagsEn:['Archive','Notes']},
    {tab:'box',zh:'定制配队推荐',en:'Custom Lineup',descZh:'截图识别或手动录入自己的 BOX，按融灾五区推荐阵容与目标分数。',descEn:'Read your roster from screenshots or enter it manually to get zone-by-zone D-Zone lineups and target scores.',tagsZh:['配队','识别'],tagsEn:['Lineups','OCR']},
    {tab:'xp',zh:'XP排名鉴定',en:'XP Rank Test',descZh:'从「夯」到「拉」排出你的《忘却前夜》XP，生成报告与分享长图。',descEn:'Rank your Morimens XP from top to bottom, with a report and shareable long image.',tagsZh:['XP','趣味'],tagsEn:['XP','Fun']},
    {tab:'growcalc',zh:'培养计算器',en:'Growth Calc',descZh:'算角色养成所需材料、体力与密券，含密契转录的概率计算。',descEn:'Calculate materials, stamina and tickets for growth, including covenant transcription odds.',tagsZh:['养成','材料'],tagsEn:['Growth','Materials']},
    {tab:'comments',zh:'留言板',en:'Guestbook',descZh:'守密人匿名留言板，交流游戏、榜单与网页建议。',descEn:'Anonymous guestbook for game talk, leaderboards and site feedback.',tagsZh:['留言','社区'],tagsEn:['Guestbook','Community']}
  ];
  const PANEL_OF={dtide:'morimensDtidePanel',zones:'morimensZonesPanel',mainhard:'morimensMainHardPanel',replay:'morimensReplayPanel',tier:'morimensTierPanel',assist:'morimensAssistPanel',calc:'morimensCalcPanel',summon:'morimensSummonPanel',fortune:'morimensFortunePanel',love:'morimensLovePanel',catlog:'morimensCatlogPanel',box:'morimensBoxPanel',xp:'morimensXpPanel',growcalc:'morimensGrowPanel',comments:'morimensCommentsPanel'};
  const TAB_NAMES=Object.keys(PANEL_OF);

  const modPromises=new Map();
  const modVersion=m=>m==='morimens-replay-review-v2'?'20261217.5':m==='morimens-xp'?'20261217.6':assetVersion;
  function preloadModules(list){
    for(const m of list){
      if(document.querySelector(`link[data-morimens-lazy="${m}"]`))continue;
      const l=document.createElement('link');l.rel='modulepreload';l.href=`./${m}.js?v=${modVersion(m)}`;l.dataset.morimensLazy=m;document.head.appendChild(l);
    }
  }
  function loadMod(m){
    const url=`./${m}.js?v=${modVersion(m)}`;
    if(!modPromises.has(m))modPromises.set(m,import(url));
    return modPromises.get(m);
  }
  async function loadMods(list){
    preloadModules(list);
    for(const m of list)await loadMod(m);
  }

  let legacyPromise=null;
  function ensureLegacyCalc(){
    if(legacyPromise)return legacyPromise;
    legacyPromise=(async()=>{
      const urls=["morimens-v03/part1.b64","morimens-v03/part2a.b64","morimens-v03/part2b.b64","morimens-v03/part3a.b64","morimens-v03/part3b.b64","morimens-v03/part4.b64","morimens-v03/part5a.b64","morimens-v03/part5b.b64","morimens-v03/part6.b64"];
      const legacyParts=Promise.all(urls.map(async u=>{
        const r=await fetch(u,{cache:"force-cache"});
        if(!r.ok)throw new Error(`${u}: HTTP ${r.status}`);
        return (await r.text()).replace(/\s+/g,"");
      }));
      const parts=await legacyParts;
      const binary=atob(parts.join(""));
      const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
      let code=new TextDecoder("utf-8").decode(bytes);
      window.MorimensFortuneDataOwner="skeydb";
      code=code
        .replace(
          /  const fortune=document\.querySelector\('\.fortuneCard'\);if\(fortune\)fortune\.innerHTML=`[\s\S]*?`;\n}/,
          "}"
        )
        .replace(
          '$(`fortuneBtn`).addEventListener("click",()=>renderFortune(false));$(`rerollBtn`).addEventListener("click",()=>renderFortune(true))',
          ''
        )
        .replace(
          /function renderFortuneProfile\([\s\S]*?\n(?=function bind\()/,
          ''
        )
        .replace(
          "if(rerollSalt===0)renderFortune(false)",
          "if(rerollSalt===0&&!window.MorimensFortuneDataOwner)renderFortune(false)"
        )
        .replace(
          "calculate();renderFortune(false);loadCategoryOptions",
          "calculate();if(!window.MorimensFortuneDataOwner)renderFortune(false);loadCategoryOptions"
        )
        .replace(
          /async function init\(\)\{upgradeUI\(\);populateCharacters\(\);bind\(\);loadCharacter\(\);calculate\(\);[\s\S]*?await loadCharacterRoster\(\)\}\s*init\(\);/,
          "async function init(){upgradeUI()}\ninit();"
        );
      (0,eval)(code);
    })();
    return legacyPromise;
  }

  function waitDataReady(timeout=9000){
    if(window.MorimensData?.db?.records?.length)return Promise.resolve(true);
    return new Promise(resolve=>{
      let done=false;
      const finish=value=>{if(done)return;done=true;clearTimeout(timer);window.removeEventListener('morimens-data-ready',on);resolve(value)};
      const on=()=>finish(true);
      const timer=setTimeout(()=>finish(!!window.MorimensData?.db?.records?.length),timeout);
      window.addEventListener('morimens-data-ready',on);
    });
  }
  function bindDtideSeasonSwitch(){
    const seasonSelect=$('dtideSeason');
    if(!seasonSelect)return;
    const switchRenderer=()=>{const useDetailed=seasonSelect.value==='legacy-high-difficulty';if(useDetailed)delete window.MorimensDtideRenderer;else window.MorimensDtideRenderer='legacy'};
    if(seasonSelect.dataset.morimensSwitchBound!=='1'){
      seasonSelect.dataset.morimensSwitchBound='1';
      seasonSelect.addEventListener('change',()=>{
        const before=seasonSelect.value;
        switchRenderer();
        if(before==='legacy-high-difficulty')window.dispatchEvent(new CustomEvent('morimens-dtide-renderer-change'));
      });
    }
    switchRenderer();
  }

  const TAB_LOADERS={
    async dtide(){
      await loadMods(['morimens-dtide-loader','morimens-dtide-battle','morimens-dtide-battle-ui','morimens-map-overview','morimens-dtide-zones','morimens-data','morimens-skeydb','morimens-term-270','morimens-dtide-usage','morimens-dtide-lowspec','morimens-dtide-recent','morimens-dtide-rates','morimens-dtide-team-ui','morimens-dtide-progression-fix']);
      bindDtideSeasonSwitch();
    },
    async zones(){await loadMods(['morimens-map-overview','morimens-dtide-zones'])},
    async mainhard(){await loadMods(['morimens-main-hard'])},
    async replay(){
      preloadModules(['morimens-replay-scoring','morimens-replay-timeline','morimens-replay-score-enhancer','morimens-replay-export-v2','morimens-replay-review-v2']);
      await loadMod('morimens-replay-scoring');
      await loadMod('morimens-replay-timeline');
      await loadMod('morimens-replay-score-enhancer');
      await loadMod('morimens-replay-export-v2');
    },
    async tier(){await loadMods(['morimens-term-270','morimens-map-overview','morimens-dtide-zones','morimens-tierlist'])},
    async assist(){
      preloadModules(['morimens-data','morimens-skeydb','morimens-dtide-loader','morimens-assist-list']);
      await loadMod('morimens-data');
      const skeydb=loadMod('morimens-skeydb');
      await waitDataReady();
      await skeydb;
      await loadMod('morimens-dtide-loader');
      await loadMod('morimens-assist-list');
    },
    async calc(){
      const list=['morimens-data','morimens-skeydb','morimens-term-270','morimens-calculator-formulas','morimens-calculator-skeydb','morimens-calculator-stats','morimens-calculator-realms','morimens-calculator-combat','morimens-calculator-export'];
      preloadModules(list);
      await ensureLegacyCalc();
      for(const m of list)await loadMod(m);
    },
    async summon(){await loadMods(['morimens-summon-calendar','morimens-awaken-calendar'])},
    async fortune(){
      preloadModules(['morimens-fortune','morimens-data','morimens-skeydb']);
      await loadMod('morimens-fortune');
      await loadMod('morimens-data');
      const skeydb=loadMod('morimens-skeydb');
      /* skeydb 若早在其它标签载入过，不会再次派发 morimens-data-ready：此时点一次按钮让它重渲染；首次载入时 boot() 自己会 renderToday() */
      if(window.MorimensData?.db?.records?.length){const btn=$('fortuneBtn');if(btn)setTimeout(()=>btn.click(),0)}
      await skeydb;
    },
    async love(){await loadMods(['morimens-data','morimens-skeydb','morimens-love-ranking'])},
    async catlog(){await loadMods(['morimens-catlog'])},
    async box(){await loadMods(['morimens-data','morimens-skeydb','morimens-dtide-loader','morimens-box-ocr','morimens-box'])},
    async xp(){await loadMods(['morimens-xp'])},
    async growcalc(){await loadMods(['morimens-growcalc'])},
    async comments(){}
  };

  const tabPromises=Object.create(null);
  function ensureTab(name){
    const key=name==='awaken'?'summon':name;
    if(!TAB_LOADERS[key])return Promise.resolve();
    if(tabPromises[key])return tabPromises[key];
    tabPromises[key]=(async()=>{
      try{await TAB_LOADERS[key]()}
      catch(err){
        tabPromises[key]=null;
        console.error('Morimens tab failed to load:',key,err);
        const panel=PANEL_OF[key]&&$(PANEL_OF[key]);
        if(panel)panel.insertAdjacentHTML('afterbegin',`<p class="morimensTabLoadError" style="margin:12px 4px;color:#f0a7a7;font-size:12px">${ui('这个标签载入失败，请检查网络后重试。','This tab failed to load. Check your connection and try again.')}</p>`);
      }
    })();
    return tabPromises[key];
  }

  function landingEl(){return $('morimensLanding')}
  function tabBarEl(){return $('morimensTabs')}
  let loveWarmQueued=false;
  function warmLoveTab(){
    /* 用户进入标签视图后，空闲时预载「爱的节奏榜」并预取票数：落地页仍然什么都不预加载 */
    if(loveWarmQueued)return;loveWarmQueued=true;
    const run=()=>{ensureTab('love').catch(()=>{})};
    if('requestIdleCallback' in window)requestIdleCallback(run,{timeout:6000});else setTimeout(run,4000);
  }
  function showTabView(){
    const landing=landingEl(),tabs=tabBarEl();
    if(landing)landing.hidden=true;
    if(tabs)tabs.hidden=false;
    warmLoveTab();
  }
  function showLanding(){
    const landing=landingEl(),tabs=tabBarEl(),main=document.querySelector('main.wrap');
    if(!landing||!tabs)return;
    if(main)main.querySelectorAll('[role="tabpanel"]').forEach(p=>{p.hidden=true});
    tabs.querySelectorAll('.morimensTab').forEach(b=>b.setAttribute('aria-selected','false'));
    landing.hidden=false;tabs.hidden=true;
    if(!document.querySelector('.morimensModal:not([hidden])')){try{history.replaceState(null,'',location.pathname+location.search)}catch(_){}}
  }
  function buildLanding(){
    const host=landingEl();if(!host)return;
    const cards=LANDING.map(it=>{
      const title=ui(it.zh,it.en),desc=ui(it.descZh,it.descEn),tags=isEn()?it.tagsEn:it.tagsZh;
      return `<button type="button" class="mlCard" data-tab="${it.tab}"><span class="mlCardTop"><b class="mlCardTitle">${title}</b><span class="mlCardArrow">${ui('进入','Open')} →</span></span><span class="mlCardDesc">${desc}</span><span class="mlCardTags">${tags.map(t=>`<span class="mlTag">${t}</span>`).join('')}</span></button>`;
    }).join('');
    host.innerHTML=`<div class="mlHead"><div><p class="eyebrow">MORIMENS WEEKLY · TOOLBOX</p><h2>${ui('选择一个标签开始','Choose a tab to start')}</h2><p class="mlLead">${ui('首页只展示标签，不预先加载榜单与数据；点进对应标签后才会载入该标签所需的内容，其余标签保持未加载。','The home page only lists the tabs without loading any leaderboard or data. Content for a tab is loaded only after you open it, and other tabs stay unloaded.')}</p></div></div><div class="mlGrid">${cards}</div>`;
    if(!host.dataset.morimensLandingBound){
      host.dataset.morimensLandingBound='1';
      host.addEventListener('click',e=>{
        const card=e.target.closest('[data-tab]');if(!card)return;
        const name=card.dataset.tab;
        showTabView();
        if(window.MorimensTabs?.activate)window.MorimensTabs.activate(name);
        const tabs=tabBarEl();
        /* 滚到标签栏时给它留出顶部固定操作栏（右上角模块）的高度，避免标签栏贴顶后被操作栏遮住 */
        if(tabs)requestAnimationFrame(()=>{try{const offset=window.innerWidth<=700?104:78;window.scrollTo({top:Math.max(0,tabs.getBoundingClientRect().top+window.scrollY-offset),behavior:'smooth'})}catch(_){}});
      });
    }
  }
  function ensureHomeButton(){
    const tabs=tabBarEl();if(!tabs||$('morimensHomeTab'))return;
    const btn=document.createElement('button');
    btn.type='button';btn.className='morimensTab morimensHomeTab';btn.id='morimensHomeTab';
    btn.textContent=ui('← 全部标签','← All tabs');
    btn.addEventListener('click',()=>showLanding());
    tabs.insertBefore(btn,tabs.firstChild);
  }
  function refreshStaticUiText(){
    buildLanding();
    const home=$('morimensHomeTab');if(home)home.textContent=ui('← 全部标签','← All tabs');
  }

  // hooks must exist before dtide boots (it may activate an initial deep-link tab at DOMContentLoaded)
  window.MorimensEnsureTab=ensureTab;
  window.MorimensOnTabActivate=()=>showTabView();

  function domReady(){
    if(document.readyState==='loading')return new Promise(resolve=>document.addEventListener('DOMContentLoaded',()=>resolve(),{once:true}));
    return new Promise(resolve=>setTimeout(resolve,0));
  }
  async function waitFor(cond,timeout){
    const start=Date.now();
    while(!cond()){if(Date.now()-start>timeout)return false;await new Promise(r=>setTimeout(r,16))}
    return true;
  }

  (async()=>{
    try{
      /* 页签系统初始化时会把 hash 改写成 #<当前页签>，所以深链（#awaken 之类）必须在这里先记下来 */
      window.MorimensInitialHash=location.hash;
      window.MorimensDtideRenderer="legacy";

      // 首屏只载入标签外壳（dtide 负责标签栏、右上角操作栏与弹窗）与多语言；其余模块全部等点击标签后再载入
      const i18nReady=import(`./morimens-i18n.js?v=${assetVersion}`).catch(err=>console.error('i18n failed to load',err));
      /* 右上角生日日历属于固定顶栏模块：只定义 window.MorimensBirthdays，点开弹窗才请求 birthdays.json */
      import(`./morimens-birthday-calendar.js?v=${assetVersion}`).catch(err=>console.error('birthday calendar failed to load',err));
      await import(`./morimens-dtide.js?v=${assetVersion}`);
      await domReady();
      await waitFor(()=>!!$('morimensTabs')||!!$('morimensCalcPanel')||!!$('morimensFortunePanel'),3000);

      const standalone=document.body.dataset.morimensStandalone||'';
      if(standalone==='calc'||standalone==='fortune'){
        await i18nReady;
        await ensureTab(standalone);
        return;
      }

      buildLanding();
      ensureHomeButton();
      setupMorimensReplayShell();
      const initialRaw=String(window.MorimensInitialHash||location.hash||'').replace(/^#/,'');
      const initialName=initialRaw==='awaken'?'summon':initialRaw;
      if(TAB_NAMES.includes(initialName))showTabView();else showLanding();
      await i18nReady;
      window.addEventListener('morimens-language-change',()=>{refreshStaticUiText();window.dispatchEvent(new Event('resize'))});
      window.dispatchEvent(new Event('resize'));
    }catch(err){
      document.body.classList.remove("morimensBooting");
      console.error("Morimens loader failed",err);
      const box=document.createElement("div");
      box.style.cssText="position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;padding:12px 14px;border-radius:12px;background:#7f1d1d;color:#fff;font:14px/1.6 system-ui";
      box.textContent=localStorage.getItem("morimens.language")==="en"?"Morimens tools failed to load. Refresh the page or try again later.":"忘却前夜工具加载失败，请刷新页面或稍后再试。";
      document.body.appendChild(box);
    }
  })();
})();
