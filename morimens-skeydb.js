(()=>{
  const DATA_URL='data/morimens/skeydb/awakeners.json';
  const ZH_URL='data/morimens/huiji/zh-CN.json';
  const IDENTITY_URL='data/morimens/huiji/identity.zh-CN.json?v=20261127.1';
  const WHEEL_ZH_URL='data/morimens/huiji/wheels.zh-CN.json?v=20261005.1';
  // 客户端 2.7.0 的角色档案（AwakerConfig：生日/身高/体重/声优/画师/简介/特性/召唤语）
  const CLIENT_URL='data/morimens/client/2.7.0/awakeners.json';
  const USAGE_MANIFEST_URL='data/morimens/eremora/manifest.json';
  let db=null,zhDb=null,identityDb=null,wheelZhDb=null,wheelCatalog=[],wheelAssets=null,usageStats=null,current=null,quoteIndex=0,clientMap=null;
  const $=id=>document.getElementById(id);
  const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
  const todayKey=()=>new Date().toLocaleDateString('sv-SE');
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const language=()=>localStorage.getItem('morimens.language')||'zh-CN';
  const isZh=()=>language()==='zh-CN';
  const normalize=s=>String(s||'').toLowerCase().replace(/[“”"'「」『』·・:：\s_\-]/g,'').replace(/[^a-z0-9\u3400-\u9fff]/g,'');
  // 客户端身高/体重是英制（8'3'' / 70.5lbs）且 12 名角色体重是「？」；折算公制并把占位符当空值
  function metric(v,kind){
    if(!v)return '';
    const raw=String(v).trim();
    if(!raw||/[?？]/.test(raw))return '';
    if(kind==='height'){
      const parts=[...raw.matchAll(/(\d+)\s*'\s*([\d.]+)?\s*''?/g)].map(m=>Math.round((Number(m[1])*12+Number(m[2]||0))*2.54)).filter(x=>x>0);
      return parts.length?`${raw}（约 ${parts.join(' / ')} cm）`:raw;
    }
    const kg=[...raw.matchAll(/([\d.]+)\s*lbs?/gi)].map(m=>Math.round(Number(m[1])*0.4536)).filter(x=>x>0);
    return kg.length?`${raw}（约 ${kg.join(' / ')} kg）`:raw;
  }
  const realms={CHAOS:'混沌',AEQUOR:'深海',CARO:'血肉',ULTRA:'超维'};
  const realmIcons={CHAOS:'Hundun',AEQUOR:'Shenhai',CARO:'Xuerou',ULTRA:'Chaowei'};
  const realmMarks={CHAOS:'混',AEQUOR:'海',CARO:'血',ULTRA:'维'};
  const types={ASSAULT:'伤害型',WARDEN:'防御型',CHORUS:'辅助型'};
  // 2.7.0 起新增「本源」稀有度（SKeyDB 写作 Genesis），中文服叫本源
  const rarities={GENESIS:'本源'};
  const ASSET_VERSION='20261229.1';
  const ART_SLUG_GUARD={'awakener-0014':'doresain','awakener-0053':'winkle'};

  function identityFor(rec){return identityDb?.bySkeydbId?.[rec?.id]||null}
  function zhFor(rec){
    if(!rec)return null;
    const seed=identityFor(rec),live=zhDb?.bySkeydbId?.[rec.id];
    if(live&&normalize(live.englishName)===normalize(rec.name))return seed?{...seed,...live,profile:{...(seed.profile||{}),...(live.profile||{})},voiceLines:live.voiceLines?.length?live.voiceLines:(seed.voiceLines||seed.fallbackVoiceLines||[])}:live;
    if(live)console.warn('Ignored mismatched Morimens zh mapping',rec.id,rec.name,live.name,live.englishName);
    return seed;
  }
  function assetVersion(){return ASSET_VERSION}/* 图片内容稳定，固定版本号避免每日同步导致全量图片缓存失效；替换图片内容时手动更新 */
  function localSlugFor(rec){return String(ART_SLUG_GUARD[rec?.id]||rec?.assetSlug||'').split(/[\\/]/).pop().replace(/\.[^.]+$/,'').trim()}
  function assetFor(rec,kind){
    if(!rec)return '';
    const guarded=localSlugFor(rec);
    let raw='';
    if(guarded)raw=`assets/morimens/${kind==='card'?'cards':'portraits'}/${guarded}.webp`;
    else raw=rec.assets?.[kind]||rec.assets?.[kind==='card'?'portrait':'card']||'';
    if(!raw)return '';
    return `${raw}${raw.includes('?')?'&':'?'}v=${assetVersion()}`;
  }

  async function downloadFortune(){
    if(!current)throw new Error(isZh()?'请先生成今日签':'Generate the Daily Fortune first');
    const en=!isZh(),canvas=document.createElement('canvas'),width=900,pad=54;canvas.width=width;canvas.height=1080;
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error(en?'This browser does not support image export':'浏览器不支持图片导出');
    const gradient=ctx.createLinearGradient(0,0,width,canvas.height);gradient.addColorStop(0,'#172333');gradient.addColorStop(1,'#0b111b');ctx.fillStyle=gradient;ctx.fillRect(0,0,width,canvas.height);
    ctx.fillStyle='rgba(213,177,118,.12)';ctx.fillRect(0,0,width,8);ctx.fillStyle='#f1d69f';ctx.font='bold 30px system-ui,sans-serif';ctx.fillText(en?'Morimens Weekly · Daily Fortune':'忘忘看报 · 今日签',pad,65);
    ctx.fillStyle='#9eabba';ctx.font='18px system-ui,sans-serif';ctx.fillText($('fortuneDate')?.textContent||todayKey(),pad,101);
    const imageSrc=$('fortunePortrait')?.currentSrc||$('fortunePortrait')?.src||'';if(imageSrc&&!$('fortunePortrait')?.hidden){try{const img=new Image();img.crossOrigin='anonymous';img.src=imageSrc;await img.decode();ctx.save();ctx.globalAlpha=.42;ctx.drawImage(img,430,30,400,500);ctx.restore()}catch{}}
    ctx.fillStyle='#f5f8ff';ctx.font='bold 48px system-ui,sans-serif';ctx.fillText($('fortuneTitle')?.textContent||(en?'Today’s Awakener':'今日唤醒体'),pad,190);
    ctx.fillStyle='#e7cf9d';ctx.font='bold 24px system-ui,sans-serif';ctx.fillText($('fortuneLevel')?.textContent||(en?'Daily Fortune':'今日签'),pad,235);
    const lines=[$('fortuneText')?.textContent||'',$('fortuneQuote')?.innerText||'',(en?'Recommended: ':'今日宜：')+($('fortuneGood')?.textContent||'—'),(en?'Avoid: ':'今日忌：')+($('fortuneBad')?.textContent||'—'),(en?'Lucky Multiplier: ':'幸运乘区：')+($('fortuneStat')?.textContent||'—'),(en?'Keywords: ':'今日关键词：')+($('fortuneKeyword')?.textContent||'—')].filter(Boolean);let y=310;ctx.font='22px system-ui,sans-serif';for(const line of lines){const chars=String(line).split('');let buf='';for(const ch of chars){if(ctx.measureText(buf+ch).width>width-pad*2){ctx.fillText(buf,pad,y);y+=36;buf=''}buf+=ch}if(buf){ctx.fillText(buf,pad,y);y+=42}y+=10}
    ctx.textAlign='right';ctx.fillStyle='#b8c5d6';ctx.font='16px system-ui,sans-serif';ctx.fillText('https://qingdengbuyi.top/morimens-tools.html#dtide',width-pad,canvas.height-54);ctx.fillStyle='#f1d69f';ctx.font='bold 17px system-ui,sans-serif';ctx.fillText('copyright@青灯不弈',width-pad,canvas.height-25);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error(en?'Image generation failed':'图片生成失败');const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=(en?'daily-fortune-':'今日签-')+todayKey()+'.png';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function ensureUi(){
    const actions=document.querySelector('.fortuneActions');if(actions&&!$('skeydbQuoteBtn')){const b=document.createElement('button');b.id='skeydbQuoteBtn';b.type='button';b.className='ghostBtn';b.textContent=isZh()?'换一句角色台词':'Another Voice Line';b.addEventListener('click',()=>{if(!current)return;quoteIndex++;renderQuote(current)});actions.insertBefore(b,actions.lastElementChild)}const download=$('downloadFortuneBtn');if(download&&!download.dataset.bound){download.dataset.bound='1';download.addEventListener('click',async()=>{download.disabled=true;download.textContent=isZh()?'正在生成…':'Generating…';try{await downloadFortune()}catch(error){console.error('Daily Fortune export failed',error);alert(error.message)}finally{download.disabled=false;download.textContent=isZh()?'下载今日签':'Download Fortune'}})}
    const tags=document.querySelector('.heroTags');if(tags&&!$('skeydbStatus')){const s=document.createElement('span');s.className='tag';s.id='skeydbStatus';s.textContent=isZh()?'SKeyDB / Wiki：等待同步快照':'SKeyDB / Wiki: waiting for synchronized snapshot';tags.appendChild(s)}
    const sources=document.querySelector('.sourceList');if(sources&&!$('skeydbAttribution')){const note=document.createElement('div');note.id='skeydbAttribution';note.className='sourceItem';sources.appendChild(note)}
  }

  function allQuotes(rec){
    const zh=zhFor(rec);
    if(isZh()){
      // Wiki voice lines are preferred, but SKeyDB stores the source voice
      // archive under profile.voiceLines.  Keep both paths so a missing or
      // partially synced Wiki record never leaves the daily report empty.
      const wikiQuotes=zh?.voiceLines?.length?zh.voiceLines:(zh?.fallbackVoiceLines||[]);
      const skeydbQuotes=rec?.profile?.voiceLines||[];
      const q=wikiQuotes.length?wikiQuotes:skeydbQuotes;
      return q.filter(x=>x?.content).map(x=>({...x,title:x.title|| (isZh()?'角色语音':'Voice line')}));
    }
    return rec?.profile?.voiceLines?.filter(x=>x?.content).map(x=>({...x,title:x.title||'Voice line'}))||[];
  }
  function localizedProfile(rec){
    const zh=zhFor(rec),cl=clientFor(rec);
    if(isZh())return {name:zh?.name||rec.name,rarity:zh?.profile?.rarity||rarities[rec.rarity]||rec.rarity,realm:zh?.profile?.realm||realms[rec.realm]||rec.realm,type:zh?.profile?.type||types[rec.type]||rec.type,faction:zh?.profile?.faction||rec.faction,birthday:cl?.birthday||zh?.profile?.birthday||rec.profile?.birthday,voiceActor:zh?.profile?.voiceActor||rec.profile?.voiceActor||cl?.voice,height:metric(cl?.height,'height'),weight:metric(cl?.weight,'weight'),painter:cl?.painter,gender:cl?.gender,intro:cl?.intro,archive:cl?.profile,slogan:cl?.slogan,clientName:cl?.name};
    return {name:rec.name,rarity:rec.rarity,realm:rec.realm,type:rec.type,faction:rec.faction,birthday:rec.profile?.birthday||cl?.birthday,voiceActor:rec.profile?.voiceActor||cl?.voice,height:metric(cl?.height,'height'),weight:metric(cl?.weight,'weight'),painter:cl?.painter,gender:cl?.gender,intro:cl?.intro,archive:cl?.profile,slogan:cl?.slogan};
  }
  // 客户端档案按「资源编号（C06_AF → C06）/ 英文名 / 中文名」三种键对齐，避免只按列表顺序猜
  function buildClientMap(list){
    const m=new Map();
    for(const a of list||[]){
      const ing=String(a.ingameId||'').split('_')[0];
      if(ing)m.set('i:'+ing,a);
      if(a.en)m.set('e:'+normalize(a.en),a);
      if(a.name)m.set('n:'+normalize(a.name),a);
    }
    clientMap=m;
  }
  function clientFor(rec){
    if(!clientMap||!rec)return null;
    const zh=zhFor(rec),ing=String(zh?.ingameId||rec.ingameId||'').split('_')[0];
    return (ing&&clientMap.get('i:'+ing))||clientMap.get('e:'+normalize(rec.name))||(zh&&clientMap.get('n:'+normalize(zh.name)))||null;
  }
  function localizedEntity(kind,item){
    if(!item)return {name:''};
    if(kind==='awakener')return {...item,...localizedProfile(item),englishName:item.name};
    if(kind==='wheel'){
      const raw=String(item.name||item.englishName||item.label||''),row=wheelZhDb?.bySkeydbId?.[item.id]||wheelZhDb?.byEnglishName?.[raw]||wheelZhDb?.byAlias?.[raw]||wheelZhDb?.records?.find(x=>normalize(x.englishName)===normalize(raw));
      return {...item,name:isZh()?(row?.name||raw):(row?.englishName||raw),englishName:row?.englishName||raw,zhName:row?.name||null,localizationId:row?.skeydbId||null};
    }
    return {...item,name:String(item.name||item.label||item.id||'')};
  }
  function wheelFor(rec,random=false){
    if(!wheelCatalog.length)return null;
    // 命轮每日签独立抽取，不再按角色归属或界域筛选。
    const index=random?Math.floor(Math.random()*wheelCatalog.length):hash(`${todayKey()}-wheel`)%wheelCatalog.length;
    return wheelCatalog[index];
  }
  function canonicalWheel(wheel){
    if(!wheel)return null;
    const zh=wheelZhDb?.bySkeydbId?.[wheel.id],assetKey=wheel.assets?.icon,asset=assetKey&&wheelAssets?.assets?.[assetKey];
    // the icon must belong to this wheel; a missing Chinese name (very new wheel) only falls back to the English name instead of failing the whole card
    if(asset?.ownerId!==wheel.id||(zh&&zh.skeydbId!==wheel.id)){console.warn('Rejected unbound wheel metadata',wheel.id,zh?.skeydbId,asset?.ownerId);return null}
    return {...wheel,displayName:isZh()?(zh?.name||wheel.name):(zh?.englishName||wheel.name),englishName:zh?.englishName||wheel.name,assetId:asset.assetId};
  }
  function wheelArtFor(wheel){
    return wheel?.assetId?`assets/morimens/wheels/${wheel.assetId}.webp?v=${assetVersion()}`:'';
  }
  function usageFor(rec){
    // Current stats snapshots store the aggregate leaderboard scope in `all`.
    // Fall back to the former flat shape so historical snapshots remain valid.
    const scope=usageStats?.all&&Array.isArray(usageStats.all.characters)?usageStats.all:(usageStats||{});
    const rows=Array.isArray(scope?.characters)?scope.characters:[];
    const targetId=String(rec?.id||''),targetIngameId=String(rec?.ingameId||''),targetName=normalize(rec?.name);
    const aliases=(rec?.aliases||[]).map(normalize).filter(Boolean);
    const index=rows.findIndex(row=>{
      const rowId=String(row?.id||row?.key||''),rowIngameId=String(row?.ingameId||'');
      if(targetId&&rowId===targetId)return true;
      if(targetIngameId&&rowIngameId===targetIngameId)return true;
      const rowName=normalize(row?.name);
      return !!rowName&&(rowName===targetName||aliases.includes(rowName));
    });
    const sample=Number(scope?.teamCount||usageStats?.teamCount||0);
    if(index<0)return {season:usageStats?.seasonId||69,count:0,rate:0,rank:null,total:rows.length,sample};
    const row=rows[index],count=Number(row.count||0),precomputedRate=Number(row.teamRatePct);
    const rate=Number.isFinite(precomputedRate)?precomputedRate:(sample?count/sample*100:0);
    const explicitRank=Number(row.rank),rank=Number.isFinite(explicitRank)&&explicitRank>0?explicitRank:index+1;
    return {season:usageStats?.seasonId||69,count,rate,rank,total:rows.length,sample};
  }
  function renderQuote(rec){
    const q=allQuotes(rec),box=$('fortuneQuote');if(!box)return;
    if(!q.length){box.textContent=isZh()?'该角色暂未找到可用语音内容。':'No synchronized voice line is available for this character.';return}
    const item=q[((quoteIndex%q.length)+q.length)%q.length];box.innerHTML=`<strong>${escape(item.title||(isZh()?'角色语音':'Voice line'))}</strong><br>“${escape(item.content)}”`;
  }
  function renderSourceStatus(){
    const mapped=zhDb?.mapped??identityDb?.records?.length??0,voices=zhDb?.voiceRecords??0;
    if($('skeydbStatus'))$('skeydbStatus').textContent=isZh()?`数据：SKeyDB ${db?.source?.commit?.slice(0,8)||'—'} · 中文身份 ${mapped}/${db?.count??0} · 中文语音 ${voices}`:`Data: SKeyDB ${db?.source?.commit?.slice(0,8)||'—'} · zh-CN identities ${mapped}/${db?.count??0}`;
    const a=$('skeydbAttribution');if(a)a.innerHTML=isZh()?'<strong>数据来源：</strong>角色数值与卡面来自 <a href="https://github.com/dansa/SKeyDB" target="_blank" rel="noopener noreferrer">dansa/SKeyDB</a>；中文名称与语音参考 <a href="https://morimens.huijiwiki.com/" target="_blank" rel="noopener noreferrer">忘却前夜中文维基</a>。':'<strong>Sources:</strong> Character data and artwork come from <a href="https://github.com/dansa/SKeyDB" target="_blank" rel="noopener noreferrer">dansa/SKeyDB</a>; Chinese names and voice text reference the <a href="https://morimens.huijiwiki.com/" target="_blank" rel="noopener noreferrer">Morimens Chinese HuijiWiki</a>.';
  }
  function render(rec,random=false){
    if(!rec)return;current=rec;const loc=localizedProfile(rec),quotes=allQuotes(rec);quoteIndex=hash(`${todayKey()}-${rec.id}`)%Math.max(1,quotes.length);
    const portrait=$('fortunePortrait');if(portrait){const src=assetFor(rec,'card');portrait.src=src;portrait.hidden=!src;portrait.dataset.awakenerId=rec.id;portrait.dataset.assetSlug=localSlugFor(rec);portrait.alt=`${loc.name} ${isZh()?'完整角色立绘':'full character illustration'}`;portrait.onerror=()=>{portrait.hidden=true}}
    const realmBadge=$('fortuneRealmBadge'),realmIcon=$('fortuneRealmIcon'),realmName=$('fortuneRealmName'),realmKey=Object.keys(realms).find(key=>String(rec.realm||'').toUpperCase()===key)||Object.keys(realms).find(key=>realms[key]===loc.realm);if(realmBadge&&realmIcon&&realmName&&realmKey){realmIcon.hidden=false;realmIcon.src=`assets/morimens/realms-icon/Icon_Career2_${realmIcons[realmKey]}.webp`;realmIcon.alt=isZh()?`${loc.realm}界域`:`${loc.realm} Realm`;realmName.textContent=loc.realm;realmBadge.hidden=false;realmIcon.onerror=()=>{realmIcon.hidden=true;let fallback=realmBadge.querySelector('.fortuneRealmFallback');if(!fallback){fallback=document.createElement('span');fallback.className='fortuneRealmFallback';realmBadge.insertBefore(fallback,realmName)}fallback.textContent=isZh()?(realmMarks[realmKey]||'域'):(String(realmKey||'R').slice(0,1));fallback.title=isZh()?`${loc.realm}界域`:`${loc.realm} Realm`}}else if(realmBadge)realmBadge.hidden=true;
    const wheel=canonicalWheel(wheelFor(rec,random)),wheelName=wheel?.displayName||(isZh()?'命轮数据校验失败':'Wheel data unavailable'),wheelArt=wheelArtFor(wheel);const wheelImage=$('fortuneWheelPortrait');if(wheelImage){wheelImage.src=wheelArt;wheelImage.hidden=!wheelArt;wheelImage.dataset.wheelId=wheel?.id||'';wheelImage.alt=`${wheelName} ${isZh()?'完整命轮立绘':'full wheel illustration'}`;wheelImage.onerror=()=>{wheelImage.hidden=true}}
    // 卡片改版后标题 id 是 fortuneTitle（旧 fortuneName 已不存在），两处都写，避免「今日唤醒体」不更新
    for(const tid of ['fortuneTitle','fortuneName']){const el=$(tid);if(el){el.textContent=loc.name;el.dataset.awakenerId=rec.id}}const mascot=$('morimensMascot');if(mascot){mascot.alt=loc.name;mascot.title=loc.name}
    if($('fortuneDate'))$('fortuneDate').textContent=`${todayKey()}${random?(isZh()?' · 随机再抽':' · Reroll'):''}`;
    renderQuote(rec);
    const seed=hash(`${todayKey()}-${rec.id}`),keywords=[loc.realm,loc.type,wheelName,quotes[quoteIndex]?.title||(isZh()?'角色语音':'Voice line')].filter(Boolean).slice(0,4);if($('fortuneStat'))$('fortuneStat').textContent=`× ${(1+(seed%36)/100).toFixed(2)}`;if($('fortuneKeyword'))$('fortuneKeyword').textContent=keywords.join(' · ');
    const labels=isZh()?['稀有度','界域','类型','阵营','生日','声优','身高','体重','画师']:['Rarity','Realm','Type','Faction','Birthday','Voice actor','Height','Weight','Illustrator'];
    const values=[loc.rarity,loc.realm,loc.type,loc.faction,loc.birthday,loc.voiceActor,loc.height,loc.weight,loc.painter];
    // 配色一律走 currentColor + 中性灰底：看报有深/浅两套主题，写死浅色字会在浅色卡片上看不见
    const grid=labels.map((k,i)=>[k,values[i]]).filter(x=>x[1]).map(([k,v])=>`<div style="padding:9px 10px;border-radius:10px;background:rgba(127,127,127,.12);font-size:11px"><span style="opacity:.62;color:inherit">${escape(k)}</span><strong style="display:block;margin-top:3px;font-size:12.5px;color:inherit">${escape(v)}</strong></div>`).join('');
    // 客户端档案（2.7.0）：简介 / 特性档案 / 召唤语。只在有值时出现，换角色时整块替换
    const prose=[];
    if(loc.intro)prose.push(`<div style="margin-top:10px"><b style="font-size:11px;opacity:.6">${escape(isZh()?'简介':'Introduction')}</b><p style="margin:5px 0 0;font-size:12.5px;line-height:1.75;opacity:.92">${escape(loc.intro)}</p></div>`);
    if(loc.archive)prose.push(`<div style="margin-top:10px"><b style="font-size:11px;opacity:.6">${escape(isZh()?'特性档案':'Traits')}</b><p style="margin:5px 0 0;font-size:12.5px;line-height:1.75;opacity:.92;white-space:pre-wrap">${escape(loc.archive)}</p></div>`);
    if(loc.slogan)prose.push(`<div style="margin-top:10px"><b style="font-size:11px;opacity:.6">${escape(isZh()?'召唤语':'Summon line')}</b><p style="margin:5px 0 0;font-size:12.5px;line-height:1.75;color:var(--accent,#c8a86a)">「${escape(loc.slogan)}」</p></div>`);
    // 两套落点：每日签页模板里有 .fortuneMeta（沿用档案格），工具页卡片由 morimens-fortune.js 重建、只能在角色语录后插一块
    let p=$('skeydbProfile');
    if(!p){
      const meta=document.querySelector('.fortuneCard .fortuneMeta');
      if(meta){p=document.createElement('div');p.id='skeydbProfile';p.className='fortuneMeta';p.style.marginTop='8px';meta.insertAdjacentElement('afterend',p)}
    }
    if(p){
      p.innerHTML=grid;
      let box=p.parentElement&&p.parentElement.querySelector('#skeydbArchive');
      if(prose.length){
        if(!box){box=document.createElement('div');box.id='skeydbArchive';p.insertAdjacentElement('afterend',box)}
        box.innerHTML=prose.join('');
      }else if(box){box.innerHTML=''}
    }else{
      const anchor=document.querySelector('.fortuneCard .fortuneQuoteBlock');
      if(anchor){
        let sec=$('skeydbArchiveSec');
        if(!sec){
          sec=document.createElement('section');sec.id='skeydbArchiveSec';sec.className='fortuneBlock';
          sec.innerHTML=`<h3>${escape(isZh()?'角色档案':'Character file')}</h3><div id="skeydbProfileGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px"></div><div id="skeydbArchiveText"></div>`;
          anchor.insertAdjacentElement('afterend',sec);
        }
        const g=$('skeydbProfileGrid'),t=$('skeydbArchiveText');
        if(g)g.innerHTML=grid;
        if(t)t.innerHTML=prose.join('');
        sec.hidden=!grid&&!prose.length;
      }
    }
    const wiki=$('wikiBtn'),zh=zhFor(rec);if(wiki){const title=zh?.name||loc.name;wiki.href=zh?.source?.url||`https://morimens.huijiwiki.com/wiki/${encodeURIComponent(title)}`}
    const signQuote=quotes.find(x=>/闲话|守密人/.test(String(x.title||'')))||quotes[quoteIndex];
    window.dispatchEvent(new CustomEvent('morimens-fortune-render',{detail:{id:rec.id,name:loc.name,realm:loc.realm,type:loc.type,wheelId:wheel?.id||'',wheelName,wheelRealm:wheel?.realm||'',wheelRarity:wheel?.rarity||'',wheelKeywords:wheel?.keywords||[],usage:usageFor(rec),quoteTitle:quotes[quoteIndex]?.title||'',quoteContent:signQuote?.content||''}}));
    renderSourceStatus();
  }
  function renderToday(){if(!db?.records?.length)return;render(db.records[hash(todayKey())%db.records.length])}
  function renderRandom(){if(!db?.records?.length)return;render(db.records[Math.floor(Math.random()*db.records.length)],true)}

  async function getJson(url,label){const key=`morimens-snapshot:${url}`,cached=sessionStorage.getItem(key);try{const cacheMode=String(url).includes('/skeydb/')?'no-cache':'force-cache';const r=await fetch(url,{cache:cacheMode});if(!r.ok)throw new Error(`${label} HTTP ${r.status}`);const value=await r.json();try{sessionStorage.setItem(key,JSON.stringify(value))}catch{}return value}catch(error){if(cached){try{return JSON.parse(cached)}catch{}}throw error}}
  async function getCurrentUsageStats(){const manifest=await getJson(USAGE_MANIFEST_URL,'usage manifest'),season=manifest?.currentSeason,entry=(manifest?.availableSeasons||[]).find(x=>Number(x.seasonId)===Number(season)),path=entry?.statsPath||`data/morimens/eremora/stats/${season}.json`;return getJson(path,'usage stats')}
  async function boot(){
    ensureUi();
    try{
      const [enResult,zhResult,idResult,wheelZhResult,clientResult,wheelResult,wheelAssetsResult,usageResult]=await Promise.allSettled([getJson(DATA_URL,'SKeyDB'),getJson(ZH_URL,'Huiji'),getJson(IDENTITY_URL,'identity'),getJson(WHEEL_ZH_URL,'wheel identity'),getJson(CLIENT_URL,'client 2.7.0'),window.MorimensRepository?.catalog('wheels'),window.MorimensRepository?.index('assets'),getCurrentUsageStats()]);
      if(enResult.status!=='fulfilled')throw enResult.reason;db=enResult.value;
      if(idResult.status==='fulfilled'){identityDb=idResult.value;identityDb.bySkeydbId=Object.fromEntries((identityDb.records||[]).map(x=>[x.skeydbId,x]))}else console.warn('Chinese identity map unavailable',idResult.reason);
      if(zhResult.status==='fulfilled'&&zhResult.value&&typeof zhResult.value==='object')zhDb=zhResult.value;else console.warn('Chinese Huiji snapshot unavailable',zhResult.reason);
      if(wheelZhResult.status==='fulfilled')wheelZhDb=wheelZhResult.value;else console.warn('Chinese wheel identity map unavailable',wheelZhResult.reason);
      if(clientResult.status==='fulfilled')buildClientMap(clientResult.value?.awakeners);else console.warn('Client 2.7.0 archive unavailable',clientResult.reason);
      if(wheelResult.status==='fulfilled')wheelCatalog=wheelResult.value?.records||[];
      if(wheelAssetsResult.status==='fulfilled')wheelAssets=wheelAssetsResult.value;
      if(usageResult.status==='fulfilled')usageStats=usageResult.value;else console.warn('Morimens usage stats unavailable',usageResult.reason);
      window.MorimensData={db,zhDb,identityDb,wheelZhDb,language,zhFor,localizedProfile,localizedEntity,assetFor};
      const fortune=$('fortuneBtn'),reroll=$('rerollBtn');
      if(fortune)fortune.addEventListener('click',e=>{e.stopImmediatePropagation();renderToday()},{capture:true});
      if(reroll)reroll.addEventListener('click',e=>{e.stopImmediatePropagation();renderRandom()},{capture:true});
      window.addEventListener('morimens-language-change',()=>{if(current)render(current);else renderToday()});
      renderToday();window.dispatchEvent(new CustomEvent('morimens-data-ready'));
    }catch(err){console.warn('SKeyDB snapshot unavailable',err);if($('skeydbStatus'))$('skeydbStatus').textContent=isZh()?'SKeyDB：快照加载失败':'SKeyDB snapshot unavailable'}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0));else setTimeout(boot,0);
})();
