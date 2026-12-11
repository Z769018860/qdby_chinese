(()=>{
  const $=id=>document.getElementById(id);
  const esc=s=>String(decodeMojibake(s)??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const decodeMojibake=value=>{const text=String(value??'');if(!/[ÃÂæåçèéêëìíîïðñòóôõö÷øùúûüýþã]/.test(text)||typeof TextDecoder==='undefined')return text;try{const bytes=Uint8Array.from([...text].map(c=>c.charCodeAt(0)&255));const fixed=new TextDecoder('utf-8',{fatal:true}).decode(bytes);return /�/.test(fixed)?text:fixed}catch{return text}};
  const pct=v=>Number.isFinite(Number(v))?`${Number(v).toFixed(1)}%`:'—';
  const zh=()=>localStorage.getItem('morimens.language')!=='en';
  const ui=(cn,en)=>zh()?cn:en;
  const rankCaps=[50,200,500,1000,2000];
  const diffs=['threatC','threatB','threatA','threatS','threatSS','threatSSS','threatDown'];
  const diffZh={all:'全部难度',threatC:'危险等级 C',threatB:'危险等级 B',threatA:'危险等级 A',threatS:'危险等级 S',threatSS:'危险等级 SS',threatSSS:'危险等级 SSS',threatDown:'危险等级 ▼',unknown:'未识别'};
  const diffEn={all:'All Difficulties',threatC:'Threat Level C',threatB:'Threat Level B',threatA:'Threat Level A',threatS:'Threat Level S',threatSS:'Threat Level SS',threatSSS:'Threat Level SSS',threatDown:'Threat Level ▼',unknown:'Unknown'};
  const enlightZh={low:'0～2启',e3plus3:'3启～+3',plus4plus11:'+4～+11',plus12:'+12'};
  const enlightEn={low:'E0–E2',e3plus3:'E3–+3',plus4plus11:'+4–+11',plus12:'+12'};
  const enlightKeys=['low','e3plus3','plus4plus11','plus12'];
  const enlightColors={low:'#7b8798',e3plus3:'#d9a441',plus4plus11:'#62b7ff',plus12:'#d978d0',unknown:'#5f6b7a'};
  const wheelStackKeys=['stack0_2','stack3_11','stack12'];
  const wheelStackZh={stack0_2:'0～2叠',stack3_11:'3叠～+11',stack12:'+12'};
  const wheelStackEn={stack0_2:'0–2 stacks',stack3_11:'3–+11',stack12:'+12'};
  const wheelStackColors={stack0_2:'#8c97a8',stack3_11:'#62b7ff',stack12:'#d978d0'};
  const zhGear={'April Tribute':'四月礼赞','Re-evolution':'再衍化','Crimson Pulse':'猩红之悸','Dream of Medicine':'入药之梦','Steppenwolf':'荒原狼','Power of the Pious':'虔诚的伟力','Impending Sun':'陨日'};
  const covenantZh={'Deus Ex Machina':'机械降神','Re-evolution':'再衍化','Scarlet Embrace':'猩红之拥','Crimson Pulse':'猩红之悸','Twisted Twins: Black':'扭曲双子·黑','Burial Ground\'s Sighs':'埋骨地絮语','Cursed Rabbit':'诅咒兔','Organic Form':'有机形态','Photosynthesis Ritual':'光合祭礼','Paradox':'二律背反','Returnal Line':'海归线','April Tribute':'四月礼赞','Life Drain':'生机榨取','Dream of Medicine':'入药之梦','Sweet Slug':'甜蜜蛞蝓','Ring of Chamber 36':'36室之环','Twisted Twins: White':'扭曲双子·白','Feast from Afar':'远方的欢宴','Steppenwolf':'荒原狼','Unstained Chronicle':'无垢启示录','Cocoon of the Maiden':'少女之蛹','Lunawright':'制造月亮','Doom Recurring':'厄运再现','Mare Cogitans':'活体意志'};
  const creationZhOfficial={'Black Candle':'黑烛','Chaos Ring':'「混沌指轮」','Aequor Ring':'「深海指轮」','Truth Unbound':'无拘真理','Rusted Key':'锈蚀钥匙','Tilted Scales':'失衡的天平','Kaleidoscope':'万花筒','Plague Record':'瘟疫记录','Filigree Agate':'缠丝玛瑙','Omen Ritual Bird':'厄运仪式鸟','True North Compass':'定向罗盘','Time Scarab':'时间圣甲虫','Guardian Hand':'守护之手','Alfonso\'s Artifact':'阿方索的造物','Blessed Blood':'祝福之血','Vitality Injection':'活性注射器','Silver Tongue':'巧舌','Forgotten Loom':'遗忘织机','Chronometric Device':'精密计时器','Spatial Deflector':'空间偏转器','Mythag Insignia':'弥萨格徽章','Weeping Pipe':'哭泣烟斗','In Twilight':'在夕光里','Serpent\'s Husk':'怪蛇残蜕','Silent Prelude':'无声前奏','Iron Lock':'重锁','Foreign Stamp Album':'异乡邮票夹','Malignant Child':'恶童','Preserved Butterfly':'封存蝴蝶','Celestial Astrolabe':'天体星盘','Lucky Rabbit\'s Paw':'幸运兔脚','Octahedron Dice':'偏方骰子','Lucky Windcoat':'幸运风衣','Veil of the Nameless Deity':'无名之神的面纱','Big Mouth Button':'大嘴纽扣','Forgotten Prelude':'遗忘前奏','Proto Battery':'原型电池','Hyperstring Pocketwatch':'超弦怀表','Vision Corrector':'视力矫正器','Solar Disc':'日月轮盘','Relic of the Past':'往昔遗物','Radium Jawbone':'镭制颚骨','Neurotoxin':'神经毒素','Arcana Relic':'阿尔卡纳遗物','Rite of Spring':'春之祭','Mute Jukebox':'失声唱机','Easter Moment':'复活节时刻','Bloody Pebble':'血色卵石','Highest Honor':'无上荣宠','Voyager\'s Parasol':'旅行者阳伞','Forsaken Blood':'被遗忘者之血','Putney Morning Post':'帕特尼晨报','Brand-New Wallet':'崭新的钱包','Phantom Hand':'幻影之手','Differential Engine':'银白差分机','Deceased\'s Chrono':'亡者时计','Nameless Appendage':'无名附肢','Fleeting Beauty':'美丽瞬间','Crimson Brooch':'猩红胸针','Rusted Saw':'锈蚀锯','Gilded Reverie':'镀金遐想','Our Home':'我们的家','Tiny Music Box':'小小音乐盒','Arcane Gloves':'秘法手套','Luminous Hourglass':'发光沙漏','Harford\'s Elixir':'哈福德灵药','Laurel Cufflinks':'月桂袖扣','Severed Head Worm':'断头虫','Chant of the Tides':'潮汐颂歌','Other Tongue':'异舌','Dearest Babe':'至爱宝贝','Nettle Vest':'荨麻背心','Arcana Archive':'阿尔卡纳记录','Submersible Helm':'潜水头盔','Safe Passage':'安全通行','Lemurian Delight':'利莫里亚之悦','Ritual Dagger':'仪式匕首','Trigon Prism':'三棱镜','Yellow Snail':'黄蜗牛','Prophet\'s Lamp':'先知之灯','Rhind Papyrus':'莱因德纸草','Stellar Brew':'群星之酒','Doctor\'s Case':'医生手提箱','Uncanny Salve':'诡异药膏','Rusty Lancet':'锈蚀柳叶刀','Hierophant\'s Staff':'祭司权杖'};
  let manifest=null,usage=null,usageStats=null,detailUsage=null,detailStats=null,previousUsage=null,previousDetailUsage=null,previousSeasonId=null,activeSeason=null,activeSeasonKey='',activeCommunityVariant='default',activeEntry=null,bound=false,dataVersion='1',gearByName=new Map(),rankByUid=new Map(),rankScoreByUid=new Map(),communityUsageMetaByUid=new Map();

  function scoreRange(){
    const raw=String($('dtideTotalScore')?.value||'all');
    if(raw==='all'||raw==='0')return null;
    const parts=raw.split(':');
    if(parts.length===2){const lo=parts[0]===''?-Infinity:Number(parts[0]),hi=parts[1]===''?Infinity:Number(parts[1]);if(!Number.isNaN(lo)&&!Number.isNaN(hi))return [lo,hi]}
    const exact=Number(raw);return Number.isFinite(exact)&&exact>=0?[exact,exact]:null;
  }
  function scoreOf(record){
    const own=Number(record?.score);
    if(record?.communityUpdate&&Number.isFinite(own))return own;
    const mapped=rankScoreByUid.get(String(record?.uid??''));
    if(Number.isFinite(mapped))return mapped;
    return own;
  }
  function scoreMatches(record){
    const range=scoreRange();if(!range)return true;
    const score=scoreOf(record);return Number.isFinite(score)&&score>=range[0]&&score<=range[1];
  }
  function rankOf(record){
    const mapped=rankByUid.get(String(record?.uid??''));
    if(Number.isFinite(mapped)&&mapped>0)return mapped;
    const raw=Number(record?.rank);return Number.isFinite(raw)&&raw>0?raw:null;
  }
  function rankMatches(record,cap){
    if(!cap)return true;
    const rank=rankOf(record);if(rank!=null)return rank<=cap;
    const current=Number(activeSeason)===Number(manifest?.currentSeason);
    return !current&&rankByUid.size===0;
  }
  function selectedRankCap(){const raw=String($('dtideRankScope')?.value||'all');return raw==='all'||raw==='0'?0:(Number(raw)||0)}
  function rankScopeLabel(cap){return cap?`Top ${cap}`:(zh()?'全部范围':'All Ranks')}

  const rawMemberKey=m=>String(m?.skeydbId||m?.ingameId||m?.id||m?.canonicalName||m?.name||'');
  const normalizeCharacterName=value=>String(value||'').normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
  // 角色查询记忆化。这几个函数内部是「线性扫整个 SKeyDB」，而切一次榜单 / 重算一次分组
  // 会对同一批成员反复调用几百次（2026-12-10 实测：点一次榜单标签主线程卡 3.5 秒，
  // 热点全在 memberKey / characterInfo / localizedProfile）。表在一次会话里是稳定的，
  // 用「记录数 + 本地化表是否就绪」当签名，换了表就整批作废。
  let memoStamp='',memoKey=new Map(),memoInfo=new Map(),memoRec=new Map();
  // 当前矩阵画的是哪个实体（character / wheel / creation）：退场时发的 change 靠它判断要不要重画
  let renderedEntity=null,matrixFrame=0;
  function memoCheck(){
    const db=window.MorimensData?.db?.records||[];
    const stamp=db.length+'|'+(window.MorimensData?.identityDb?1:0)+'|'+(window.MorimensData?.localizedProfile?1:0);
    if(stamp!==memoStamp){memoStamp=stamp;memoKey.clear();memoInfo.clear();memoRec.clear()}
  }
  const memoId=m=>[m?.skeydbId,m?.ingameId,m?.id,m?.canonicalName,m?.name].map(x=>x==null?'':String(x)).join('|');
  function memberKey(m){
    const id=memoId(m);memoCheck();
    if(memoKey.has(id))return memoKey.get(id);
    const db=window.MorimensData?.db?.records||[];
    let rec=db.find(x=>
      (m?.skeydbId&&(x.id===m.skeydbId||x.ingameId===m.skeydbId))||
      (m?.ingameId&&(x.ingameId===m.ingameId||x.id===m.ingameId))||
      (m?.id&&(x.id===m.id||x.ingameId===m.id))
    );
    const canonical=normalizeCharacterName(m?.canonicalName||m?.name);
    if(!rec&&canonical&&!/^(awakener(?:-\d+)?|unknown|角色|唤醒体)$/i.test(canonical)){
      rec=db.find(x=>{
        const identity=window.MorimensData?.identityDb?.bySkeydbId?.[x.id];
        const localized=window.MorimensData?.localizedProfile?.(x);
        return [x.name,identity?.name,localized?.name].some(name=>normalizeCharacterName(name)===canonical);
      });
    }
    let out='';
    if(rec?.id)out=String(rec.id);
    else if(canonical&&!/^(awakener(?:-\d+)?|unknown|角色|唤醒体)$/i.test(canonical))out=`name:${canonical}`;
    else{const raw=rawMemberKey(m).trim();out=raw?`raw:${raw.toLowerCase()}`:''}
    memoKey.set(id,out);
    return out;
  }
  const difficultyOf=(team,wave)=>{const raw=String(team?.stageName||wave?.stageName||team?.difficulty||wave?.difficulty||'unknown').trim();if(/(?:threat level\s*)?▼\s*$/i.test(raw))return 'threatDown';const match=raw.match(/threat level\s*(sss|ss|s|a|b|c)(?:$|[^a-z])/i);return match?`threat${match[1].toUpperCase()}`:'unknown'};
  const enlightOf=m=>{const p=Number(m?.potencyLevel);if(Number.isFinite(p))return p<=2?'low':p<=6?'e3plus3':p<=14?'plus4plus11':'plus12';const n=Number(m?.enlightenCount);if(Number.isFinite(n))return n<=2?'low':n===3?'e3plus3':n===4?'plus4plus11':'plus12';return /AA/i.test(String(m?.progression||''))?'plus12':/OE/i.test(String(m?.progression||''))?'plus4plus11':/E[0-2]/i.test(String(m?.progression||''))?'low':'e3plus3'};
  function displayCharacterName(...values){return values.map(decodeMojibake).find(value=>{const name=String(value||'').trim();return name&&!/^(awakener|unknown|角色|唤醒体)$/i.test(name)})||(zh()?'未知':'Unknown')}
  function characterInfo(m){
    const id=memoId(m);memoCheck();
    const hit=memoInfo.get(id);if(hit)return hit;
    const key=memberKey(m),db=window.MorimensData?.db?.records||[];
    const rec=db.find(x=>x.id===key||x.ingameId===m?.ingameId||x.id===m?.skeydbId);
    const loc=rec&&window.MorimensData?.localizedProfile?.(rec);
    const fallbackKey=String(key||'').replace(/^(?:name|raw):/,'');
    const name=displayCharacterName(loc?.name,m?.canonicalName,m?.name,rec?.name,fallbackKey),source=rec&&window.MorimensData?.zhFor?.(rec)?.source;
    const info={name,image:rec?.assets?.portrait||m?.image||'',art:rec?.assets?.card||rec?.assets?.portrait||m?.image||'',wikiUrl:source?.url||`https://morimens.huijiwiki.com/wiki/${encodeURIComponent(name)}`};
    memoInfo.set(id,info);
    return info;
  }
  function characterRecord(m){
    const id=memoId(m);memoCheck();
    if(memoRec.has(id))return memoRec.get(id);
    const key=memberKey(m),db=window.MorimensData?.db?.records||[];
    const rec=db.find(x=>x.id===key||x.ingameId===m?.ingameId||x.id===m?.skeydbId)||null;
    memoRec.set(id,rec);
    return rec;
  }
  function characterDimensions(m){
    const rec=characterRecord(m);
    const realm=m?.realm??rec?.realm??rec?.realmId??rec?.domain??null;
    const role=m?.role??rec?.role??rec?.roleId??rec?.type??null;
    return {realm:realm==null?null:String(realm),role:role==null?null:String(role)};
  }
  const versioned=url=>`${url}${url.includes('?')?'&':'?'}v=${encodeURIComponent(dataVersion)}`;
  async function json(url,{fresh=false}={}){
    const loader=window.MorimensDtideDataLoader;
    if(loader?.loadJson)return loader.loadJson(url,{revision:dataVersion,fresh});
    const r=await fetch(versioned(url),{cache:fresh?'no-store':'force-cache'});
    if(!r.ok)throw new Error(`${url}: HTTP ${r.status}`);
    return r.json();
  }
  async function loadGearCatalog(){
    try{const [wheels,relics,covenants,posses,assets]=await Promise.all([json('data/morimens/skeydb/public-v3/indexes/search-wheels.json'),json('data/morimens/skeydb/public-v3/indexes/search-relics.json'),json('data/morimens/skeydb/public-v3/indexes/search-covenants.json'),json('data/morimens/skeydb/public-v3/indexes/search-posses.json'),json('data/morimens/skeydb/public-v3/indexes/assets.json')]);for(const row of [...(wheels.records||[]),...(relics.records||[]),...(covenants.records||[]),...(Array.isArray(posses)?posses:(posses.records||[]))]){const entity=assets.entities?.[row.id],assetId=entity?.icon||`asset-${row.kind}-${String(row.id).replace(/^[^-]+-/,'')}-icon`,asset=assets.assets?.[assetId]||Object.values(assets.assets||{}).find(x=>x?.ownerId===row.id&&x?.slot==='icon'),assetPath=asset?.availability?.path||asset?.availability?.candidates?.[0]||'',file=assetPath.split('/').pop()?.split('?')[0]||(asset?.assetId?`${asset.assetId}.webp`:''),kind=row.kind,remote=kind==='posse'&&assetPath?`https://raw.githubusercontent.com/dansa/SKeyDB/main/${assetPath}`:'';for(const name of [row.name,...(row.aliases||[])])if(name)gearByName.set(String(name).replace(/^"|"$/g,''),{file,kind,remote})}}catch(e){console.warn('gear catalog unavailable',e)}
  }
  async function dataset(url){
    const loader=window.MorimensDtideDataLoader;
    if(!loader?.loadDataset)throw new Error('D-Zone shared data loader unavailable');
    return loader.loadDataset(url);
  }
  function mergeUsageByUid(base,overlay){
    if(!overlay?.records?.length)return base;
    const merged=new Map();let anonymous=0;
    for(const record of base?.records||[]){const uid=String(record?.uid??'');merged.set(uid||`__base_${anonymous++}`,record)}
    for(const record of overlay.records||[]){const uid=String(record?.uid??'');if(uid)merged.set(uid,record)}
    const records=[...merged.values()].sort((a,b)=>(rankOf(a)??999999)-(rankOf(b)??999999));
    return {...base,records,recordCount:records.length,overlayRecordCount:overlay.records.length,dataUpdatedAt:overlay.updatedAt||base?.dataUpdatedAt||null};
  }
  function communityUsageTeamCount(record){return (record?.waves||[]).reduce((sum,w)=>sum+(w?.teams?.length||0),0)}
  function communityUsageScore(record){
    const score=Number(record?.score??record?.currentScore);
    return Number.isFinite(score)?score:null;
  }
  function communityUsageLatestTimestamp(...values){
    const valid=values.map(value=>({value,ms:value?Date.parse(value):NaN})).filter(x=>Number.isFinite(x.ms)).sort((a,b)=>b.ms-a.ms);
    return valid[0]?.value||null;
  }
  function communityUsageZoneComplete(record){
    const waves=Array.isArray(record?.waves)?record.waves:[];
    const byWave=new Map();
    for(const wave of waves){
      const id=Number(wave?.wave),teams=Array.isArray(wave?.teams)?wave.teams:[];
      if(id>=1&&id<=5&&teams.length)byWave.set(id,teams.length);
    }
    return byWave.size===5&&[1,2,3,4,5].every(id=>(byWave.get(id)||0)>=1);
  }
  function mergeCommunityUsageRecords(items){
    if(!activeSeason||!usage||!Array.isArray(items))return {applied:0,skipped:items?.length||0};
    const byUid=new Map(),anonymous=[];
    for(const record of usage.records||[]){const uid=String(record?.uid??'').trim();if(uid)byUid.set(uid,record);else anonymous.push(record)}
    const activeEntry=(manifest?.availableSeasons||[]).find(entry=>Number(entry?.seasonId)===Number(activeSeason));
    const current=Number(activeSeason)===Number(manifest?.currentSeason);
    const officialUpdatedAt=usage?.dataUpdatedAt||activeEntry?.dataUpdatedAt||(current?manifest?.usageIndex?.syncedAt:null)||null;
    const officialMs=officialUpdatedAt?Date.parse(officialUpdatedAt):NaN;
    let applied=0,skipped=0;
    for(const item of items){
      const record=item?.record||item,uid=String(record?.uid??'').trim(),submittedAt=item?.submittedAt||record?.communityUpdate?.submittedAt||'';
      const itemVariant=String(item?.communityVariant||item?.variant||record?.communityUpdate?.communityVariant||(Number(record?.seasonId)===69?'prebug':'default'));
      if(!uid||Number(record?.seasonId)!==Number(activeSeason)||itemVariant!==activeCommunityVariant||!communityUsageZoneComplete(record)){skipped++;continue}
      const submittedMs=submittedAt?Date.parse(submittedAt):NaN;
      const previous=byUid.get(uid);
      const currentUpdatedAt=communityUsageLatestTimestamp(previous?.communityUpdate?.submittedAt,officialUpdatedAt);
      const currentMs=currentUpdatedAt?Date.parse(currentUpdatedAt):NaN;
      if(!Number.isFinite(submittedMs)||(Number.isFinite(currentMs)&&submittedMs<=currentMs)){skipped++;continue}
      const previousScore=communityUsageScore(previous),nextScore=communityUsageScore(record);
      if(previousScore!=null&&nextScore!=null&&nextScore<previousScore){skipped++;continue}
      const next={...record,
        rank:previous?.rank??record?.rank??null,
        leaderboardScore:previous?.leaderboardScore??record?.leaderboardScore??null,
        communityUpdate:{submittedAt:submittedAt||null,submittedBy:String(item?.submittedBy||record?.communityUpdate?.submittedBy||'匿名'),source:'community-eremora-dzone',communityVariant:itemVariant,targetKey:String(item?.targetKey||activeSeasonKey)}
      };
      byUid.set(uid,next);communityUsageMetaByUid.set(uid,next.communityUpdate);
      const effectiveScore=Number(next?.score??next?.currentScore);
      if(Number.isFinite(effectiveScore))rankScoreByUid.set(uid,effectiveScore);
      applied++;
    }
    if(!applied)return {applied:0,skipped};
    const records=[...byUid.values(),...anonymous].sort((a,b)=>(rankOf(a)??999999)-(rankOf(b)??999999)||Number(b?.score||0)-Number(a?.score||0));
    usage={...usage,records,recordCount:records.length,communityRecordCount:communityUsageMetaByUid.size,communityUpdatedAt:[...communityUsageMetaByUid.values()].map(x=>x?.submittedAt).filter(Boolean).sort().at(-1)||null};
    detailUsage=usage;usageStats=fallbackStats(records);
    renderAll();renderUsageLayerNote();
    return {applied,skipped,recordCount:records.length,communityRecordCount:communityUsageMetaByUid.size};
  }
  window.MorimensDtideUsageCommunity={getSeasonId:()=>activeSeason,mergeRecords:mergeCommunityUsageRecords};
  const flattenCache=new WeakMap();let dataEpoch=0;
  function flatten(records=usage?.records||[]){const _fc=flattenCache.get(records);if(_fc&&_fc.e===dataEpoch)return _fc.out;const unique=new Map(),richness=t=>(t.token?8:0)+(t.creations?.length||0)*3+(t.members||[]).reduce((n,m)=>n+(m.wheels?.length||m.weapons?.length||0)*4+(m.covenants?.length||m.suits?.length||(m.covenant?1:0))*4+(m.covenantScore!=null?2:0)+(m.level!=null?1:0)+(m.enlightenment?.length||0),0);for(const record of records){const rank=rankOf(record),normalized=rank!=null&&record.rank!==rank?{...record,rank}:record;for(const wave of normalized.waves||[])for(const team of wave.teams||[]){const difficulty=difficultyOf(team,wave),members=(team.members||[]).map(memberKey).filter(Boolean).sort().join(','),key=[normalized.uid||normalized.rank||'',wave.wave||'',team.clearType||'',difficulty,members].join('|'),row={record:normalized,wave,team,difficulty},old=unique.get(key);if(!old||richness(team)>richness(old.team))unique.set(key,row)}}const _out=[...unique.values()];flattenCache.set(records,{e:dataEpoch,out:_out});return _out}
  function activeCharacterFilters(){return {realms:new Set([...document.querySelectorAll('#dtideRealmFilters .dtideFilterChip.isActive')].map(x=>String(x.dataset.realm))),roles:new Set([...document.querySelectorAll('#dtideRoleFilters .dtideFilterChip.isActive')].map(x=>String(x.dataset.role)))}}
  function characterMatchesFilters(character){const {realms,roles}=activeCharacterFilters(),characterRealms=character?.realms||new Set(),characterRoles=character?.roles||new Set();return (!realms.size||[...realms].some(x=>characterRealms.has(x)))&&(!roles.size||[...roles].some(x=>characterRoles.has(x)))}
  async function loadRankMap(id,entry=null){
    rankByUid=new Map();rankScoreByUid=new Map();
    const loader=window.MorimensDtideDataLoader;
    if(!loader?.loadRankMap)return rankByUid;
    const isCurrent=!entry?.snapshotId&&Number(id)===Number(manifest?.currentSeason);
    const path=entry?.rankPath||(isCurrent?manifest?.rankIndex?.path:null)||`data/morimens/eremora/rank-index/${id}.json`;
    try{
      const [base,baseDoc]=await Promise.all([
        loader.loadRankMap(path,{revision:dataVersion,fresh:true}),
        json(path,{fresh:true}).catch(error=>{console.warn('usage layer rank score index unavailable',error);return null})
      ]);
      rankByUid=new Map(base||[]);dataEpoch++;
      for(const row of baseDoc?.rows||[]){
        const uid=String(row?.uid??''),score=Number(row?.score);
        if(uid&&Number.isFinite(score))rankScoreByUid.set(uid,score);
      }
      const overlayPath=entry?.overlayRankPath||(isCurrent&&Number(manifest?.currentOverlay?.seasonId)===Number(id)?manifest?.currentOverlay?.rankPath:null);
      if(overlayPath){
        const overlayRevision=entry?.overlayRevision||entry?.overlayUpdatedAt||manifest?.currentOverlay?.revision||manifest?.currentOverlay?.updatedAt||dataVersion;
        const [overlay,overlayDoc]=await Promise.all([
          loader.loadRankMap(overlayPath,{revision:overlayRevision,fresh:true}).catch(error=>{console.warn('usage layer rank override unavailable',error);return new Map()}),
          json(overlayPath,{fresh:true}).catch(error=>{console.warn('usage layer score override unavailable',error);return null})
        ]);
        for(const [uid,rank] of overlay||[])rankByUid.set(String(uid),rank);
        for(const row of overlayDoc?.rows||[]){
          const uid=String(row?.uid??''),score=Number(row?.score);
          if(uid&&Number.isFinite(score))rankScoreByUid.set(uid,score);
        }
      }
    }catch(e){console.warn('rank index unavailable',id,e);rankByUid=new Map();rankScoreByUid=new Map()}
    return rankByUid;
  }

  function scopedRows({cap=selectedRankCap(),difficulty=$('dtideDifficulty')?.value||'all',wave='all',clearType=$('dtideClearType')?.value||'all'}={}){
    return flatten().filter(x=>{
      if(!rankMatches(x.record,cap))return false;
      if(difficulty!=='all'&&x.difficulty!==difficulty)return false;
      if(!scoreMatches(x.record))return false;
      if(wave!=='all'&&Number(x.wave.wave)!==Number(wave))return false;
      if(clearType!=='all'&&x.team.clearType!==clearType)return false;
      return true;
    });
  }
  function add(map,key,meta={}){if(!key)return;const k=String(key),x=map.get(k)||{key:k,count:0,...meta};x.count++;map.set(k,x)}
  function group(rows){
    const chars=new Map(),enlight=new Map();let slots=0;
    for(const {team} of rows){
      const seen=new Set();
      for(const m of team.members||[]){
        const key=memberKey(m);if(!key)continue;
        slots++;
        const e=enlightOf(m),dims=characterDimensions(m);
        if(!seen.has(key)){
          seen.add(key);
          const info=characterInfo(m),rec=characterRecord(m);
          add(chars,key,{name:info.name,image:info.image,ingameId:m.ingameId||rec?.ingameId||null,skeydbId:rec?.id||m.skeydbId||null,enlightCounts:{},borrowedCount:0,realms:new Set(),roles:new Set()});
          const character=chars.get(String(key));
          character.enlightCounts[e]=(character.enlightCounts[e]||0)+1;
          if(dims.realm)character.realms.add(dims.realm);
          if(dims.role)character.roles.add(dims.role);
          if(m.borrowed)character.borrowedCount=(character.borrowedCount||0)+1;
        }else{
          const character=chars.get(String(key));
          if(character){
            if(dims.realm)character.realms.add(dims.realm);
            if(dims.role)character.roles.add(dims.role);
          }
        }
        add(enlight,e,{name:enlightZh[e]||e});
      }
    }
    const teamCount=rows.length,finish=map=>[...map.values()].map(x=>({...x,teamRatePct:teamCount?x.count/teamCount*100:0,slotRatePct:slots?x.count/slots*100:0,assistRatePct:x.count?(Number(x.borrowedCount||0)/x.count*100):0})).sort((a,b)=>b.count-a.count||String(a.name||a.key).localeCompare(String(b.name||b.key),'zh-CN'));
    return {teamCount,slots,characters:finish(chars),enlight:finish(enlight)};
  }
  function enlightBar(character){
    const counts=character?.enlightCounts||{},items=enlightKeys.map(key=>({key,count:Number(counts[key]||0)})).filter(x=>x.count>0),total=items.reduce((sum,x)=>sum+x.count,0);
    if(!total)return `<div class="dtideEnlightBar" title="${ui('启灵数据缺失','Enlighten data unavailable')}"><span style="width:100%;background:#5f6b7a"></span></div>`;
    const labels=zh()?enlightZh:enlightEn;
    const title=items.map(x=>`${labels[x.key]||x.key} ${pct(x.count/total*100)}`).join(' · ');
    return `<div class="dtideEnlightBar" title="${esc(title)}" aria-label="${esc(title)}">${items.map(x=>`<span style="width:${x.count/total*100}%;background:${enlightColors[x.key]}"></span>`).join('')}</div>`;
  }
  function coverage(cap){
    const records=usage?.records||[],rankValues=records.map(rankOf).filter(Number.isFinite);
    if(!cap)return {covered:records.length,expected:records.length,complete:true,historical:!rankValues.length&&records.length>0,all:true};
    const distinctRanks=new Set(rankValues);
    if(records.length&&distinctRanks.size<Math.min(10,records.length)){const covered=Math.min(records.length,cap);return {covered,expected:cap,complete:covered>=cap,historical:false}}
    if(!rankValues.length&&records.length)return {covered:records.length,expected:records.length,complete:false,historical:true};
    const stat=usageStats?.rankTiers?.[String(cap)];
    if(stat&&Number.isFinite(Number(stat.covered)))return {covered:Number(stat.covered),expected:Number(stat.expected||cap),complete:!!stat.complete,historical:false};
    const ranks=new Set(rankValues.filter(x=>x<=cap));return {covered:ranks.size,expected:cap,complete:ranks.size>=cap,historical:false};
  }
  function coverageLabel(cap){
    const c=coverage(cap);
    if(!cap)return zh()?`全部范围 · ${c.covered} 条`:`All Ranks · ${c.covered} records`;
    return c.historical
      ?(zh()?`历史本地样本 · ${c.covered} 条`:`Historical local sample · ${c.covered} records`)
      :`Top ${cap} · ${c.covered}/${c.expected}${c.complete?'':(zh()?' 样本':' sample')}`;
  }

  function ensureEnlightPanel(){
    if($('dtideUsageEnlight'))return $('dtideUsageEnlight');const host=$('dtideEquipment');if(!host)return null;
    const box=document.createElement('div');box.id='dtideUsageEnlight';box.style.marginBottom='12px';host.before(box);return box;
  }
  function renderCoverage(){
    const cap=selectedRankCap(),c=coverage(cap),box=$('dtideCoverageWarn');if(!box)return;
    if(!cap)box.innerHTML=zh()?'<div class="dtideNotice">当前为 <b>全部范围</b>，统计所有已下载用户，并包含暂时无法匹配榜单名次的用户。</div>':'<div class="dtideNotice">Current scope is <b>All Ranks</b>. All downloaded users are included, including users whose leaderboard rank cannot currently be matched.</div>';
    else if(c.historical)box.innerHTML=zh()?`<div class="dtideNotice">该期没有完整榜单排名索引，当前统计使用已有的 <b>${c.covered}</b> 条本地历史用户记录。</div>`:`<div class="dtideNotice">This season has no complete rank index. Statistics use the <b>${c.covered}</b> locally available historical user records.</div>`;
    else if(c.complete)box.innerHTML=zh()?`<div class="dtideNotice">当前 <b>Top ${cap}</b> 已覆盖 ${c.covered}/${c.expected} 名玩家；出场率按该榜单范围计算。</div>`:`<div class="dtideNotice"><b>Top ${cap}</b> currently covers ${c.covered}/${c.expected} players; appearance rates use this rank scope.</div>`;
    else box.innerHTML=zh()?`<div class="dtideNotice">当前 <b>Top ${cap}</b> 已回填 <b>${c.covered}/${c.expected}</b> 名玩家。以下百分比为当前有效样本。</div>`:`<div class="dtideNotice"><b>Top ${cap}</b> has ${c.covered}/${c.expected} players backfilled. Percentages below use the currently valid sample.</div>`;
    const sel=$('dtideRankScope');
    if(sel)for(const opt of sel.options){
      if(opt.value==='all'||opt.value==='0'){opt.textContent=ui('全部范围（含未知排名）','All Ranks (including unknown ranks)');continue}
      const n=Number(opt.value),cc=coverage(n);
      opt.textContent=cc.historical?(zh()?`历史样本 · ${cc.covered} 条`:`Historical sample · ${cc.covered}`):`Top ${n} · ${cc.covered}/${cc.expected}${cc.complete?'':ui('（回填中）',' (backfilling)')}`;
    }
  }
  function renderSummary(){
    const g=group(scopedRows()),cap=selectedRankCap(),c=coverage(cap),difficulty=$('dtideDifficulty')?.value||'all';
    const diff=zh()?(diffZh[difficulty]||difficulty):(diffEn[difficulty]||difficulty);
    if($('dtideSummary'))$('dtideSummary').innerHTML=[
      [ui('榜单覆盖','Rank Coverage'),!cap?(zh()?`${c.covered} 条`:`${c.covered} records`):`${c.covered}/${c.expected}`],
      [ui('当前范围','Current Scope'),rankScopeLabel(cap)],
      [ui('难度','Difficulty'),diff],
      [ui('统计队伍','Teams Counted'),g.teamCount]
    ].map(([a,b])=>`<div class="dtideStat"><small>${esc(a)}</small><strong>${esc(b)}</strong></div>`).join('');
    if($('dtideStatus'))$('dtideStatus').textContent=zh()?`第 ${activeSeason} 期 · ${diff} · ${coverageLabel(cap)}`:`Season ${activeSeason} · ${diff} · ${coverageLabel(cap)}`;
  }
  const creationZh={'"Chaos Ring"':'「混沌指轮」','Chaos Ring':'「混沌指轮」','"Aequor Ring"':'「深海指轮」','Aequor Ring':'「深海指轮」','Rusted Key':'锈蚀钥匙','Forgotten Loom+':'遗忘织机+','Chronometric Device+':'计时装置+','Black Candle':'黑色蜡烛','Omen Ritual Bird':'预兆仪式鸟','Foreign Stamp Album+':'异国邮票册+','Vitality Injection+':'活性注射器+','Vitality Injection':'活性注射器','Blessed Blood+':'祝福之血+','Blessed Blood':'祝福之血','Weeping Pipe+':'哭泣烟斗+','Weeping Pipe':'哭泣烟斗','Octahedron Dice':'八面骰','Lucky Windcoat':'幸运风衣','Malignant Child+':'恶性之子+','Malignant Child':'恶性之子','Solar Disc+':'太阳圆盘+','Solar Disc':'太阳圆盘','Rite of Spring+':'春之祭+','Rite of Spring':'春之祭','Big Mouth Button':'大嘴纽扣','Crimson Brooch+':'猩红胸针+','Crimson Brooch':'猩红胸针','Proto Battery+':'原型电池+','Proto Battery':'原型电池','Kaleidoscope+':'万花筒+','Kaleidoscope':'万花筒','Preserved Butterfly+':'封存蝴蝶+','Preserved Butterfly':'封存蝴蝶','Forsaken Blood':'遗弃之血','Relic of the Past+':'往昔遗物+','Relic of the Past':'往昔遗物','Celestial Astrolabe+':'天体星盘+','Celestial Astrolabe':'天体星盘'};
  const tokenZh={
    'Encounter in Pure White':'纯白初遇','Voices in Your Head':'脑中之音','Warded Injection':'注射守护','A Mouse\'s Wisdom':'鼠鼠的智慧','Tiny Wish':'小小心愿','Obsession Eternal':'永世执念','Unequal Exchange':'不平等交换','Funus Aeternum':'不朽的葬仪','The Final Vow':'最后的誓言','Aurita\'s Treasure':'奥瑞塔的宝藏','Roaring Blood and Sand':'咆哮的血与沙','Ephemeral Eternity':'短暂的永恒','Feast of Decay':'腐烂盛筵','Bone-Chilling Embrace':'蚀骨的拥抱','Lakeside Glimpse':'湖畔回眸','Gateway of Retrospection':'跨越回溯之扉','Truth Behind Grey Mist':'灰雾真容','Midsummer Vision':'仲夏之梦','Victory of Roses':'玫瑰的胜利','Miracle\'s Dawn':'神迹降临','Giant\'s Reign':'巨人的霸道','Giants Reign':'巨人的霸道','All of Her':'全部的她','The Lone Seed':'唯一的种子','The Mountains\' Resolve':'群山的觉悟','Festival of Tides':'海之祭','Spring\'s Verse':'春天的献诗','A Gun\'s Cry':'一声枪响','Symphony Fourth':'第四乐章','Answer of the Gate':'门扉的答案','The Gated Answer':'门扉的答案','Plague of Illusions':'虚无瘟疫','Blessing of the Stars':'群星的庇佑','Black Swan\'s Dance':'黑天鹅的舞步','Tavern\'s Opening':'酒馆之门','Sacred Mending':'特殊治疗','Undying Thunder':'不灭的雷光','Derision of Destiny':'错位命运','Cruel Homage':'残忍的致意','Undying Sun':'不落的太阳','Sacred Bleeding Heart':'泣血的圣心','Voracious Resolve':'猎食决心','Beachside Memento':'定格的仲夏留念','Void Hues':'虚世之彩','A Fleeting Dream':'美梦一刹','Wayward Ship':'偏航船','Reunion Wish':'重逢心愿','Reunion\'s Wish':'重逢心愿','From the Mist Realm':'来自雾境','Manor Echoes':'深宅往事','Year-End Sparks':'岁末花火','Drowned Innocence':'溺亡的纯真','Orbis Fatum':'罗网轮转','For the New World':'献给新世界','The Hollow One':'空心人','Cetus-Devouring Storm':'噬鲸的风暴','Pages Ever New':'永续新篇','Primordial Memory':'原初记忆','That Which is No Lie':'并非谎言之物'
  };
  function tokenName(x){const en=String(x?.name||x?.canonicalName||x?.label||x?.id||x||'未识别').replace(/^"|"$/g,'').trim();return zh()?(tokenZh[en]||en):en}
  function dimensionalImageName(clean){if(!zh())return clean;const english=clean.replace(/^Dimensional Image:\s*/i,'').trim(),rec=(window.MorimensData?.db?.records||[]).find(x=>String(x.name||'').toLowerCase()===english.toLowerCase()),name=rec?window.MorimensData?.localizedProfile?.(rec)?.name:english;return `维度影像：${name}`}
  // Chinese names from the game localization table (data/morimens/game/glossary.json) win over the older hand-written dictionaries below
  const gameNames=new Map();
  // 造物官方中文按 ingameId 查：usage 里的 creation 自带客户端 id，比英文名可靠
  // （Event / 时灵摆 / 维度灵摆 的英文名是社区译名，官方名与它并不同形）。
  const relicZhById=new Map();
  fetch('data/morimens/game/relic-zh-270.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>{for(const [id,name] of Object.entries(d.relics||{}))relicZhById.set(String(id),name);window.dispatchEvent(new CustomEvent('morimens-initial-relics-ready',{detail:{relic270:true}}))}).catch(()=>{});
  fetch('data/morimens/game/glossary.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>{for(const e of d.entries||[])if(e.zh&&e.s==='game'&&['relic','wheel','covenant'].includes(e.k))gameNames.set(e.en.replace(/^"|"$/g,'').toLowerCase(),e.zh);window.dispatchEvent(new CustomEvent('morimens-initial-relics-ready',{detail:{glossary:true}}))}).catch(()=>{});
  function itemName(x){const raw=String(x?.name||x?.canonicalName||x?.label||x?.id||x?.ingameId||x||(zh()?'未识别':'Unknown')),clean=raw.replace(/^"|"$/g,''),plus=/\+$/.test(clean),base=clean.replace(/\+$/,'');if(!zh())return clean;if(/^Dimensional Image:/i.test(clean))return dimensionalImageName(clean);const translated=gameNames.get(base.toLowerCase())||x?.zhName||x?.nameZh||creationZhOfficial[clean]||creationZhOfficial[base]||(plus&&creationZhOfficial[base]?`${creationZhOfficial[base]}+`:null)||creationZh[raw]||creationZh[clean]||zhGear[raw]||gearByName.get(clean)?.zhName;return translated?`${translated}${plus&&!String(translated).endsWith('+')?'+':''}`:raw}
  function covenantName(x){const en=String(x?.name||x?.canonicalName||x?.label||x?.id||x||'未识别').replace(/^"|"$/g,'').trim();return zh()?(covenantZh[en]||en):en}
  function creationName(x){const id=x?.id??x?.ingameId;const byId=id!=null?relicZhById.get(String(id)):null;return byId||itemName(x)}
  const wikiUrl=name=>`https://morimens.huijiwiki.com/wiki/${encodeURIComponent(String(name||'').replace(/^「|」$/g,''))}`;
  function wheelName(x){return window.MorimensData?.localizedEntity?.('wheel',x)?.name||itemName(x)}
  const heatStyle=(rate,max=35)=>{const t=Math.max(0,Math.min(1,Number(rate||0)/max)),h=Math.round(215-215*t),a=(.08+.34*t).toFixed(2);return `--dtide-heat:hsla(${h},78%,46%,${a})`};
  function localGearImage(kind,url,name=''){const raw=String(url||''),clean=String(name||'').replace(/^"|"$/g,''),entry=gearByName.get(clean),file=raw.split('/').pop()?.split('?')[0]||entry?.file||'';if(kind==='token')return raw||entry?.remote||'';if(!file)return '';if(kind==='wheel')return `assets/morimens/wheels/${file}`;if(kind==='covenant')return `assets/morimens/covenants/Icon/${file.replace('_Box.webp','.webp')}`;if(kind==='creation')return `assets/morimens/relics/${file}`;return ''}
  function wheelStackClass(wheel){const level=Number(wheel?.level);if(!Number.isFinite(level)||level<=2)return 'stack0_2';if(level>=15)return 'stack12';return 'stack3_11'}
  function wheelRatioBar(wheel){
    const counts=wheel?.stackCounts||{},total=wheelStackKeys.reduce((sum,key)=>sum+Number(counts[key]||0),0),labels=zh()?wheelStackZh:wheelStackEn;
    if(!total)return `<div class="dtideRatioBar" title="${ui('暂无叠位数据','No stack-position data')}"></div>`;
    const title=wheelStackKeys.map(key=>`${labels[key]||key} ${pct(Number(counts[key]||0)/total*100)}`).join(' · ');
    return `<div class="dtideRatioBar" title="${esc(title)}" aria-label="${esc(title)}">${wheelStackKeys.filter(key=>Number(counts[key]||0)>0).map(key=>`<span style="width:${Number(counts[key]||0)/total*100}%;background:${wheelStackColors[key]}"></span>`).join('')}</div>`;
  }
  function tokenImage(name){for(const {team} of flatten(detailUsage?.records||[])){const token=team.token;if(token&&tokenName(token)===name){const image=localGearImage('token',token.image,token.name);if(image)return image}}return gearByName.get(String(name||''))?.remote||''}
  function filteredDetailRows(){
    const cap=selectedRankCap(),difficulty=$('dtideDifficulty')?.value||'all',clearType=$('dtideClearType')?.value||'all';
    return flatten(detailUsage?.records||[]).filter(x=>{if(!rankMatches(x.record,cap))return false;if(difficulty!=='all'&&x.difficulty!==difficulty)return false;if(clearType!=='all'&&x.team.clearType!==clearType)return false;if(!scoreMatches(x.record))return false;return true});
  }
  function wheelGroup(rows){
    const map=new Map();
    for(const {team} of rows){const seen=new Set();for(const member of team.members||[])for(const wheel of member.wheels||member.weapons||[]){const key=String(wheel.id??wheel.name??'');if(!key||seen.has(key))continue;seen.add(key);const remote=wheel.image||'',item=map.get(key)||{key,id:wheel.id??null,name:wheelName(wheel),image:localGearImage('wheel',remote,wheel.name),fallbackImage:remote,count:0,stackCounts:{}};item.count++;if(!item.image)item.image=localGearImage('wheel',remote,wheel.name);if(!item.fallbackImage&&remote)item.fallbackImage=remote;const stack=wheelStackClass(wheel);item.stackCounts[stack]=(item.stackCounts[stack]||0)+1;map.set(key,item)}}
    const teamCount=rows.length||0,items=[...map.values()].map(x=>({...x,teamRatePct:teamCount?x.count/teamCount*100:0})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'zh-CN'));
    return {teamCount,items};
  }
  // Starting creations of every zone (SKeyDB D-Zone data): they are given to everyone, so they are removed from the creation rankings.
  const initialRelics=(()=>{
    const cache=new Map(),loading=new Map();
    const norm=n=>String(n||'').replace(/^"|"$/g,'').replace(/[+＋]$/,'').replace(/[「」\s]/g,'').toLowerCase();
    async function json(url){const r=await fetch(url,{cache:'no-cache'});if(!r.ok)throw new Error(url);return r.json()}
    function load(period){
      period=Number(period);if(!period||cache.has(period)||loading.has(period))return;
      loading.set(period,Promise.all([json(`data/morimens/skeydb/dzone/seasons/${period}.json`),json('data/morimens/skeydb/dzone/index.json'),json('data/morimens/game/dzone-translations.json').catch(()=>({}))]).then(([season,index,tr])=>{
        const byWave=new Map(),zhMap=tr.relics||{};
        (season.waves||[]).forEach((w,wi)=>{
          const set=new Set();
          for(const id of w.initialRelicIds||[]){const n=index.relics?.[id]?.n;if(!n)continue;set.add(norm(n));for(const v of [zhMap[n],creationZhOfficial[n],creationZh[n],creationZh['"'+n+'"']])if(v)set.add(norm(v));if(zhMap[id])set.add(norm(zhMap[id]))}
          byWave.set(wi+1,set);
        });
        cache.set(period,byWave);
      }).catch(()=>cache.set(period,null)).finally(()=>{loading.delete(period);window.dispatchEvent(new CustomEvent('morimens-initial-relics-ready',{detail:{period}}))}));
    }
    // wave = number to test one zone, null/undefined = any zone; returns null while the data is unavailable (caller falls back)
    function has(period,wave,name){
      load(period);
      const byWave=cache.get(Number(period));if(!byWave)return null;
      const n=norm(name);
      if(wave==null){for(const set of byWave.values())if(set.has(n))return true;return false}
      return !!byWave.get(Number(wave))?.has(n);
    }
    return {has,load,ready:period=>!!cache.get(Number(period))};
  })();
  window.MorimensInitialRelics=initialRelics;
  function creationGroup(rows){
    const map=new Map();
    for(const {team} of rows){const seen=new Set();for(const creation of team.creations||[]){const key=String(creation.id??creation.name??'');if(!key||seen.has(key))continue;seen.add(key);const remote=creation.image||'',item=map.get(key)||{key,id:creation.id??null,name:creationName(creation),image:localGearImage('creation',remote,creation.name),fallbackImage:remote,count:0};item.count++;map.set(key,item)}}
    const teamCount=rows.length||0,items=[...map.values()].map(x=>({...x,teamRatePct:teamCount?x.count/teamCount*100:0})).filter(x=>{if(!$('dtideCreationFilter')?.checked)return true;const name=String(x.name||'').replace(/^"|"$/g,'').trim();const waves=new Set(rows.map(r=>Number(r.wave?.wave)).filter(Boolean)),init=initialRelics.has(activeSeason,waves.size===1?[...waves][0]:null,name);return (init===null?x.teamRatePct<100:!init)&&!/^(?:维度影像|Dimensional Image)(?:\s*[:：]|$)/i.test(name)&&!/^(?:锈蚀钥匙|Rusted Key)$/i.test(name)}).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'zh-CN'));
    return {teamCount,items};
  }
  const entityGroupCache=new WeakMap();
  function entityGroup(rows,entity){
    let m=entityGroupCache.get(rows);if(!m){m=new Map();entityGroupCache.set(rows,m)}
    const hit=m.get(entity);if(hit&&hit.e===dataEpoch)return hit.out;
    const out=entity==='character'?group(rows):entity==='creation'?creationGroup(rows):wheelGroup(rows);
    m.set(entity,{e:dataEpoch,out});
    return out;
  }
  const rowsForCache=new WeakMap();
  function rowsFor(records,{cap,difficulty,clearType}){
    let _m=rowsForCache.get(records);if(!_m){_m=new Map();rowsForCache.set(records,_m)}
    const _k=cap+'|'+difficulty+'|'+clearType,_hit=_m.get(_k);if(_hit&&_hit.e===dataEpoch)return _hit.out;
    const _out=_rowsFor(records,{cap,difficulty,clearType});_m.set(_k,{e:dataEpoch,out:_out});return _out;
  }
  function _rowsFor(records,{cap,difficulty,clearType}){
    return flatten(records).filter(x=>{if(!rankMatches(x.record,cap))return false;if(difficulty!=='all'&&x.difficulty!==difficulty)return false;if(!scoreMatches(x.record))return false;if(clearType!=='all'&&x.team.clearType!==clearType)return false;return true});
  }
  function rankedRows(records,entity,{cap,difficulty,clearType,sortKey,asc}){
    const all=rowsFor(records,{cap,difficulty,clearType}),universeRows=rowsFor(records,{cap,difficulty:'all',clearType}),waves=[...new Set(universeRows.map(x=>Number(x.wave.wave)).filter(Number.isFinite))].sort((a,b)=>a-b);
    const groups=new Map(waves.map(w=>[w,entityGroup(all.filter(x=>Number(x.wave.wave)===w),entity)]));
    const universe=entityGroup(universeRows,entity),union=new Map();for(const x of entity==='character'?universe.characters:universe.items)union.set(x.key,x);
    if(entity==='character'){for(const rec of window.MorimensData?.db?.records||[]){const key=String(rec.id||rec.skeydbId||rec.ingameId||'');if(!key)continue;const info=characterInfo({skeydbId:rec.id,ingameId:rec.ingameId,name:rec.name}),realm=rec.realm??rec.realmId??rec.domain,role=rec.role??rec.roleId??rec.type;if(!union.has(key))union.set(key,{key,name:info.name,image:info.image,ingameId:rec.ingameId||null,skeydbId:rec.id||null,count:0,teamRatePct:0,slotRatePct:0,assistRatePct:0,enlightCounts:{},borrowedCount:0,realms:new Set(),roles:new Set()});const item=union.get(key);if(realm!=null)item.realms.add(String(realm));if(role!=null)item.roles.add(String(role));if(!item.name)item.name=info.name;if(!item.image)item.image=info.image}const totals=new Map(group(all).characters.map(x=>[x.key,x]));for(const [key,item] of union){const total=totals.get(key);if(total){item.enlightCounts=total.enlightCounts;item.borrowedCount=total.borrowedCount||0;item.assistRatePct=total.assistRatePct||0;for(const realm of total.realms||[])item.realms.add(realm);for(const role of total.roles||[])item.roles.add(role)}}}
    const indexes=new Map([...groups].map(([w,g])=>[w,new Map((entity==='character'?g.characters:g.items).map(x=>[x.key,x]))])),hit=(w,key)=>indexes.get(w)?.get(key);
    // under a difficulty filter the universe item carries the all-difficulty figures; re-base the per-row totals on the filtered rows
    const filtered=difficulty!=='all'?new Map((()=>{const g=entityGroup(all,entity);return entity==='character'?g.characters:g.items})().map(x=>[x.key,x])):null;
    const rows=[...union.values()].map(x=>{const f=filtered&&(filtered.get(x.key)||{count:0,teamRatePct:0,slotRatePct:0,assistRatePct:0,borrowedCount:0,enlightCounts:{}});const row={...x,...(f?{count:f.count,teamRatePct:f.teamRatePct,slotRatePct:f.slotRatePct,assistRatePct:f.assistRatePct,borrowedCount:f.borrowedCount,enlightCounts:f.enlightCounts}:{}),total:waves.reduce((sum,w)=>sum+(hit(w,x.key)?.count||0),0)};if(entity==='wheel'){row.stackCounts={};for(const w of waves){const counts=hit(w,x.key)?.stackCounts||{};for(const key of wheelStackKeys)row.stackCounts[key]=(row.stackCounts[key]||0)+Number(counts[key]||0)}const firstImage=waves.map(w=>hit(w,x.key)).find(item=>item?.image);if(firstImage){row.image=firstImage.image;row.fallbackImage=firstImage.fallbackImage||row.fallbackImage}}return row});
    rows.sort((a,b)=>{const av=sortKey==='total'?a.total:sortKey==='assist'?(a.assistRatePct||0):(hit(Number(sortKey),a.key)?.count||0),bv=sortKey==='total'?b.total:sortKey==='assist'?(b.assistRatePct||0):(hit(Number(sortKey),b.key)?.count||0),d=bv-av;return (asc?-d:d)||String(a.name||a.key).localeCompare(String(b.name||b.key),'zh-CN')});
    return {rows,waves,groups,hit};
  }
  function rankChange(currentRank,previousRank){
    if(!previousSeasonId)return '<small class="dtideRankSame">—</small>';
    if(!previousRank)return `<small class="dtideRankNew" title="${zh()?`第 ${previousSeasonId} 期未上榜`:`Not ranked in Season ${previousSeasonId}`}">NEW</small>`;
    const delta=previousRank-currentRank;
    if(delta>0)return `<small class="dtideRankUp" title="${zh()?`较第 ${previousSeasonId} 期上升 ${delta} 名`:`Up ${delta} from Season ${previousSeasonId}`}">▲ ${delta}</small>`;
    if(delta<0)return `<small class="dtideRankDown" title="${zh()?`较第 ${previousSeasonId} 期下降 ${Math.abs(delta)} 名`:`Down ${Math.abs(delta)} from Season ${previousSeasonId}`}">▼ ${Math.abs(delta)}</small>`;
    return `<small class="dtideRankSame" title="${zh()?`较第 ${previousSeasonId} 期排名不变`:`Unchanged from Season ${previousSeasonId}`}">＝</small>`;
  }
  function fixedCreationKeys(rows){
    const byWave=new Map();
    for(const row of rows){const wave=String(row.wave?.wave??''),bucket=byWave.get(wave)||{teams:0,counts:new Map()};bucket.teams++;const seen=new Set();for(const creation of row.team?.creations||[]){const key=String(creation?.id??creation?.name??'');if(!key||seen.has(key))continue;seen.add(key);bucket.counts.set(key,(bucket.counts.get(key)||0)+1)}byWave.set(wave,bucket)}
    const fixed=new Set();for(const bucket of byWave.values())if(bucket.teams>0)for(const [key,count] of bucket.counts)if(count>=bucket.teams)fixed.add(key);return fixed;
  }
  function characterDetails(key){
    const mateRows=scopedRows(),gearRows=filteredDetailRows(),fixedCreations=fixedCreationKeys(gearRows),mates=new Map(),wheels=new Map(),covenants=new Map(),tokens=new Map(),creations=new Map(),enlightment=new Map(),squads=new Map();
    let appearances=0,gearAppearances=0,completeSquadAppearances=0,profile=null;
    const bump=(map,item,kind='')=>{const name=typeof item==='string'?item:(kind==='wheel'?wheelName(item):kind==='covenant'?covenantName(item):kind==='token'?tokenName(item):kind==='creation'?creationName(item):itemName(item));if(!name)return;const k=String(item?.id||item?.name||name),remote=item?.image||'',v=map.get(k)||{key:k,name,image:kind?localGearImage(kind,remote,(typeof item==='string'?item:(item?.name||item?.canonicalName||item?.label||item?.id||name))):remote,fallbackImage:kind?remote:'',count:0};v.count++;map.set(k,v)};
    for(const {team} of mateRows){
      const members=team.members||[],target=members.find(m=>memberKey(m)===String(key));if(!target)continue;
      appearances++;
      if(!profile){const info=characterInfo(target);profile={key:String(key),name:info.name,image:info.image||target.image||'',art:info.art||info.image||target.image||'',wikiUrl:info.wikiUrl}}
      const ek=enlightOf(target),ev=enlightment.get(ek)||{key:ek,name:enlightZh[ek]||ek,count:0};ev.count++;enlightment.set(ek,ev);
      const seen=new Set();for(const m of members){const mk=memberKey(m);if(!mk||mk===String(key)||seen.has(mk))continue;seen.add(mk);bump(mates,{name:characterInfo(m).name,image:characterInfo(m).image})}
      const squad=[],squadSeen=new Set();
      for(const m of members){const mk=memberKey(m);if(!mk||squadSeen.has(mk))continue;squadSeen.add(mk);const info=characterInfo(m);squad.push({key:mk,name:info.name,image:info.image||m.image||''})}
      if(squad.length===4){
        completeSquadAppearances++;
        const squadKey=squad.map(m=>m.key).sort().join('|');
        const ordered=[...squad].sort((a,b)=>a.key===String(key)?-1:b.key===String(key)?1:0);
        const sv=squads.get(squadKey)||{key:squadKey,members:ordered,count:0};sv.count++;squads.set(squadKey,sv);
      }
    }
    for(const {team} of gearRows){const target=(team.members||[]).find(m=>memberKey(m)===String(key));if(!target)continue;gearAppearances++;for(const x of target.wheels||target.weapons||[])bump(wheels,x,'wheel');for(const x of target.covenants||target.suits||[])bump(covenants,x,'covenant');if(team.token)bump(tokens,team.token,'token');const creationSeen=new Set();for(const x of team.creations||[]){const ck=String(x?.id??x?.name??'');if(!ck||creationSeen.has(ck))continue;creationSeen.add(ck);bump(creations,x,'creation')}}
    const finish=(map,denom,filter=null)=>[...map.values()].map(x=>({...x,ratePct:denom?x.count/denom*100:0})).filter(x=>!filter||filter(x)).sort((a,b)=>b.count-a.count||String(a.name||a.key).localeCompare(String(b.name||b.key),'zh-CN')).slice(0,5),usefulCreation=x=>{const n=String(x.name||'').replace(/^"|"$/g,'').trim(),dim=n.match(/^维度影像[：:]\s*(.+)$/i),norm=s=>String(s||'').replace(/[「」"'“”‘’·\s]/g,'').toLowerCase(),isOwnDim=!dim||norm(dim[1])===norm(profile?.name);return isOwnDim&&!fixedCreations.has(String(x.key||''))&&!/^(?:锈蚀钥匙|Rusted Key)$/i.test(n)};
    const enlight=[...enlightment.values()].map(x=>({...x,ratePct:appearances?x.count/appearances*100:0})).sort((a,b)=>b.count-a.count||enlightKeys.indexOf(a.key)-enlightKeys.indexOf(b.key));
    const teamCompositions=[...squads.values()].map(x=>({...x,ratePct:completeSquadAppearances?x.count/completeSquadAppearances*100:0})).sort((a,b)=>b.count-a.count||a.members.map(m=>m.name).join('/').localeCompare(b.members.map(m=>m.name).join('/'),'zh-CN')).slice(0,5);
    return {appearances,gearAppearances,completeSquadAppearances,profile,enlight,teamCompositions,teammates:finish(mates,appearances),wheels:finish(wheels,gearAppearances),covenants:finish(covenants,gearAppearances),tokens:finish(tokens,gearAppearances),creations:finish(creations,gearAppearances,usefulCreation)};
  }
  function characterInsightHtml(d){
    const p=d.profile||{},enlight=(d.enlight||[]).map(x=>{const color=enlightColors[x.key]||enlightColors.unknown;return `<div class="dtideInsightEnlightRow" style="--dtide-enlight-color:${color}"><span>${esc(x.name)}</span><small>${x.count} ${ui('次','times')}</small><b>${pct(x.ratePct)}</b></div>`}).join('')||`<div class="dtideEmpty">${ui('暂无启灵数据','No Enlighten data')}</div>`;
    const squads=(d.teamCompositions||[]).map((team,index)=>`<div class="dtideSquadRow"><span class="dtideSquadRank">${index+1}</span><div class="dtideSquadMembers">${team.members.map(m=>`<div class="dtideSquadMember">${m.image?`<img src="${esc(m.image)}" alt="" loading="lazy">`:''}<span>${esc(m.name)}</span></div>`).join('')}</div><div class="dtideSquadRate"><b>${pct(team.ratePct)}</b><small>${team.count} ${ui('次','times')}</small></div></div>`).join('')||`<div class="dtideEmpty">${ui('当前筛选下暂无完整四人队记录','No complete four-member team records under the current filters')}</div>`;
    const name=p.name||ui('角色','Awakener');
    return `<div class="dtideCharacterInsight"><div class="dtideCharacterPortrait"><a class="dtideCharacterPortraitImage dtideWikiLink" href="${esc(p.wikiUrl||wikiUrl(name))}" target="_blank" rel="noopener noreferrer" title="${zh()?'在忘却前夜 Wiki 查看'+esc(name):'View '+esc(name)+' on Morimens Wiki'}">${p.art?`<img src="${esc(p.art)}" alt="${esc(name)}" loading="lazy">`:`<span>${ui('暂无立绘','No artwork')}</span>`}</a><b>${esc(name)}</b><small>${ui('点击立绘查看 Wiki','Click artwork to open Wiki')}</small></div><div class="dtideCharacterInsightRight"><section class="dtideInsightPanel"><h4>${ui('启灵分布','Enlighten Distribution')}</h4><div class="dtideInsightEnlight">${enlight}</div></section><section class="dtideInsightPanel"><h4>${ui('常用配队 Top 5','Top 5 Team Compositions')} <small>${ui('完整四人队','complete four-member teams')}</small></h4><div class="dtideSquadList">${squads}</div></section></div></div>`;
  }
  function wheelDetails(key,fallback={}){
    const users=new Map(),partners=new Map(),targetKey=String(key),rows=filteredDetailRows();let totalUses=0,name=fallback.name||'',image=fallback.image||'',fallbackImage=fallback.fallbackImage||'';
    for(const {team} of rows)for(const member of team.members||[]){
      const wheels=member.wheels||member.weapons||[],matched=wheels.find(w=>String(w.id??w.name??'')===targetKey);if(!matched)continue;
      totalUses++;if(!name)name=wheelName(matched);const remote=matched.image||'';if(!image)image=localGearImage('wheel',remote,matched.name);if(!fallbackImage&&remote)fallbackImage=remote;
      const mk=String(memberKey(member)||''),info=characterInfo(member),row=users.get(mk)||{key:mk,name:info.name,image:info.image||member.image||'',count:0};row.count++;users.set(mk,row);
      const seenPartner=new Set();for(const other of wheels){const ok=String(other.id??other.name??'');if(!ok||ok===targetKey||seenPartner.has(ok))continue;seenPartner.add(ok);const oraw=other.image||'',p=partners.get(ok)||{key:ok,name:wheelName(other),image:localGearImage('wheel',oraw,other.name),fallbackImage:oraw,count:0};p.count++;if(!p.image)p.image=localGearImage('wheel',oraw,other.name);if(!p.fallbackImage&&oraw)p.fallbackImage=oraw;partners.set(ok,p)}
    }
    const finish=map=>[...map.values()].map(x=>({...x,ratePct:totalUses?x.count/totalUses*100:0})).sort((a,b)=>b.count-a.count||String(a.name).localeCompare(String(b.name),'zh-CN')).slice(0,5);
    return {key:targetKey,name:name||fallback.name||targetKey,image:image||fallback.image||'',fallbackImage:fallbackImage||fallback.fallbackImage||'',totalUses,users:finish(users),partners:finish(partners)};
  }
  function wheelInsightHtml(d){
    const users=(d.users||[]).map((x,index)=>'<div class="dtideSquadRow"><span class="dtideSquadRank">'+(index+1)+'</span><div class="dtideChar">'+(x.image?'<img src="'+esc(x.image)+'" alt="" loading="lazy">':'')+'<span><b>'+esc(x.name)+'</b></span></div><div class="dtideSquadRate"><b>'+pct(x.ratePct)+'</b><small>'+x.count+' '+ui('次使用','uses')+'</small></div></div>').join('')||`<div class="dtideEmpty">${ui('当前详细样本暂无使用角色记录','No Awakener usage records in the detailed sample')}</div>`;
    const partners=(d.partners||[]).map((x,index)=>'<div class="dtideSquadRow"><span class="dtideSquadRank">'+(index+1)+'</span><div class="dtideChar">'+(x.image?'<img class="dtideGearIcon" src="'+esc(x.image)+'" data-fallback="'+esc(x.fallbackImage||'')+'" referrerpolicy="no-referrer" loading="lazy" onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=\'\'}else{this.hidden=true}" alt="">':'')+'<span><b>'+esc(x.name)+'</b></span></div><div class="dtideSquadRate"><b>'+pct(x.ratePct)+'</b><small>'+x.count+' '+ui('次同装','co-equips')+'</small></div></div>').join('')||`<div class="dtideEmpty">${ui('当前样本暂无主副手搭配命轮记录','No main/off-hand Wheel pairing records in the current sample')}</div>`;
    const title=zh()?'在忘却前夜 Wiki 查看'+esc(d.name):'View '+esc(d.name)+' on Morimens Wiki';
    return '<div class="dtideCharacterInsight"><div class="dtideCharacterPortrait"><a class="dtideCharacterPortraitImage dtideWikiLink" href="'+esc(wikiUrl(d.name))+'" target="_blank" rel="noopener noreferrer" title="'+title+'">'+(d.image?'<img src="'+esc(d.image)+'" data-fallback="'+esc(d.fallbackImage||'')+'" referrerpolicy="no-referrer" loading="lazy" onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=\'\'}else{this.hidden=true}" alt="'+esc(d.name)+'">':'<span>'+ui('暂无图片','No image')+'</span>')+'</a><b>'+esc(d.name)+'</b><small>'+ui('点击命轮图片查看 Wiki','Click Wheel image to open Wiki')+'</small></div><div class="dtideCharacterInsightRight"><section class="dtideInsightPanel"><h4>'+ui('Top 5 使用唤醒体','Top 5 Awakener Users')+' <small>'+ui('按该命轮总使用次数计算','by total Wheel uses')+'</small></h4><div class="dtideSquadList">'+users+'</div></section><section class="dtideInsightPanel"><h4>'+ui('Top 5 搭配命轮','Top 5 Paired Wheels')+' <small>'+ui('同一唤醒体主副手同时装备','equipped together by the same Awakener')+'</small></h4><div class="dtideSquadList">'+partners+'</div></section></div></div>';
  }
  function renderUsage(){
    const g=group(scopedRows()),mode=$('dtideRateMode')?.value||'team',host=$('dtideUsage');if(!host)return;
    host.innerHTML=g.characters.filter(characterMatchesFilters).slice(0,24).map(c=>`<button type="button" class="dtideUsage" data-usage-character="${esc(c.key)}" aria-expanded="false"><div class="dtideChar">${c.image?`<img src="${esc(c.image)}" alt="">`:''}<span><b>${esc(c.name)}</b><small>${zh()?`${c.count} 支队伍出现 · 点击展开详情`:`${c.count} teams · click for details`}</small></span></div><strong>${pct(mode==='slot'?c.slotRatePct:c.teamRatePct)}</strong></button>`).join('')||`<div class="dtideEmpty">${ui('当前筛选下暂无匹配角色。','No characters match the current filters.')}</div>`;
    host.onclick=e=>{
      const card=e.target.closest('[data-usage-character]');if(!card)return;
      const old=host.querySelector('.dtideInlineDetail'),same=old?.dataset.for===card.dataset.usageCharacter;
      host.querySelectorAll('[data-usage-character]').forEach(x=>x.setAttribute('aria-expanded','false'));old?.remove();if(same)return;
      const d=characterDetails(card.dataset.usageCharacter);
      const section=(title,arr)=>`<div><h4>${title}</h4><div class="dtideUsageCards">${arr.map(x=>`<div class="dtideUsage"><div><b>${esc(x.name)}</b><small>${zh()?`${x.count} 次同队/采用`:`${x.count} co-uses`}</small></div><strong>${pct(x.ratePct)}</strong></div>`).join('')||`<div class="dtideEmpty">${ui('暂无数据','No data')}</div>`}</div></div>`;
      const gearSection=(title,arr)=>`<div><h4>${title}</h4><div class="dtideUsageCards">${arr.map(x=>`<div class="dtideUsage"><div class="dtideGearUsageName">${x.image?`<img src="${esc(x.image)}" alt="" loading="lazy" data-fallback="${esc(x.fallbackImage||'')}" referrerpolicy="no-referrer" onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=''}else{this.hidden=true}">`:''}<span><b>${esc(x.name)}</b><small>${zh()?`${x.count} 次同队/采用`:`${x.count} co-uses`}</small></span></div><strong>${pct(x.ratePct)}</strong></div>`).join('')||`<div class="dtideEmpty">${ui('暂无数据','No data')}</div>`}</div></div>`;
      const detail=document.createElement('div');detail.className='dtideInlineDetail';detail.dataset.for=card.dataset.usageCharacter;
      const creationTitle=zh()?'Top 5 造物 <small>剔除各禁区的初始造物、锈蚀钥匙及其他角色维度影像；按当前筛选范围使用率排序</small>':'Top 5 Creations <small>Excludes each zone’s starting Creations, Rusted Key, and other Awakeners’ Dimensional Images; sorted by usage in the current scope.</small>';
      detail.innerHTML=`<div class="dtideGearSummary"><div><small>${ui('该角色样本','Character Sample')}</small><b>${d.appearances} ${ui('支队伍','teams')}</b></div></div>`
        +section(ui('Top 5 队友出场率','Top 5 Teammate Appearance Rate'),d.teammates)
        +gearSection(ui('命轮出场率','Wheel Appearance Rate'),d.wheels)
        +gearSection(ui('密契出场率','Covenant Appearance Rate'),d.covenants)
        +gearSection(creationTitle,d.creations)
        +gearSection(ui('Top 5 钥令','Top 5 Posse'),d.tokens);
      card.insertAdjacentElement('afterend',detail);card.setAttribute('aria-expanded','true');
    };
  }

  function renderMatrix(){
    const cap=selectedRankCap(),difficulty=$('dtideDifficulty')?.value||'all',ct=$('dtideClearType')?.value||'all',mode=$('dtideRateMode')?.value||'team',entity=$('dtideEntityType')?.value||'character';renderedEntity=entity;
    const sortKey=window.__dtideMatrixSort||'total',asc=window.__dtideMatrixAsc||false,currentRecords=entity==='character'?(usage?.records||[]):(detailUsage?.records||[]),previousRecords=entity==='character'?(previousUsage?.records||[]):(previousDetailUsage?.records||[]);
    const current=rankedRows(currentRecords,entity,{cap,difficulty,clearType:ct,sortKey,asc}),{waves,hit:getHit}=current,rows=entity==='character'?current.rows.map((c,i)=>({...c,fullRank:i+1})).filter(characterMatchesFilters):current.rows;
    const prior=rankedRows(previousRecords,entity,{cap,difficulty,clearType:ct,sortKey,asc}),previousRanks=new Map(prior.rows.map((x,i)=>[x.key,i+1]));
    const arrow=k=>k===sortKey?(asc?' ↑':' ↓'):' ↕',host=$('dtideMatrix'),label=entity==='character'?ui('角色','Awakener'):entity==='creation'?ui('造物','Creation'):ui('命轮','Wheel');if($('dtideMatrixTitle'))$('dtideMatrixTitle').textContent=zh()?label+'逐波出场率':label+' Appearance Rate by Wave';if(!host)return;host.removeAttribute('aria-busy');if(!rows.length){host.innerHTML='<div class="dtideEmpty">'+(zh()?'当前口径暂无'+label+'详细数据。':'No detailed '+label+' data for the current scope.')+'</div>';return}
    const legend=entity==='character'?`<div class="dtideEnlightLegend">${enlightKeys.map(k=>`<span><i style="background:${enlightColors[k]}"></i>${(zh()?enlightZh:enlightEn)[k]}</span>`).join('')}</div>`:entity==='wheel'?`<div class="dtideEnlightLegend">${wheelStackKeys.map(k=>`<span><i style="background:${wheelStackColors[k]}"></i>${(zh()?wheelStackZh:wheelStackEn)[k]}</span>`).join('')}</div>`:'';
    host.innerHTML=`<table class="dtideTable"><thead><tr><th><div class="dtideEntityHead"><span>${label}</span>${legend}</div></th>${waves.map(w=>`<th><button type="button" class="dtideSortHead" data-sort-key="${w}">Wave ${w}${arrow(String(w))}</button></th>`).join('')}${entity==='character'?`<th><button type="button" class="dtideSortHead" data-sort-key="assist">${ui('助战使用率','Assist Usage Rate')}${arrow('assist')}</button></th>`:''}<th><button type="button" class="dtideSortHead" data-sort-key="total">${ui('总出现','Total Appearances')}${arrow('total')}</button></th></tr></thead><tbody>${rows.map((c,i)=>{const rank=c.fullRank||i+1;return `<tr${entity==='wheel'?` data-matrix-wheel-row="${esc(c.key)}" title="${ui('点击展开命轮详情','Click to open Wheel details')}"`:''}><td><div class="dtideRankedItem"><span class="dtideRankMark"><b>${rank}</b>${rankChange(rank,previousRanks.get(c.key))}</span>${entity==='character'?`<button type="button" class="dtideMatrixCharacter" data-matrix-character="${esc(c.key)}" aria-expanded="false"><span class="dtideChar">${c.image?`<img src="${esc(c.image)}" alt="">`:''}<span>${esc(c.name)}</span></span></button>${enlightBar(c)}`:entity==='wheel'?`<span class="dtideChar">${c.image?`<a class="dtideWikiLink" href="${esc(wikiUrl(c.name))}" target="_blank" rel="noopener noreferrer" title="${ui('点击命轮图片查看 Wiki','Click Wheel image to open Wiki')}"><img class="dtideGearIcon" src="${esc(c.image)}" data-fallback="${esc(c.fallbackImage||'')}" referrerpolicy="no-referrer" onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=''}else{this.hidden=true}" alt=""></a>`:''}<span title="${ui('点击展开命轮详情','Click to open Wheel details')}">${esc(c.name)}</span></span>${wheelRatioBar(c)}`:`<a class="dtideChar dtideWikiLink" href="${esc(wikiUrl(c.name))}" target="_blank" rel="noopener noreferrer" title="${zh()?'在忘却前夜 Wiki 查看'+esc(c.name):'View '+esc(c.name)+' on Morimens Wiki'}">${c.image?`<img class="dtideGearIcon" src="${esc(c.image)}" data-fallback="${esc(c.fallbackImage||'')}" referrerpolicy="no-referrer" onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=''}else{this.hidden=true}" alt="">`:''}<span>${esc(c.name)}</span></a>`}</div></td>${waves.map(w=>{const hit=getHit(w,c.key),rate=hit?.teamRatePct||0;return `<td class="dtideRate dtideHeat" style="${heatStyle(rate)}">${pct(rate)}</td>`}).join('')}${entity==='character'?`<td class="dtideRate dtideHeat" style="${heatStyle(c.assistRatePct||0,100)}">${pct(c.assistRatePct||0)}</td>`:''}<td>${c.total}</td></tr>`}).join('')}</tbody></table>`;
    host.onclick=e=>{const sort=e.target.closest('[data-sort-key]');if(sort){const key=String(sort.dataset.sortKey);if(window.__dtideMatrixSort===key)window.__dtideMatrixAsc=!window.__dtideMatrixAsc;else{window.__dtideMatrixSort=key;window.__dtideMatrixAsc=false}renderMatrix();return}if(entity==='wheel'){  if(e.target.closest('a'))return;  const row=e.target.closest('[data-matrix-wheel-row]');if(!row)return;  const tbody=row.closest('tbody'),key=row.dataset.matrixWheelRow,old=tbody.querySelector('.dtideMatrixDetailRow'),same=old?.dataset.for===key;old?.remove();if(same)return;  const item=rows.find(x=>String(x.key)===String(key))||{},d=wheelDetails(key,item),tr=document.createElement('tr');tr.className='dtideMatrixDetailRow';tr.dataset.for=key;tr.innerHTML='<td colspan="'+(waves.length+2)+'"><div class="dtideInlineDetail">'+wheelInsightHtml(d)+'</div></td>';row.insertAdjacentElement('afterend',tr);return;}const btn=e.target.closest('[data-matrix-character]');if(!btn)return;const tbody=btn.closest('tbody'),old=tbody.querySelector('.dtideMatrixDetailRow'),same=old?.dataset.for===btn.dataset.matrixCharacter;tbody.querySelectorAll('[data-matrix-character]').forEach(x=>x.setAttribute('aria-expanded','false'));old?.remove();if(same)return;const d=characterDetails(btn.dataset.matrixCharacter),section=(title,arr)=>`<div><h4>${title}</h4><div class="dtideUsageCards">${arr.map(x=>`<div class="dtideUsage"><div class="dtideChar">${x.image?`<img class="dtideGearIcon" src="${esc(x.image)}" data-fallback="${esc(x.fallbackImage||'')}" referrerpolicy="no-referrer" onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=''}else{this.hidden=true}" alt="">`:''}<span><b>${esc(x.name)}</b><small>${x.count} ${ui('次','times')}</small></span></div><strong>${pct(x.ratePct)}</strong></div>`).join('')||`<div class="dtideEmpty">${ui('当前详细样本暂无记录','No records in the current detailed sample')}</div>`}</div></div>`,tr=document.createElement('tr');tr.className='dtideMatrixDetailRow';tr.dataset.for=btn.dataset.matrixCharacter;tr.innerHTML=`<td colspan="${waves.length+(entity==='character'?3:2)}"><div class="dtideInlineDetail">${section(ui('Top 5 队友配置出场率','Top 5 Teammate Appearance Rate'),d.teammates)}${section(ui('命轮出场率','Wheel Appearance Rate'),d.wheels)}${section(ui('密契出场率','Covenant Appearance Rate'),d.covenants)}${characterInsightHtml(d)}${section(zh()?'Top 5 造物 <small>剔除各禁区的初始造物、锈蚀钥匙及其他角色维度影像；按当前筛选范围使用率排序</small>':'Top 5 Creations <small>Excludes 100%-fixed Creations, Rusted Key, and other Awakeners’ Dimensional Images; sorted by usage in the current scope.</small>',d.creations)}${section(ui('Top 5 钥令','Top 5 Posse'),d.tokens)}</div></td>`;btn.closest('tr').insertAdjacentElement('afterend',tr);btn.setAttribute('aria-expanded','true')};
  }
  function compareTable(labels,groups){
    const union=new Map();for(const g of groups)for(const c of g.characters)union.set(c.key,c);
    const rows=[...union.values()].map(c=>({...c,total:groups.reduce((s,g)=>s+(g.characters.find(x=>x.key===c.key)?.count||0),0)})).sort((a,b)=>b.total-a.total).slice(0,50);
    if(!rows.length)return `<div class="dtideEmpty">${ui('暂无记录。','No records.')}</div>`;
    return `<table class="dtideTable"><thead><tr><th>${ui('角色','Awakener')}</th>${labels.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(c=>`<tr><td>${esc(c.name)}</td>${groups.map(g=>{const h=g.characters.find(x=>x.key===c.key);return `<td class="dtideRate">${pct(h?.teamRatePct||0)}</td>`}).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function renderComparisons(){
    const wave='all',ct=$('dtideClearType')?.value||'all',difficulty=$('dtideDifficulty')?.value||'all',cap=selectedRankCap();
    if($('dtideRankCompare'))$('dtideRankCompare').innerHTML=compareTable(rankCaps.map(coverageLabel),rankCaps.map(x=>group(scopedRows({cap:x,difficulty,wave,clearType:ct}))));
    if($('dtideDifficultyCompare'))$('dtideDifficultyCompare').innerHTML=compareTable(diffs.map(x=>(zh()?diffZh:diffEn)[x]),diffs.map(x=>group(scopedRows({cap,difficulty:x,wave,clearType:ct}))));
  }
  function renderEnlight(){
    $('dtideUsageEnlight')?.remove();
  }
  function renderZones(){window.MorimensDtideZones?.render({season:activeSeason,records:usage?.aggregateOnly?[]:(usage?.records||[])})}
  function renderBattleStats(){const host=$('dtideBattle');if(!host||!window.MorimensDtideBattle)return;window.MorimensDtideBattle.render(host,{records:usage?.aggregateOnly?[]:(usage?.records||[]),rankOf,scoreOf,rankMatches,scoreMatches,rankCap:selectedRankCap(),difficulty:$('dtideDifficulty')?.value||'all',clearType:$('dtideClearType')?.value||'all',difficultyOf,memberKey,characterInfo,wheelName,covenantName,tokenName,creationName,battlePath:activeEntry?.battleDetailPath||null})}
  function renderAll(){if(!usage)return;queueMicrotask(()=>{renderCoverage();renderSummary();renderMatrix();renderUsage();renderComparisons();renderEnlight();renderBattleStats();renderZones()})}

  function fallbackStats(records){
    const ranks=(records||[]).map(rankOf).filter(Number.isFinite),maxRank=ranks.length?Math.max(...ranks):0;
    const rankTiers={};const historical=!ranks.length&&records?.length;for(const cap of rankCaps){const covered=historical?records.length:ranks.filter(x=>x<=cap).length;rankTiers[String(cap)]={covered,expected:historical?records.length:cap,complete:false}}
    return {seasonId:activeSeason,generatedAt:new Date().toISOString(),rankTiers,maxRankAvailable:maxRank}
  }
  async function loadForSeason(id){
    const entry=manifest?.availableSeasons?.find(x=>String(x.snapshotId??x.seasonId)===String(id));
    if(!entry){usage=null;usageStats=null;return false}
    if(entry.legacy||entry.coverageMode==='legacy-spreadsheet'){usage=null;usageStats=null;detailUsage=null;detailStats=null;return false}
    if(entry.aggregatePath){usage=null;usageStats=null;detailUsage=null;detailStats=null;activeEntry=entry;activeSeason=Number(entry.sourceSeasonId??entry.seasonId);return false}
    try{
      const sourceSeasonId=Number(entry.sourceSeasonId??entry.seasonId);
      const current=!entry.snapshotId&&sourceSeasonId===Number(manifest.currentSeason)&&manifest.usageIndex?.path?manifest.usageIndex:null;
      activeEntry=entry;
      activeSeason=sourceSeasonId;
      activeSeasonKey=String(entry.communityTargetKey??entry.snapshotId??entry.seasonId);
      activeCommunityVariant=String(entry.communityVariant||(sourceSeasonId===69?'prebug':'default'));
      communityUsageMetaByUid=new Map();await loadRankMap(sourceSeasonId,entry);
      const baseUsage=await dataset((current||entry).path);
      let overlayUsage=null;
      const overlayPath=entry.overlayPath||(current&&manifest?.currentOverlay?.path&&Number(manifest.currentOverlay.seasonId)===activeSeason?manifest.currentOverlay.path:null);
      if(overlayPath){
        overlayUsage=await dataset(overlayPath).catch(error=>{console.warn('usage layer overlay unavailable',error);return null});
      }
      usage=mergeUsageByUid(baseUsage,overlayUsage);
      if(overlayUsage?.records?.length)console.info('D-Zone usage overlay merged',{base:baseUsage?.records?.length||0,overlay:overlayUsage.records.length,effective:usage?.records?.length||0});
      detailUsage=usage;
      detailStats=await json(entry.statsPath).catch(()=>null);
      if(overlayUsage?.records?.length)usageStats=fallbackStats(usage?.records||[]);
      else try{usageStats=await json((current||entry).statsPath)}catch(_){usageStats=fallbackStats(usage?.records||[])}
      const previousEntry=(manifest.availableSeasons||[]).filter(x=>Number(x.seasonId)<activeSeason).sort((a,b)=>Number(b.seasonId)-Number(a.seasonId))[0]||null;
      previousSeasonId=previousEntry?Number(previousEntry.seasonId):null;previousUsage=null;previousDetailUsage=null;
      renderAll();
      const cachedCommunity=window.MorimensDzoneImport?.latestForSeason?.(activeSeason,activeCommunityVariant)||[];
      if(cachedCommunity.length)mergeCommunityUsageRecords(cachedCommunity);
      // the previous season's full usage file is ~16 MB of base64 (hundreds of MB once parsed): phones and small-memory devices skip it, ranks simply show no arrows there
      const lowEnd=window.matchMedia?.('(max-width: 820px)').matches||(navigator.deviceMemory&&navigator.deviceMemory<=4)||navigator.connection?.saveData;
      if(previousEntry&&!lowEnd){
        // only feeds the rank-change arrows: start it once the page is idle so it never competes with the data the visitor is waiting for
        // (≈4 MB of base64) and only after the visitor has actually interacted with the page, then in an idle slot; a visit that just glances at the board never pays for it
        const defer=fn=>{const go=()=>{['pointerdown','keydown','wheel','touchstart'].forEach(t=>window.removeEventListener(t,go,true));setTimeout(()=>(window.requestIdleCallback?requestIdleCallback(fn,{timeout:8000}):fn()),2500)};['pointerdown','keydown','wheel','touchstart'].forEach(t=>window.addEventListener(t,go,{capture:true,once:false,passive:true}))};
        defer(async()=>{
          if(String(activeSeasonKey)!==String(entry.communityTargetKey??entry.snapshotId??entry.seasonId)||previousUsage)return;
          previousUsage=await dataset(previousEntry.path).catch(()=>null);
          previousDetailUsage=previousUsage;
          renderComparisons();
          renderMatrix();
        });
      }
      return true
    }catch(e){usage=null;usageStats=null;console.warn('season data unavailable',id,e);return false}
  }
  function bind(){if(bound)return;const ids=['dtideRankScope','dtideDifficulty','dtideTotalScore','dtideClearType','dtideRateMode','dtideSort','dtideCreationFilter'];for(const id of ids)$(id)?.addEventListener('change',()=>setTimeout(renderAll,0));$('dtideEntityType')?.addEventListener('change',()=>{
      if(!usage)return;
      // 低配榜 / 战斗数据榜 / 两个出场率榜退场时都会发一次 change 把矩阵要回来。
      // 实体没变就没必要重画（第75期实测一次 300ms），这里直接跳过。
      if(($('dtideEntityType')?.value||'character')===renderedEntity)return;
      window.__dtideMatrixSort='total';window.__dtideMatrixAsc=false;
      if(matrixFrame)return;
      matrixFrame=requestAnimationFrame(()=>{matrixFrame=0;renderMatrix()});
    });$('dtideSeason')?.addEventListener('change',async()=>{try{await loadForSeason($('dtideSeason').value)}catch(e){console.warn('usage layer season load failed',e)}});document.addEventListener('click',e=>{if(!e.target.closest('#dtideRealmFilters .dtideFilterChip,#dtideRoleFilters .dtideFilterChip'))return;queueMicrotask(renderAll)});bound=true}
  function renderUsageLayerNote(){
    const note=$('dtideCoverageNote');if(!note||!manifest||!usage)return;
    note.querySelector('.dtideUsageLayerNote')?.remove();
    const noteEntry=activeEntry||{};
    const merged=esc(String(usage?.recordCount||usage?.records?.length||0));
    const base=esc(String(noteEntry.recordCount??usage?.records?.length??0));
    const targetValue=noteEntry.leaderboardEntryCount??noteEntry.recordCount??usage?.records?.length??0;
    const target=esc(String(targetValue));
    const community=Number(usage?.communityRecordCount||0),communityUpdated=usage?.communityUpdatedAt?new Date(usage.communityUpdatedAt):null,communityTime=communityUpdated&&!Number.isNaN(communityUpdated.getTime())?communityUpdated.toLocaleString(zh()?'zh-CN':'en-US'):'';
    const communityText=community?(zh()?('；社区自行更新覆盖 '+community+' 个 UID'+(communityTime?'，最近更新 '+communityTime:'')):('; community imports cover '+community+' UID(s)'+(communityTime?', latest '+communityTime:''))):'';
    const html=zh()
      ?' <span class="dtideUsageLayerNote"><strong>出场率数据层：</strong>第 '+esc(String(activeSeason||''))+' 期当前有效记录 '+merged+' 条（基础快照 '+base+' 条'+communityText+'），当前期次参考目标 '+target+' 名玩家。</span>'
      :' <span class="dtideUsageLayerNote"><strong>Appearance-rate data layer:</strong> Season '+esc(String(activeSeason||''))+' has '+merged+' effective records (base snapshot '+base+communityText+'), reference target '+target+' players.</span>';
    note.insertAdjacentHTML('beforeend',html);
  }
  async function init(){
    for(let i=0;i<50&&!$('dtideRankScope');i++)await new Promise(r=>setTimeout(r,100));if(!$('dtideRankScope'))return;
    try{
      await loadGearCatalog();
      const response=await fetch('data/morimens/eremora/manifest.json',{cache:'no-store'});
      if(!response.ok)throw new Error('manifest HTTP '+response.status);
      manifest=await response.json();
      dataVersion=manifest.usageIndex?.revision||manifest.usageIndex?.syncedAt||manifest.analytics?.generatedAt||manifest.source?.syncedAt||'1';
      bind();
      window.addEventListener('morimens-initial-relics-ready',()=>{if(typeof renderAll==='function')renderAll()});window.addEventListener('morimens-language-change',()=>{renderAll();renderUsageLayerNote()});
      const seasonId=$('dtideSeason')?.value||manifest.currentSeason;
      if(await loadForSeason(seasonId))renderUsageLayerNote();
    }catch(e){console.warn('Top1000 usage layer unavailable; falling back to detailed snapshot.',e)}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
