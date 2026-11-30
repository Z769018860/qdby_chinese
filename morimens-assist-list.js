(()=>{
  if(window.MorimensAssistList)return;
  const $=id=>document.getElementById(id);
  const zh=()=>localStorage.getItem('morimens.language')!=='en';
  const ui=(cn,en)=>zh()?cn:en;
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function decodeMojibake(value){const text=String(value??'');if(!/[ÃÂæåçèéêëìíîïðñòóôõö÷øùúûüýþã]/.test(text)||typeof TextDecoder==='undefined')return text;try{const bytes=Uint8Array.from([...text].map(ch=>ch.charCodeAt(0)&255));const fixed=new TextDecoder('utf-8',{fatal:true}).decode(bytes);return /�/.test(fixed)?text:fixed}catch{return text}}
  function cleanPlayerName(value){return decodeMojibake(value).replace(/^<#[^>]+>\s*/,'').trim()}
  const PAGE_SIZE=100;
  const WALINE_SERVER='https://morimens.qingdengbuyi.top/api/waline';
  const SUBMISSION_PATH='/__morimens_assist_submissions__/';
  const SUBMISSION_MARKER='MORIMENS_ASSIST_V1';
  let manifest=null,openUids=new Set(),initialized=false,loading=false,activeSeason='all',rows=[],page=1,manualRows=[],importDelegatesBound=false;
  // seasons come from the same manifest as the D-Zone leaderboard: every season with a complete Top list (plus the Season 69 post-bug snapshot), newest first
  const seasonIds=()=>{
    const ids=new Set();
    for(const x of manifest?.availableSeasons||[]){const id=Number(x.seasonId);if(Number.isFinite(id)&&id>=68&&(x.complete||x.snapshotId||id===Number(manifest.currentSeason)))ids.add(id)}
    const list=[...ids].sort((a,b)=>b-a).map(String);return list.length?list:['70','69','68'];
  };
  const seasonRange=()=>{const l=seasonIds().slice().reverse();return {cn:l.join('、'),en:l.join(', '),plus:l.join(' + ')}};
  function syncSeasonOptions(){
    const sel=document.getElementById('assistSeason');if(!sel||!manifest)return;
    const want=['all',...seasonIds()],have=[...sel.options].map(o=>o.value);
    if(want.join()===have.join())return;
    const cur=sel.value;sel.innerHTML=want.map(v=>`<option value="${v}">${v}</option>`).join('');
    sel.value=initialized&&want.includes(cur)?cur:want[1]||'all';   // first open: newest season only (one small file); “all seasons” stays one click away
  }
  const cache=new Map(),playerNames=new Map();
  const gear={assets:{},awakeners:[],wheels:[],covenants:[],assetById:new Map(),assetByBase:new Map(),awakenerById:new Map(),wheelById:new Map(),covenantById:new Map(),showcaseTidByCanonical:new Map(),showcaseCanonicalByTid:new Map()};
  const zhCovenants={
    'Deus Ex Machina':'机械降神','Re-evolution':'再衍化','Scarlet Embrace':'猩红之拥','Crimson Pulse':'猩红之悸',
    'Twisted Twins: Black':'扭曲双子·黑',"Burial Ground's Sighs":'埋骨地絮语','Twisted Twins: White':'扭曲双子·白',
    'Cursed Rabbit':'诅咒兔','Paradox':'二律背反','Photosynthesis Ritual':'光合祭礼','Returnal Line':'海归线',
    'Ring of Chamber 36':'36室之环','Life Drain':'生机榨取','April Tribute':'四月礼赞','Organic Form':'有机形态',
    'Sweet Slug':'甜蜜蛞蝓','Dream of Medicine':'入药之梦','Feast from Afar':'远方的欢宴',
    'Unstained Chronicle':'无垢启示录','Steppenwolf':'荒原狼','Cocoon of the Maiden':'少女之蛹',
    'Lunawright':'制造月亮','Doom Recurring':'厄运再现','Mare Cogitans':'活体意志'
  };
  const statZh={
    'ATK':'攻击','Attack':'攻击','ATTACK':'攻击','HP':'生命','Health':'生命','HEALTH':'生命','DEF':'防御','Defense':'防御','DEFENSE':'防御',
    'Max HP':'最大生命','MAX_HP':'最大生命','Max Health':'最大生命',
    'Crit Rate':'暴击率','CRIT Rate':'暴击率','CritRate':'暴击率','CRIT_RATE':'暴击率','CRITICAL_RATE':'暴击率',
    'Crit DMG':'暴击伤害','Crit Damage':'暴击伤害','CritDamage':'暴击伤害','CRIT_DMG':'暴击伤害','CRITICAL_DAMAGE':'暴击伤害',
    'Damage Amplification':'伤害强效','DMG Amplification':'伤害强效','DMG_AMP':'伤害强效','DAMAGE_AMPLIFICATION':'伤害强效',
    'Realm Mastery':'界域精通','REALM_MASTERY':'界域精通',
    'Aliemus Regen':'异质回复','ALIEMUS_REGEN':'异质回复',
    'Keyflare Regen':'钥令回复','KEYFLARE_REGEN':'钥令回复',
    'Sigil Yield':'灵纹获取','SIGIL_YIELD':'灵纹获取',
    'Death Resistance':'死亡抗性','DEATH_RESISTANCE':'死亡抗性',
    'Vulnerability':'易伤','Vulnerable':'易伤','VULNERABILITY':'易伤',
    'Strength':'力量','STR':'力量','STR Up':'力量提升','STR_UP':'力量提升',
    'Poison Infliction':'中毒施加','POISON_INFLICTION':'中毒施加',
    'Fixed Poison Infliction':'固定中毒施加','FIXED_POISON_INFLICTION':'固定中毒施加',
    'Poison Trigger':'中毒触发','POISON_TRIGGER':'中毒触发',
    'Counter Generation':'反击生成','COUNTER_GENERATION':'反击生成',
    'Poison DMG':'中毒伤害','POISON_DMG':'中毒伤害','Poison Damage':'中毒伤害',
    'Counter DMG':'反击伤害','COUNTER_DMG':'反击伤害','Counter Damage':'反击伤害',
    'Pierce DMG':'穿透伤害','PIERCE_DMG':'穿透伤害','Pierce Damage':'穿透伤害',
    'Pure DMG':'纯粹伤害','PURE_DMG':'纯粹伤害','Pure Damage':'纯粹伤害',
    'Tentacle DMG':'触腕伤害','TENTACLE_DMG':'触腕伤害','Tentacle Damage':'触腕伤害',
    'Active DMG':'主动伤害','ACTIVE_DMG':'主动伤害','Final DMG':'最终伤害','FINAL_DMG':'最终伤害',
    'Base DMG':'基础伤害','BASE_DMG':'基础伤害','Fixed DMG':'固定伤害','FIXED_DMG':'固定伤害',
    'Shield':'护盾','SHIELD':'护盾','Shield Strength':'护盾强效','SHIELD_STRENGTH':'护盾强效',
    'Heal':'治疗','Healing':'治疗','Heal Bonus':'治疗加成','Healing Bonus':'治疗加成','HEAL_BONUS':'治疗加成','HEALING_BONUS':'治疗加成',
    'Effect Hit':'效果命中','EFFECT_HIT':'效果命中','Effect RES':'效果抵抗','Effect Resistance':'效果抵抗','EFFECT_RES':'效果抵抗',
    'ATK_PCT':'攻击百分比','HP_PCT':'生命百分比','DEF_PCT':'防御百分比',
    'Attack %':'攻击百分比','Health %':'生命百分比','Defense %':'防御百分比',
    'DMG_BONUS':'伤害加成','Damage Bonus':'伤害加成','DMG Reduction':'伤害减免','DMG_REDUCTION':'伤害减免',
    'Crit RES':'暴击抗性','CRIT_RES':'暴击抗性','Crit Resistance':'暴击抗性',
    'Speed':'速度','SPEED':'速度','Accuracy':'命中','ACCURACY':'命中','Dodge':'闪避','DODGE':'闪避'
  };

  function style(){
    if($('morimensAssistStyle'))return;
    const s=document.createElement('style');s.id='morimensAssistStyle';s.textContent=`
      .assistFilters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:16px}
      .assistFilterAction{justify-content:end}.assistFilterAction button{min-height:40px}
      .assistNotice{margin-top:12px}.assistTable{min-width:1120px;table-layout:fixed}.assistTable th,.assistTable td{vertical-align:top}.assistTable th:nth-child(1){width:16%}.assistTable th:nth-child(2){width:24%}.assistTable th:nth-child(3){width:15%}.assistTable th:nth-child(4){width:27%}.assistTable th:nth-child(5){width:10%}.assistTable th:nth-child(6){width:8%}.assistTable tbody tr{transition:background .16s ease}.assistTable tbody tr:hover{background:rgba(255,255,255,.018)}.assistTable tbody tr.assistManualRow{background:linear-gradient(90deg,rgba(88,220,246,.045),transparent 55%)}.assistTable tbody tr.assistManualRow:hover{background:linear-gradient(90deg,rgba(88,220,246,.075),rgba(255,255,255,.012) 70%)}
      .assistCharacter{display:flex;align-items:center;gap:9px;min-width:160px}.assistCharacter img{width:42px;height:42px;border-radius:9px;object-fit:cover;background:#0b1220;flex:none}.assistCharacter b,.assistCharacter small{display:block}.assistCharacter small{margin-top:3px;color:#7f8da1;font-size:9px}
      .assistUidToggle{margin-top:6px;padding:3px 8px;border:1px solid rgba(224,189,130,.28);border-radius:7px;background:rgba(224,189,130,.07);color:#e0bd82;font:inherit;font-size:11px;cursor:pointer}.assistUidToggle:hover{background:rgba(224,189,130,.14)}.assistUidDetail>td{padding:10px 12px;background:rgba(255,255,255,.025)}.assistUidCards{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}.assistUidCard{display:grid;gap:7px;align-content:start;padding:9px;border:1px solid rgba(148,163,184,.14);border-radius:10px;background:rgba(9,16,27,.55)}.assistUidCard .assistGear{flex-direction:column}
      .assistUid a{color:#e0bd82;text-decoration:none;font-weight:800}.assistUid a:hover{text-decoration:underline}.assistUid strong{display:block;margin-top:3px;color:#d9e1eb;font-size:11px}.assistUid small{display:block;margin-top:2px;color:#718096;font-size:9px}.assistUidLine{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.assistCopyUid{border:1px solid rgba(224,189,130,.35);background:rgba(224,189,130,.08);color:#e8ca91;border-radius:7px;padding:3px 7px;font-size:9px;cursor:pointer}.assistCopyUid:hover{background:rgba(224,189,130,.16)}.assistCopyUid.copied{color:#8ed9b1;border-color:rgba(142,217,177,.4)}.assistGuideBanner{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:14px 0 2px;padding:14px 17px;border:1px solid rgba(245,194,104,.55);border-radius:12px;background:linear-gradient(100deg,rgba(104,61,12,.42),rgba(217,167,75,.12));box-shadow:0 0 22px rgba(217,167,75,.08);color:#ffe2a7;text-decoration:none;font-weight:900}.assistGuideBanner:hover{border-color:#f0c36f;background:linear-gradient(100deg,rgba(123,72,13,.5),rgba(217,167,75,.18))}.assistGuideBanner span{color:#fff3d7;font-size:11px}
      .assistGear{display:flex;flex-wrap:wrap;gap:7px;align-items:flex-start}.assistGearCard{display:grid;grid-template-columns:34px minmax(0,1fr);gap:7px;align-items:start;min-width:145px;max-width:230px;padding:6px 8px;border:1px solid rgba(148,163,184,.16);border-radius:9px;background:#111827}.assistGearCard>img{width:34px;height:34px;border-radius:7px;object-fit:contain;background:#0b1220}.assistGearCard b{display:block;font-size:10px;color:#e9eef5;line-height:1.25}.assistGearCard small{display:block;margin-top:2px;color:#8794a6;font-size:9px;line-height:1.3}.assistGearTextOnly{grid-template-columns:minmax(0,1fr)}.assistAttrList{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px;margin-top:2px}.assistAttr{padding:2px 5px;border-radius:6px;background:rgba(217,179,108,.09);border:1px solid rgba(217,179,108,.16);color:#d9c59e;font-size:8px;line-height:1.25;white-space:nowrap}.assistAttrWarn{white-space:normal;color:#f1c98e;border-color:rgba(241,201,142,.28);background:rgba(120,77,24,.15)}.assistSuitLine{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}.assistSuitTag,.assistSeasonTag{display:inline-flex;align-items:center;padding:3px 6px;border-radius:7px;border:1px solid rgba(148,163,184,.17);background:rgba(255,255,255,.035);font-size:9px;color:#b6c0ce}.assistCount{font-size:16px;color:#f1d69f;font-weight:900;font-variant-numeric:tabular-nums}
      .assistBuildMeta{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px}.assistBuildMeta span{padding:3px 6px;border-radius:7px;background:rgba(255,255,255,.035);border:1px solid rgba(148,163,184,.14);font-size:9px;color:#c4ceda}.assistBuildMeta b{color:#f0d69f;font-weight:800}.assistSource{display:flex;flex-direction:column;gap:5px;align-items:flex-start}.assistSourceTag{display:inline-flex;align-items:center;padding:4px 7px;border-radius:8px;font-size:9px;border:1px solid rgba(148,163,184,.17);background:rgba(255,255,255,.035);color:#bac5d2}.assistSourceTag.online{border-color:rgba(88,220,246,.34);background:rgba(88,220,246,.08);color:#8de9fb}.assistSource small{font-size:8px;color:#758398}.assistManualUse{color:#8de9fb;font-size:10px;font-weight:800}.assistCountCell{text-align:center;vertical-align:middle!important}
      .assistSubmitBox{margin:14px 0;border:1px solid rgba(88,220,246,.22);border-radius:14px;background:linear-gradient(145deg,rgba(14,28,40,.82),rgba(10,18,27,.7));overflow:hidden}.assistSubmitBox>summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 16px;color:#dff8ff}.assistSubmitBox>summary::-webkit-details-marker{display:none}.assistSubmitBox>summary strong{color:#81e8fb;font-size:13px}.assistSubmitBox>summary span{color:#8697aa;font-size:10px}.assistSubmitBox[open]>summary{border-bottom:1px solid rgba(88,220,246,.14);background:rgba(88,220,246,.035)}
      .assistSubmitForm{padding:16px}.assistSubmitGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.assistSubmitGridCompact{max-width:760px}.assistSubmitGrid label{display:flex;flex-direction:column;gap:6px;color:#8f9daf;font-size:10px}.assistSubmitGrid label>span b{color:#f0ba7a}.assistSubmitGrid input,.assistSubmitGrid select{width:100%;min-height:38px;border:1px solid rgba(148,163,184,.2);border-radius:9px;background:#0d1621;color:#e9eef5;padding:0 10px;outline:none}.assistSubmitGrid input:focus,.assistSubmitGrid select:focus{border-color:rgba(88,220,246,.55);box-shadow:0 0 0 3px rgba(88,220,246,.07)}
      .assistAutoImportInfo{margin-top:13px;padding:12px 14px;border:1px solid rgba(88,220,246,.14);border-radius:10px;background:rgba(88,220,246,.045);display:flex;flex-direction:column;gap:3px}.assistAutoImportInfo strong{color:#bceffa;font-size:11px}.assistAutoImportInfo span{color:#c4cfda;font-size:10px}.assistAutoImportInfo small{color:#718096;font-size:9px}.assistAutoAttempt{margin-top:13px;padding:12px 14px;border:1px solid rgba(240,195,111,.22);border-radius:10px;background:rgba(104,61,12,.12);display:flex;align-items:center;justify-content:space-between;gap:12px}.assistAutoAttempt>div{min-width:0}.assistAutoAttempt strong{display:block;color:#f4d99d;font-size:11px}.assistAutoAttempt span{display:block;margin-top:3px;color:#9b8e75;font-size:9px;line-height:1.55}.assistSubmitActions a.primaryBtn{display:inline-flex;align-items:center;justify-content:center;text-decoration:none}.assistSubmitActions a[aria-disabled="true"]{opacity:.55;cursor:not-allowed}
      .assistClipboardSteps{margin-top:14px;padding:12px;border:1px solid rgba(148,163,184,.14);border-radius:11px;background:rgba(5,10,16,.22)}.assistClipboardStep{display:flex;gap:10px;align-items:flex-start;margin:10px 0}.assistClipboardStep>b{flex:none;width:27px;height:27px;border-radius:8px;display:grid;place-items:center;background:rgba(88,220,246,.1);border:1px solid rgba(88,220,246,.28);color:#8de9fb;font-size:11px}.assistClipboardStep strong{display:block;color:#dce9f3;font-size:11px}.assistClipboardStep span{display:block;margin-top:2px;color:#8391a2;font-size:9px;line-height:1.55}.assistShowcaseUrl{margin:8px 0 12px;padding:9px 11px;border-radius:9px;background:#0a1119;border:1px solid rgba(148,163,184,.14);color:#8ea0b3;font-size:9px;word-break:break-all}.assistShowcaseUrl code{color:#bfeaf3}.assistPasteLabel{display:block;margin-top:12px;color:#96a5b6;font-size:9px}.assistPasteLabel>span{display:block;margin-bottom:6px}.assistPasteLabel textarea{width:100%;min-height:108px;resize:vertical;border:1px solid rgba(148,163,184,.2);border-radius:9px;background:#0a1119;color:#dfe8f2;padding:10px;outline:none;font:10px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace}.assistPasteLabel textarea:focus{border-color:rgba(88,220,246,.55);box-shadow:0 0 0 3px rgba(88,220,246,.07)}.assistPasteActions{margin-top:8px}.assistSubmitPrivacy{margin:11px 0 0;color:#748396;font-size:9px;line-height:1.6}.assistSubmitActions{display:flex;align-items:center;gap:12px;margin-top:12px}.assistSubmitActions #assistSubmitStatus{font-size:10px;color:#9fb4c9;word-break:break-word}
            @media(max-width:850px){.assistFilters{grid-template-columns:1fr 1fr}.assistFilterAction{grid-column:span 2}}
      @media(max-width:900px){.assistSubmitGrid{grid-template-columns:repeat(2,minmax(0,1fr))}.assistTable{min-width:900px}}
      @media(max-width:560px){.assistFilters{grid-template-columns:1fr}.assistFilterAction{grid-column:auto}.assistSubmitGrid{grid-template-columns:1fr}.assistSubmitBox>summary{align-items:flex-start;flex-direction:column;gap:3px}}
    `;document.head.appendChild(s);
  }

  function memberKey(m){return String(m?.skeydbId||m?.ingameId||m?.id||m?.canonicalName||m?.name||'unknown')}
  function characterInfo(m){
    const db=window.MorimensData?.db?.records||[];
    const rec=db.find(x=>x.id===m?.skeydbId||x.ingameId===m?.ingameId||x.id===m?.id||x.ingameId===m?.id);
    const loc=rec&&window.MorimensData?.localizedProfile?.(rec);
    const name=zh()?(loc?.name||m?.canonicalName||m?.name||rec?.name||memberKey(m)):(rec?.name||m?.canonicalName||m?.name||memberKey(m));
    return {key:rec?.id||memberKey(m),name,image:rec?.assets?.portrait||m?.image||''};
  }
  function normName(value){return String(value||'').normalize('NFKC').toLowerCase().replace(/[·・:\-_'’“”"\s]/g,'')}
  function safeBaseName(raw){
    const clean=String(raw||'').split('?')[0].split('#')[0],last=clean.split('/').pop()||'';
    try{return decodeURIComponent(last)}catch{return last}
  }
  function imageStem(raw){return safeBaseName(raw).replace(/\.(?:webp|png|jpe?g)$/i,'')}
  function assetPath(asset){
    const raw=asset?.availability?.path||'';
    return raw?raw.replace(/^src\/assets\//,'assets/morimens/'):'';
  }
  function localAssetPath(record){
    const key=record?.assets?.icon,asset=key&&gear.assets?.[key];
    return assetPath(asset);
  }
  function fallbackLocalImage(raw,kind){
    const stem=imageStem(raw);if(!stem)return '';
    if(kind==='wheel'&&/^Weapon_(?:Full|Mini)_[^/]+$/i.test(stem))return /^Weapon_Mini_/i.test(stem)?'assets/morimens/wheels/Mini/'+stem+'.webp':'assets/morimens/wheels/'+stem+'.webp';
    if(kind==='covenant'&&/^Icon_Trinket_[^/]+$/i.test(stem))return 'assets/morimens/covenants/Icon/'+stem+'.webp';
    return '';
  }
  function assetFromEquipment(x,kind){
    const id=String(x?.id||''),stem=imageStem(x?.image),candidates=[id,stem].filter(Boolean);
    for(const key of candidates){
      const asset=gear.assetById.get(key)||gear.assetByBase.get(key);
      if(asset&&(!kind||asset.kind===kind))return asset;
    }
    return null;
  }
  function recordFromAsset(asset,kind){
    const owner=String(asset?.ownerId||'');if(!owner)return null;
    return kind==='wheel'?gear.wheelById.get(owner)||null:kind==='covenant'?gear.covenantById.get(owner)||null:null;
  }
  function wheelRecord(x){
    const id=String(x?.id||''),name=normName(x?.name);
    const direct=gear.wheelById.get(id)||gear.wheels.find(r=>normName(r.name)===name||normName(window.MorimensData?.localizedEntity?.('wheel',r)?.name)===name);
    return direct||recordFromAsset(assetFromEquipment(x,'wheel'),'wheel');
  }
  function covenantRecord(x){
    const id=String(x?.id||''),name=normName(x?.name);
    const direct=gear.covenantById.get(id)||gear.covenants.find(r=>normName(r.name)===name||normName(zhCovenants[r.name])===name);
    return direct||recordFromAsset(assetFromEquipment(x,'covenant'),'covenant');
  }
  function wheelName(x){const r=wheelRecord(x);return r?(window.MorimensData?.localizedEntity?.('wheel',r)?.name||r.name):(window.MorimensData?.localizedEntity?.('wheel',x)?.name||x?.name||String(x?.id||ui('未知命轮','Unknown Wheel')))}
  function covenantName(x){const r=covenantRecord(x),raw=r?.name||x?.name||String(x?.id||ui('未知密契','Unknown Covenant'));return zh()?(zhCovenants[raw]||raw):raw}
  function wheelImage(x){
    const r=wheelRecord(x),a=assetFromEquipment(x,'wheel');
    return localAssetPath(r)||assetPath(a)||fallbackLocalImage(x?.image,'wheel')||x?.image||'';
  }
  function covenantImage(x){
    const r=covenantRecord(x),a=assetFromEquipment(x,'covenant');
    return localAssetPath(r)||assetPath(a)||fallbackLocalImage(x?.image,'covenant')||x?.image||'';
  }
  async function loadGearMetadata(){
    const repo=window.MorimensRepository;if(!repo)return;
    const [aw,w,c,a]=await Promise.allSettled([repo.catalog('awakeners'),repo.catalog('wheels'),repo.catalog('covenants'),repo.index('assets')]);
    gear.awakeners=aw.status==='fulfilled'?(aw.value?.records||[]):[];
    gear.wheels=w.status==='fulfilled'?(w.value?.records||[]):[];
    gear.covenants=c.status==='fulfilled'?(c.value?.records||[]):[];
    gear.assets=a.status==='fulfilled'?(a.value?.assets||{}):{};
    gear.awakenerById=new Map(gear.awakeners.map(r=>[String(r.id),r]));
    gear.wheelById=new Map(gear.wheels.map(r=>[String(r.id),r]));
    gear.covenantById=new Map(gear.covenants.map(r=>[String(r.id),r]));
    gear.assetById=new Map();gear.assetByBase=new Map();
    for(const asset of Object.values(gear.assets||{})){
      const assetId=String(asset?.assetId||'');if(assetId)gear.assetById.set(assetId,asset);
      const base=imageStem(asset?.availability?.path);if(base)gear.assetByBase.set(base,asset);
    }
  }
  function enlightLabel(m){
    const p=Number(m?.potencyLevel);
    if(Number.isFinite(p))return p<=3?(zh()?`${p}启`:`E${p}`):`+${p-3}`;
    const n=Number(m?.enlightenCount);
    if(Number.isFinite(n))return n<=3?(zh()?`${n}启`:`E${n}`):String(m?.progression||m?.enlightenMilestone||n);
    const raw=String(m?.progression||m?.enlightenMilestone||'').trim();
    if(!raw)return ui('未知','Unknown');
    if(!zh()){
      const hit=raw.match(/^(\d+)启$/);
      if(hit)return 'E'+hit[1];
    }
    return raw;
  }
  function statName(attr){
    const raw=String(attr?.name||attr?.id||ui('词条','Stat')).trim();
    if(!zh())return raw;
    if(/[\u3400-\u9fff]/.test(raw))return raw;
    if(statZh[raw])return statZh[raw];
    const key=raw.toUpperCase().replace(/[%/()+.-]+/g,'_').replace(/\s+/g,'_').replace(/_+/g,'_').replace(/^_|_$/g,'');
    if(statZh[key])return statZh[key];
    const baseKey=key.replace(/_(?:PCT|PERCENT|PERCENTAGE)$/,'');
    if(statZh[baseKey])return statZh[baseKey];
    const phrase=[
      [/CRIT(?:ICAL)?[_ ]*RATE/i,'暴击率'],[/CRIT(?:ICAL)?[_ ]*(?:DMG|DAMAGE)/i,'暴击伤害'],
      [/(?:DAMAGE|DMG)[_ ]*AMPLIFICATION/i,'伤害强效'],[/REALM[_ ]*MASTERY/i,'界域精通'],
      [/ALIEMUS[_ ]*REGEN/i,'异质回复'],[/KEYFLARE[_ ]*REGEN/i,'钥令回复'],[/SIGIL[_ ]*YIELD/i,'灵纹获取'],
      [/DEATH[_ ]*RESISTANCE/i,'死亡抗性'],[/POISON[_ ]*INFLICTION/i,'中毒施加'],[/POISON[_ ]*TRIGGER/i,'中毒触发'],
      [/COUNTER[_ ]*GENERATION/i,'反击生成'],[/POISON[_ ]*(?:DMG|DAMAGE)/i,'中毒伤害'],
      [/COUNTER[_ ]*(?:DMG|DAMAGE)/i,'反击伤害'],[/PIERCE[_ ]*(?:DMG|DAMAGE)/i,'穿透伤害'],
      [/PURE[_ ]*(?:DMG|DAMAGE)/i,'纯粹伤害'],[/TENTACLE[_ ]*(?:DMG|DAMAGE)/i,'触腕伤害'],
      [/HEAL(?:ING)?[_ ]*BONUS/i,'治疗加成'],[/EFFECT[_ ]*HIT/i,'效果命中'],[/EFFECT[_ ]*(?:RES|RESISTANCE)/i,'效果抵抗'],
      [/VULNERAB(?:LE|ILITY)/i,'易伤'],[/MAX[_ ]*(?:HP|HEALTH)/i,'最大生命']
    ];
    for(const [re,label] of phrase)if(re.test(raw))return label;
    const tokenMap={ATK:'攻击',ATTACK:'攻击',HP:'生命',HEALTH:'生命',DEF:'防御',DEFENSE:'防御',STR:'力量',STRENGTH:'力量',CRIT:'暴击',CRITICAL:'暴击',POISON:'中毒',COUNTER:'反击',PIERCE:'穿透',PURE:'纯粹',TENTACLE:'触腕',ACTIVE:'主动',FINAL:'最终',BASE:'基础',FIXED:'固定',DAMAGE:'伤害',DMG:'伤害',AMP:'强效',RATE:'率',BONUS:'加成',REGEN:'回复',RESISTANCE:'抗性',RES:'抗性',SHIELD:'护盾',HEAL:'治疗',HEALING:'治疗',SPEED:'速度',ACCURACY:'命中',DODGE:'闪避',PERCENT:'百分比',PERCENTAGE:'百分比',PCT:'百分比',UP:'提升',REALM:'界域',MASTERY:'精通',ALIEMUS:'异质',KEYFLARE:'钥令',SIGIL:'灵纹',YIELD:'获取',DEATH:'死亡',EFFECT:'效果',HIT:'命中',VULNERABILITY:'易伤',VULNERABLE:'易伤',INFLICTION:'施加',GENERATION:'生成',TRIGGER:'触发',REDUCTION:'减免',MAX:'最大'};
    const tokens=key.split('_').filter(Boolean),translated=tokens.map(t=>tokenMap[t]||'');
    if(tokens.length&&translated.every(Boolean))return translated.join('');
    return '其他属性';
  }
  function attrText(attr){
    const name=statName(attr);
    const raw=Number(attr?.value);
    if(!Number.isFinite(raw))return name;
    if(attr?.percentage){
      const v=raw;
      const digits=Math.abs(v)<10?2:1;
      return name+' '+v.toFixed(digits).replace(/\.0+$/,'').replace(/(\.\d*[1-9])0+$/,'$1')+'%';
    }
    return name+' '+String(Number.isInteger(raw)?raw:Number(raw.toFixed(2)));
  }
  function aggregateAttrs(items){
    const map=new Map();
    for(const item of items||[])for(const a of item?.attrs||[]){
      const id=String(a?.id||a?.name||'').trim();if(!id)continue;
      const percentage=!!a?.percentage,key=id+'|'+(percentage?1:0),raw=Number(a?.value);
      const row=map.get(key)||{id,name:a?.name||id,value:0,percentage,percentPoints:percentage,count:0};
      if(Number.isFinite(raw))row.value+=raw;row.count++;map.set(key,row);
    }
    return [...map.values()].sort((a,b)=>statName(a).localeCompare(statName(b),'zh-CN'));
  }
  function aggregateRollAttrs(items){
    const map=new Map();
    for(const item of items||[])for(const a of item?.attrs||[]){
      const rollQuality=a?.rollQuality??a?.roll_quality;
      if(rollQuality==null)continue;
      const id=String(a?.id||a?.name||'').trim();if(!id)continue;
      const percentage=!!a?.percentage,key=id+'|'+(percentage?1:0),raw=Number(a?.value);
      if(!Number.isFinite(raw))continue;
      const row=map.get(key)||{id,name:a?.name||id,value:0,percentage,percentPoints:percentage,count:0};
      row.value+=raw;row.count++;map.set(key,row);
    }
    return [...map.values()].sort((a,b)=>statName(a).localeCompare(statName(b),'zh-CN'));
  }
  function hasRollQuality(items){
    return (items||[]).some(item=>(item?.attrs||[]).some(a=>(a?.rollQuality??a?.roll_quality)!=null));
  }
  function attrsKey(items){return aggregateAttrs(items).map(a=>[a.id,a.value,a.percentage?1:0].join(':')).join(',')}
  function gearKey(items){return (items||[]).map(x=>String(x?.id??x?.name??'')).filter(Boolean).sort().join(',')}
  function structuredProgressionList(value){
    if(value==null||value==='')return [];
    const atom=v=>{
      if(v==null||v==='')return '';
      if(['string','number','boolean'].includes(typeof v))return String(v);
      if(Array.isArray(v))return v.map(atom).filter(Boolean).join('/');
      if(typeof v==='object'){
        const name=v.name??v.id??v.key??v.slot??'';
        const level=v.level??v.lv??v.value??v.rank??v.tier??'';
        if(name!==''&&level!=='')return String(name)+' '+String(level);
        if(name!=='')return String(name);
        const simple=Object.entries(v).filter(([,x])=>x==null||['string','number','boolean'].includes(typeof x));
        if(simple.length)return simple.map(([k,x])=>k+': '+String(x??'')).join(' · ');
        try{return JSON.stringify(v)}catch{return ''}
      }
      return '';
    };
    if(Array.isArray(value))return value.map(atom).filter(Boolean);
    if(typeof value==='object'){
      // For map-like structured skill data, preserve each entry as one list item.
      const entries=Object.entries(value);
      if(entries.length&&entries.every(([,v])=>v==null||['string','number','boolean'].includes(typeof v))){
        return entries.map(([k,v])=>k+': '+String(v??''));
      }
    }
    const one=atom(value);
    return one?[one]:[];
  }
  function configKey(uid,m){
    const cov=m?.covenants||(m?.covenant?[m.covenant]:[]);
    const trinkets=m?.trinkets||[];
    return [uid,memberKey(m),m?.level??'',m?.potencyLevel??m?.enlightenCount??m?.progression??'',gearKey(m?.wheels||m?.weapons),gearKey(cov),attrsKey(trinkets)].join('|');
  }
  function mergeByUid(base,overlay){
    if(!overlay?.records?.length)return base;
    const map=new Map();let anon=0;
    for(const r of base?.records||[]){const uid=String(r?.uid??'');map.set(uid||`__base_${anon++}`,r)}
    for(const r of overlay.records||[]){const uid=String(r?.uid??'');if(uid)map.set(uid,r)}
    const records=[...map.values()];return {...base,records,recordCount:records.length};
  }
  // slim per-season data (borrowed Assist members only, built by scripts/build_assist_index.mjs): ~0.4 MB instead of several MB of usage chunks.
  // Used only while it was built from the manifest entry's current data; otherwise the full dataset below is loaded.
  let slimIndexPromise=null;
  const slimMatch=(x,isCur)=>JSON.stringify({recordCount:x.recordCount??null,dataUpdatedAt:x.dataUpdatedAt??null,revision:(isCur&&manifest.usageIndex?.revision)||x.revision||null});
  async function slimDataset(key,entry,isCur){
    try{
      slimIndexPromise=slimIndexPromise||fetch('data/morimens/eremora/assist/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
      const item=(await slimIndexPromise)?.items?.[key];
      if(!item||JSON.stringify(item.match)!==slimMatch(entry,isCur))return null;
      const r=await fetch(item.path+'?v='+encodeURIComponent(String(item.match?.revision||item.match?.dataUpdatedAt||item.match?.recordCount||'')),{cache:'default'});
      if(!r.ok)return null;
      const d=await r.json();
      for(const rec of d.records||[])for(const w of rec.waves||[])for(const t of w.teams||[])if(t.mi){t.members=t.mi.map(i=>d.pool[i]);delete t.mi}
      for(const [uid,name] of Object.entries(d.names||{}))if(!playerNames.has(uid))playerNames.set(uid,cleanPlayerName(name));
      for(const [tid,can] of Object.entries(d.tids||{})){if(!gear.showcaseTidByCanonical.has(can))gear.showcaseTidByCanonical.set(can,tid);if(!gear.showcaseCanonicalByTid.has(tid))gear.showcaseCanonicalByTid.set(tid,can)}
      return d;
    }catch{return null}
  }
  async function datasetFor(id){
    const key=String(id);if(cache.has(key))return cache.get(key);
    const loader=window.MorimensDtideDataLoader;if(!loader?.loadDataset)throw new Error('D-Zone loader unavailable');
    // '69-postbug' is a snapshot entry (final Top 2000 after the fix); plain ids match the main entry of the season
    const entry=manifest.availableSeasons?.find(x=>key.includes('-')?String(x.snapshotId)===key:(String(x.seasonId)===key&&!x.snapshotId));
    if(!entry)throw new Error('Season '+key+' unavailable');
    const isCur=Number(id)===Number(manifest.currentSeason)&&!entry.snapshotId;
    const slim=await slimDataset(key,entry,isCur);
    if(slim){cache.set(key,slim);return slim}
    const source=Number(id)===Number(manifest.currentSeason)&&manifest.usageIndex?.path?manifest.usageIndex.path:entry.path;
    const base=await loader.loadDataset(source);
    let merged=base;
    if(Number(id)===Number(manifest.currentSeason)&&manifest.currentOverlay?.path&&Number(manifest.currentOverlay.seasonId)===Number(id)){
      const overlay=await loader.loadDataset(manifest.currentOverlay.path).catch(()=>null);
      merged=mergeByUid(base,overlay);
    }
    cache.set(key,merged);return merged;
  }
  async function bundleFor(id){
    // Season 69 = pre-bug stack + post-bug final Top 2000 (events are de-duplicated by battle id)
    const one=async sid=>sid==='69'
      ?[{seasonId:'69',data:await datasetFor('69')},{seasonId:'69',data:await datasetFor('69-postbug').catch(()=>null)}].filter(x=>x.data)
      :[{seasonId:sid,data:await datasetFor(sid)}];
    if(String(id)==='all')return (await Promise.all(seasonIds().map(one))).flat();
    return one(String(id));
  }

  function indexShowcaseTids(bundle){
    for(const {data} of bundle||[])for(const record of data?.records||[])for(const wave of record?.waves||[])for(const team of wave?.teams||[])for(const member of team?.members||[]){
      const tid=String(member?.id??'').trim(),canonical=String(member?.skeydbId??characterInfo(member)?.key??'').trim();
      if(!/^\d+$/.test(tid)||!canonical)continue;
      if(!gear.showcaseTidByCanonical.has(canonical))gear.showcaseTidByCanonical.set(canonical,tid);
      if(!gear.showcaseCanonicalByTid.has(tid))gear.showcaseCanonicalByTid.set(tid,canonical);
    }
  }
  async function loadTop1000Names(){
    const loader=window.MorimensDtideDataLoader;if(!loader?.loadJson)return;
    const docs=await Promise.all(['68','69'].map(id=>loader.loadJson('data/morimens/eremora/top1000/'+id+'.json',{fresh:false}).catch(()=>null)));
    for(const doc of docs)for(const user of doc?.users||[]){
      const uid=String(user?.uid??'').trim(),name=cleanPlayerName(user?.player||user?.name||'');
      if(uid&&name)playerNames.set(uid,name);
    }
  }
  function indexPlayerNames(bundle){
    for(const {data} of bundle)for(const record of data?.records||[]){
      const uid=String(record?.uid??'').trim(),name=cleanPlayerName(record?.player||record?.name||'');
      if(uid&&name)playerNames.set(uid,name);
    }
  }
  function extract(bundle){
    indexPlayerNames(bundle);
    const out=new Map(),seen=new Set();
    for(const {seasonId,data} of bundle){
      for(const record of data?.records||[]){
        const borrower=String(record?.uid??'').trim();
        for(const [wi,wave] of (record?.waves||[]).entries())for(const [ti,team] of (wave?.teams||[]).entries())for(const member of team?.members||[]){
          if(!member?.borrowed)continue;
          const uid=String(member?.assistUid??member?.assist_uid??'').trim();
          if(!uid||uid==='0'||uid===borrower)continue;
          const char=characterInfo(member),battle=String(team?.battleUuid||team?.battle_uuid||team?.wid||'').trim();
          const fallback=[borrower,wi,ti,team?.stageId||team?.stageName||'',team?.clearType||'',team?.score??''].join(':');
          const event=[seasonId,borrower,uid,battle||fallback,String(wave?.wave??wi+1),char.key].join('|');
          if(seen.has(event))continue;seen.add(event);
          const key=configKey(uid,member);
          let row=out.get(key);
          if(!row){
            const wheels=(member?.wheels||member?.weapons||[]).map(x=>{const r=wheelRecord(x);return {id:String(r?.id??x?.id??x?.name??''),name:wheelName(x),image:wheelImage(x),level:x?.level??null,enhanceLevel:x?.enhanceLevel??x?.enhance_level??null}}).filter(x=>x.id||x.name);
            const covs=(member?.covenants||(member?.covenant?[member.covenant]:[])).map(x=>{const r=covenantRecord(x);return {id:String(r?.id??x?.id??x?.name??''),name:covenantName(x),image:covenantImage(x),count:x?.count??null}}).filter(x=>x.id||x.name);
            const trinkets=(member?.trinkets||[]).map(x=>({id:String(x?.id??x?.name??''),name:String(x?.name||x?.id||ui('密契','Covenant')),image:fallbackLocalImage(x?.image,'covenant')||x?.image||'',slot:x?.slot??null,level:x?.level??null,enhanceLevel:x?.enhanceLevel??x?.enhance_level??null,attrs:(x?.attrs||[]).map(a=>({id:a?.id,name:a?.name,value:a?.value,percentage:!!a?.percentage,rollQuality:a?.rollQuality??a?.roll_quality??null}))}));
            row={uid,player:playerNames.get(uid)||'',characterKey:char.key,characterName:char.name,characterImage:char.image,level:member?.level??null,enlightenment:enlightLabel(member),wheels,covenants:covs,trinkets,finalAttrs:hasRollQuality(trinkets)?aggregateRollAttrs(trinkets):aggregateAttrs(trinkets),count:0,borrowers:new Set(),seasons:new Set()};
            out.set(key,row);
          }
          if(!row.player&&playerNames.has(uid))row.player=playerNames.get(uid);
          row.count++;row.seasons.add(String(seasonId));if(borrower)row.borrowers.add(borrower);
        }
      }
    }
    return [...out.values()].sort((a,b)=>b.count-a.count||b.borrowers.size-a.borrowers.size||a.uid.localeCompare(b.uid,'en',{numeric:true})||a.characterName.localeCompare(b.characterName,zh()?'zh-CN':'en-US'));
  }
  function utf8ToBase64(value){
    const bytes=new TextEncoder().encode(String(value)),chunk=0x8000,parts=[];
    for(let i=0;i<bytes.length;i+=chunk)parts.push(String.fromCharCode(...bytes.subarray(i,i+chunk)));
    return btoa(parts.join(''));
  }
  function base64ToUtf8(value){
    const bin=atob(String(value||'')),bytes=Uint8Array.from(bin,ch=>ch.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  function extractSubmission(comment){
    const text=String(comment||''),needle=SUBMISSION_MARKER+':',idx=text.indexOf(needle);
    if(idx<0)return null;
    const token=(text.slice(idx+needle.length).match(/[A-Za-z0-9+/=]+/)||[])[0];
    if(!token)return null;
    try{return JSON.parse(base64ToUtf8(token))}catch{return null}
  }
  function awakenerImage(rec,fallback=''){
    if(!rec)return String(fallback||'');
    const assetKey=rec?.assets?.icon,asset=assetKey&&gear.assets?.[assetKey];
    const indexedPath=String(asset?.availability?.path||'');
    const indexedBase=safeBaseName(indexedPath);
    if(indexedBase)return 'assets/morimens/portraits/'+indexedBase.replace(/\.(?:png|jpe?g|webp)$/i,'.webp');
    const assetId=String(asset?.assetId||'').trim();
    if(assetId)return 'assets/morimens/portraits/'+assetId.toLowerCase().replace(/[^a-z0-9-]+/g,'-')+'.webp';
    return String(fallback||'');
  }
  function displayAwakener(rec,fallback=''){
    if(!rec)return {key:'',name:ui('未知角色','Unknown'),image:String(fallback||'')};
    const loc=window.MorimensData?.localizedProfile?.(rec)||{};
    const name=zh()?(loc.name||rec.localizedName||rec.zhName||rec.name||rec.id):(rec.name||loc.name||rec.id);
    return {key:String(rec.id||''),name:String(name||rec.id||''),image:awakenerImage(rec,fallback)};
  }
  function manualKey(row){return [row.uid,row.characterKey].join('|')}
  function manualRowFromPayload(payload,meta={}){
    if(!payload||![1,2,3,4].includes(Number(payload.version)))return null;
    const uid=String(payload.uid||'').trim();
    if(!/^\d{5,20}$/.test(uid))return null;

    if([2,3,4].includes(Number(payload.version))){
      const charId=String(payload.characterId||payload.awaker?.id||'');
      const res=String(payload.awaker?.res||'').replace(/_AF$/i,'').toUpperCase();
      const rawName=normName(payload.awaker?.name||'');
      const canonical=String(payload.canonicalId||gear.showcaseCanonicalByTid.get(charId)||'');
      const charRec=gear.awakenerById.get(canonical)||gear.awakeners.find(r=>String(r.ingameId||'').toUpperCase()===res||normName(r.name)===rawName)||null;
      const showcaseFallback=String(payload.awaker?.image||payload.awaker?.mini||'');
      const char=charRec?displayAwakener(charRec,showcaseFallback):{
        key:charId,
        name:String(payload.awaker?.name||charId||ui('未知角色','Unknown Awakener')),
        image:showcaseFallback
      };
      if(!char.key)return null;

      const wheels=(Array.isArray(payload.weapons)?payload.weapons:[]).map(x=>{
        const rec=wheelRecord(x);
        return {
          id:String(rec?.id??x?.id??x?.name??''),
          name:wheelName(x),
          image:wheelImage(x),
          level:x?.level??null,
          enhanceLevel:x?.enhanceLevel??x?.enhance_level??null
        };
      }).filter(x=>x.id||x.name);

      const covenants=(Array.isArray(payload.suits)?payload.suits:[]).map(x=>{
        const rec=covenantRecord(x);
        return {
          id:String(rec?.id??x?.id??x?.name??''),
          name:covenantName(x),
          image:covenantImage(x),
          count:x?.count??null
        };
      }).filter(x=>x.id||x.name);

      const attrs=(Array.isArray(payload.attrs)?payload.attrs:[]).map(a=>{
        const raw=Number(a?.value);if(!Number.isFinite(raw))return null;
        return {
          id:String(a?.id??a?.name??''),
          name:String(a?.name??a?.id??''),
          value:raw,
          percentage:!!a?.percentage,
          percentPoints:!!a?.percentage
        };
      }).filter(a=>a?.id||a?.name);

      const player=cleanPlayerName(payload.player||'').slice(0,30);
      if(player)playerNames.set(uid,player);
      return {
        uid,
        player:player||playerNames.get(uid)||'',
        characterKey:char.key,
        characterName:char.name,
        characterImage:char.image,
        level:payload.level??null,
        enlightenment:String(payload.enlightenmentLabel||'').trim()||enlightLabel({potencyLevel:payload.potencyLevel}),
        wheels,
        covenants,
        trinkets:Array.isArray(payload.trinkets)?payload.trinkets:[],
        finalAttrs:Number(payload.version)>=3&&Array.isArray(payload.trinkets)?aggregateRollAttrs(payload.trinkets):[],
        needsReimport:Number(payload.version)<3,
        count:null,
        borrowers:new Set(),
        seasons:new Set(),
        manual:true,
        source:'showcase',
        submittedAt:String(meta.insertedAt||payload.fetchedAt||payload.submittedAt||''),
        commentId:String(meta.objectId||''),
        _payload:payload
      };
    }

    // Legacy V1 submissions remain readable for backward compatibility.
    const charRec=gear.awakenerById.get(String(payload.characterId||''));if(!charRec)return null;
    const char=displayAwakener(charRec);
    const wheelRec=gear.wheelById.get(String(payload.wheelId||''));if(!wheelRec)return null;
    const covRec=gear.covenantById.get(String(payload.covenantId||''));if(!covRec)return null;
    const level=Math.max(1,Math.min(100,Number(payload.level)||1));
    const wheelStack=Math.max(0,Math.min(12,Number(payload.wheelStack)||0));
    const attrMap=new Map();
    for(const a of (Array.isArray(payload.attrs)?payload.attrs:[]).slice(0,8)){
      const value=Number(a?.value);if(!Number.isFinite(value))continue;
      const name=String(a?.name||'').trim().slice(0,40);if(!name)continue;
      const percentage=!!a?.percentage,key=name+'|'+(percentage?1:0),prev=attrMap.get(key)||{id:name,name,value:0,percentage,percentPoints:percentage};
      prev.value+=value;attrMap.set(key,prev);
    }
    const attrs=[...attrMap.values()];
    const wheel={id:String(wheelRec.id),name:wheelName(wheelRec),image:wheelImage(wheelRec),level:null,enhanceLevel:wheelStack};
    const cov={id:String(covRec.id),name:covenantName(covRec),image:covenantImage(covRec),count:6};
    const player=cleanPlayerName(payload.player||'').slice(0,30);
    if(player)playerNames.set(uid,player);
    return {
      uid,player:player||playerNames.get(uid)||'',characterKey:char.key,characterName:char.name,characterImage:char.image,
      level,enlightenment:String(payload.enlightenment||ui('未知','Unknown')).slice(0,20),
      skills:[],
      soulforge:[],
      wheels:[wheel],covenants:[cov],trinkets:[],finalAttrs:attrs,
      count:null,borrowers:new Set(),seasons:new Set(),manual:true,source:'online',
      submittedAt:String(meta.insertedAt||payload.submittedAt||''),commentId:String(meta.objectId||'')
    };
  }
  async function loadManualRows(){
    const collected=[];let pageNo=1,totalPages=1;
    try{
      try{
        const archivedResponse=await fetch('data/morimens/community/assist.json',{cache:'no-cache'});
        if(archivedResponse.ok){
          const archived=await archivedResponse.json();
          for(const item of Array.isArray(archived?.records)?archived.records:[]){
            const row=manualRowFromPayload(item?.payload,{insertedAt:item?.submittedAt,objectId:item?.commentId});
            if(row)collected.push(row);
          }
        }
      }catch(error){console.warn('Archived Assist submissions unavailable',error)}
      do{
        const url=WALINE_SERVER+'/api/comment?path='+encodeURIComponent(SUBMISSION_PATH)+'&page='+pageNo+'&pageSize=100&sortBy=insertedAt_desc&lang=zh-CN';
        const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw new Error('HTTP '+response.status);
        const payload=await response.json();if(payload?.errno)throw new Error(payload.errmsg||('Waline errno '+payload.errno));
        const box=payload?.data&&typeof payload.data==='object'&&!Array.isArray(payload.data)?payload.data:payload;
        const items=Array.isArray(box?.data)?box.data:Array.isArray(payload?.data)?payload.data:[];
        for(const item of items){
          const parsed=extractSubmission(item?.orig||item?.comment),row=manualRowFromPayload(parsed,{insertedAt:item?.insertedAt,objectId:item?.objectId});
          if(row)collected.push(row);
        }
        totalPages=Math.min(20,Math.max(1,Number(box?.totalPages)||1));pageNo++;
      }while(pageNo<=totalPages);
      const latest=new Map();
      for(const row of collected){
        const key=manualKey(row),old=latest.get(key);
        if(!old||String(row.submittedAt||'')>String(old.submittedAt||''))latest.set(key,row);
      }
      manualRows=[...latest.values()];
    }catch(e){
      console.warn('Online assist submissions unavailable',e);
      // Keep successfully loaded GitHub archive even when Waline is temporarily unavailable.
      const latest=new Map();
      for(const row of collected){
        const key=manualKey(row),old=latest.get(key);
        if(!old||String(row.submittedAt||'')>String(old.submittedAt||''))latest.set(key,row);
      }
      manualRows=[...latest.values()];
    }
    return manualRows;
  }
  function mergeManual(base){
    const showcase=new Map(),legacy=[];
    for(const row of manualRows){
      if(row?.source==='showcase')showcase.set(manualKey(row),row);
      else legacy.push(row);
    }

    const observedByKey=new Map();
    for(const row of base||[]){
      const key=manualKey(row),bucket=observedByKey.get(key)||[];
      bucket.push(row);observedByKey.set(key,bucket);
    }

    const out=[];
    const consumed=new Set();
    for(const [key,imported] of showcase){
      const observed=observedByKey.get(key)||[];
      const borrowers=new Set(),seasons=new Set();
      let count=0,player=imported.player||'';
      for(const row of observed){
        const n=Number(row.count);if(Number.isFinite(n))count+=n;
        for(const uid of row.borrowers||[])borrowers.add(uid);
        for(const season of row.seasons||[])seasons.add(season);
        if(!player&&row.player)player=row.player;
      }
      out.push({
        ...imported,
        player,
        count,
        borrowers,
        seasons,
        manual:false,
        imported:true,
        source:'showcase'
      });
      consumed.add(key);
    }

    for(const row of base||[])if(!consumed.has(manualKey(row)))out.push(row);
    // Keep legacy hand-entered rows readable, but they are not treated as observed usage.
    out.push(...legacy);

    return out.sort((a,b)=>{
      if(!!a.imported!==!!b.imported)return a.imported?-1:1;
      if(!!a.manual!==!!b.manual)return a.manual?-1:1;
      const ac=Number.isFinite(Number(a.count))?Number(a.count):-1,bc=Number.isFinite(Number(b.count))?Number(b.count):-1;
      return bc-ac||String(b.submittedAt||'').localeCompare(String(a.submittedAt||''))||a.uid.localeCompare(b.uid,'en',{numeric:true});
    });
  }
  function populateSubmitForm(){
    const char=$('assistSubmitCharacter');if(!char)return;
    const current=char.value;
    const options=gear.awakeners.map(r=>{
      const shown=displayAwakener(r),tid=gear.showcaseTidByCanonical.get(String(r.id));
      return tid?{tid,canonical:String(r.id),name:shown.name}:null;
    }).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name,zh()?'zh-CN':'en'));
    char.innerHTML='<option value="">'+ui('请选择助战角色','Select Awakener')+'</option>'+options.map(x=>'<option value="'+esc(x.tid)+'" data-canonical="'+esc(x.canonical)+'">'+esc(x.name)+'</option>').join('');
    if([...char.options].some(o=>o.value===current))char.value=current;
    updateShowcaseUrlPreview();
  }
  function aggregateShowcaseAttrs(trinkets){
    const map=new Map();
    for(const item of Array.isArray(trinkets)?trinkets:[])for(const a of Array.isArray(item?.attrs)?item.attrs:[]){
      const rollQuality=a?.roll_quality??a?.rollQuality;
      if(rollQuality==null)continue;
      const id=String(a?.id??a?.name??'').trim();if(!id)continue;
      const raw=Number(a?.value);if(!Number.isFinite(raw))continue;
      const percentage=!!a?.percentage,key=id+'|'+(percentage?1:0);
      const row=map.get(key)||{id,name:String(a?.name||id),value:0,percentage};
      row.value+=raw;
      map.set(key,row);
    }
    return [...map.values()].sort((a,b)=>statName(a).localeCompare(statName(b),'zh-CN'));
  }
  function normalizeShowcasePayload(uid,tid,data){
    if(!data||typeof data!=='object'||!data.awaker)throw new Error(ui('Showcase 返回缺少角色数据','Showcase response has no Awakener data'));
    const awakerId=String(data.awaker?.id??'');
    if(!awakerId)throw new Error(ui('Showcase 返回缺少角色 ID','Showcase response has no Awakener ID'));
    if(String(tid)!==awakerId)throw new Error(ui('返回角色与所选角色不一致','Returned Awakener does not match the selected one'));
    return {
      version:4,
      source:'eremora-showcase',
      uid:String(uid),
      player:playerNames.get(String(uid))||'',
      characterId:awakerId,
      canonicalId:gear.showcaseCanonicalByTid.get(awakerId)||'',
      awaker:{
        id:data.awaker?.id,
        name:data.awaker?.name,
        image:data.awaker?.image||data.awaker?.mini||'',
        mini:data.awaker?.mini||'',
        res:data.awaker?.res||''
      },
      level:data.level??null,
      potencyLevel:data.potency_level??null,
      weapons:(Array.isArray(data.weapons)?data.weapons:[]).map(x=>({
        id:x?.id,
        name:x?.name,
        image:x?.image,
        level:x?.level??null,
        enhanceLevel:x?.enhance_level??x?.enhanceLevel??null
      })),
      suits:(Array.isArray(data.suits)?data.suits:[]).map(x=>({
        id:x?.id,
        name:x?.name,
        image:x?.image,
        count:x?.count??null
      })),
      trinkets:(Array.isArray(data.trinkets)?data.trinkets:[]).map(x=>({
        id:x?.id,
        name:x?.name,
        image:x?.image,
        slot:x?.slot??null,
        level:x?.level??null,
        enhanceLevel:x?.enhance_level??x?.enhanceLevel??null,
        breakLevel:x?.break_level??x?.breakLevel??null,
        suitId:x?.suit_id??x?.suitId??null,
        attrs:(Array.isArray(x?.attrs)?x.attrs:[]).map(a=>({
          id:a?.id,
          name:a?.name,
          value:a?.value,
          percentage:!!a?.percentage,
          rollQuality:a?.roll_quality??a?.rollQuality??null
        }))
      })),
      attrs:aggregateShowcaseAttrs(data.trinkets),
      fetchedAt:new Date().toISOString()
    };
  }

  async function persistShowcasePayload(payload){
    const comment=SUBMISSION_MARKER+':'+utf8ToBase64(JSON.stringify(payload));
    const response=await fetch(WALINE_SERVER+'/api/comment?lang=zh-CN',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        nick:payload.player||'Eremora Showcase',
        mail:'',
        link:'',
        comment,
        url:SUBMISSION_PATH,
        ua:navigator.userAgent||''
      })
    });
    if(!response.ok)throw new Error('Waline HTTP '+response.status);
    const result=await response.json();
    if(result?.errno)throw new Error(result.errmsg||('Waline errno '+result.errno));
    return result;
  }
  async function tryDirectAutoImport(){
    const status=$('assistSubmitStatus'),button=$('assistAutoImportAttempt');
    const values=validateShowcaseSelection(showcaseFormValues());
    if(button)button.disabled=true;
    try{
      if(status)status.textContent=ui('正在尝试读取 Eremora Showcase…','Trying Eremora Showcase…');
      const response=await fetch(showcaseUrl(values.uid,values.tid),{
        method:'GET',
        mode:'cors',
        credentials:'include',
        cache:'no-store',
        redirect:'follow',
        headers:{Accept:'application/json'}
      });
      if(!response.ok)throw new Error('Showcase HTTP '+response.status);
      const data=await response.json();
      await importShowcaseData(data,'direct-showcase');
      if(status)status.textContent=ui('Showcase 自动导入成功。技能、灵塑不在导入范围内。','Showcase import succeeded. Skills/soulforge are not included.');
    }catch(e){
      console.warn('Direct Showcase import failed',e);
      if(status)status.textContent=ui(
        '自动导入失败（通常是 CORS / Cloudflare）。请使用下面的 Showcase 数据页复制 JSON 后导入。',
        'Automatic import failed (usually CORS / Cloudflare). Use the Showcase data-page clipboard fallback below.'
      );
    }finally{
      if(button)button.disabled=false;
    }
  }

  function showcaseFormValues(){
    const uid=String($('assistSubmitUid')?.value||'').trim();
    const tid=String($('assistSubmitCharacter')?.value||'').trim();
    return {uid,tid};
  }
  function showcaseUrl(uid,tid){
    return 'https://eremora.com/api/showcase?uid='+encodeURIComponent(uid)+'&tid='+encodeURIComponent(tid);
  }
  function validateShowcaseSelection(values){
    const uid=String(values?.uid||'').trim(),tid=String(values?.tid||'').trim();
    if(!/^\d{5,20}$/.test(uid))throw new Error(ui('请先填写正确的玩家 UID','Enter a valid player UID first'));
    if(!tid||!gear.showcaseCanonicalByTid.has(tid))throw new Error(ui('请先选择有效的助战角色','Select a valid Assist Awakener first'));
    return {uid,tid};
  }
  function updateShowcaseUrlPreview(){
    const preview=$('assistShowcaseUrlPreview'),link=$('assistOpenShowcase');
    const values=showcaseFormValues();
    const valid=/^\d{5,20}$/.test(values.uid)&&values.tid&&gear.showcaseCanonicalByTid.has(values.tid);
    if(valid){
      const url=showcaseUrl(values.uid,values.tid);
      if(preview){preview.innerHTML='<code>'+esc(url)+'</code>';preview.dataset.url=url}
      if(link){link.href=url;link.setAttribute('aria-disabled','false')}
    }else{
      if(preview){preview.textContent=ui('请先填写 UID 并选择助战角色。','Enter a UID and select an Assist Awakener first.');delete preview.dataset.url}
      if(link){link.href='#';link.setAttribute('aria-disabled','true')}
    }
  }
  function openShowcasePage(event){
    const status=$('assistSubmitStatus');
    try{
      const values=validateShowcaseSelection(showcaseFormValues());
      const url=showcaseUrl(values.uid,values.tid),link=$('assistOpenShowcase');
      if(link)link.href=url;
      updateShowcaseUrlPreview();
      if(status)status.textContent=ui('正在打开 Eremora 数据页；复制 JSON 后返回本页导入。','Opening the Eremora data page. Copy the JSON and return here to import it.');
      // assistOpenShowcase is an <a target="_blank">. Let native navigation run after this delegated handler.
      return true;
    }catch(e){
      event?.preventDefault?.();
      if(status)status.textContent=e?.message||String(e);
      return false;
    }
  }
  async function copyUrlText(url,successText){
    let copied=false;
    if(navigator.clipboard?.writeText){
      try{await navigator.clipboard.writeText(url);copied=true}catch(_){}
    }
    if(!copied){
      const ta=document.createElement('textarea');
      ta.value=url;ta.style.position='fixed';ta.style.left='-9999px';ta.style.top='0';
      document.body.appendChild(ta);ta.focus();ta.select();ta.setSelectionRange(0,ta.value.length);
      try{copied=!!document.execCommand('copy')}catch(_){}
      ta.remove();
    }
    if(!copied)window.prompt(ui('浏览器禁止自动复制，请手动复制这个地址：','Automatic copy is blocked. Copy this URL manually:'),url);
    return copied;
  }
  async function copyShowcaseUrl(){
    const status=$('assistSubmitStatus');
    try{
      const values=validateShowcaseSelection(showcaseFormValues()),url=showcaseUrl(values.uid,values.tid),copied=await copyUrlText(url);
      if(status)status.textContent=copied?ui('Showcase 地址已复制。','Showcase URL copied.'):ui('已显示 Showcase 地址，请手动复制。','Showcase URL shown for manual copy.');
    }catch(e){
      if(status)status.textContent=ui('复制失败：','Copy failed: ')+(e?.message||String(e));
    }
  }
  function parseShowcaseText(input){
    let text=String(input==null?'':input).replace(/^\uFEFF/,'').trim();
    if(!text)throw new Error(ui('剪贴板中没有可导入的数据','Clipboard contains no importable data'));
    if(/^https?:\/\/eremora\.com\/api\/showcase\?/i.test(text)&&!text.includes('{')){
      throw new Error(ui('你复制的是 Showcase 地址，不是 JSON 数据。请打开该地址后复制页面中的 JSON。','You copied the Showcase URL, not the JSON. Open the URL and copy the JSON shown on the page.'));
    }
    text=text.replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'').trim();
    try{return JSON.parse(text)}catch(_){}
    const first=text.indexOf('{'),last=text.lastIndexOf('}');
    if(first>=0&&last>first){
      const candidate=text.slice(first,last+1);
      try{return JSON.parse(candidate)}catch(_){}
    }
    throw new Error(ui('无法解析为 Showcase JSON','Could not parse Showcase JSON'));
  }
  async function importShowcaseData(data,origin){
    const status=$('assistSubmitStatus'),button=$('assistClipboardImport');
    const values=validateShowcaseSelection(showcaseFormValues());
    if(button)button.disabled=true;
    try{
      if(status)status.textContent=ui('已读取 Showcase，正在校验并导入…','Showcase read. Validating and importing…');
      const payload=normalizeShowcasePayload(values.uid,values.tid,data);
      payload.importMethod=origin||'clipboard';
      const candidate=manualRowFromPayload(payload,{insertedAt:payload.fetchedAt});
      const key=candidate?manualKey(candidate):'';
      const existed=!!key&&(manualRows.some(row=>manualKey(row)===key)||rows.some(row=>manualKey(row)===key));
      payload.updateExisting=existed;
      await persistShowcasePayload(payload);
      const imported=manualRowFromPayload(payload,{insertedAt:payload.fetchedAt});
      if(imported)manualRows=[imported,...manualRows.filter(row=>manualKey(row)!==manualKey(imported))];
      if(status)status.textContent=existed
        ?ui('Showcase 配置已更新，历史融灾使用次数保持不变。技能、灵塑不包含在导入中。','Showcase build updated; historical usage was preserved. Skills/soulforge are not imported.')
        :ui('Showcase 配置已导入。技能、灵塑不包含在导入中。','Showcase imported. Skills/soulforge are not included.');
      const paste=$('assistPasteShowcase');if(paste)paste.value='';
      await load(activeSeason);
    }finally{
      if(button)button.disabled=false;
    }
  }
  async function importShowcaseText(text,origin){
    const data=parseShowcaseText(text);
    if(!data?.awaker)throw new Error(ui('粘贴内容不是有效的 Eremora Showcase JSON','Pasted content is not valid Eremora Showcase JSON'));
    return importShowcaseData(data,origin||'clipboard');
  }
  async function importPastedShowcase(){
    const status=$('assistSubmitStatus'),area=$('assistPasteShowcase');
    try{
      validateShowcaseSelection(showcaseFormValues());
      const text=String(area?.value||'').trim();
      if(!text)throw new Error(ui('请先粘贴 Showcase JSON','Paste Showcase JSON first'));
      if(status)status.textContent=ui('正在导入已粘贴 Showcase JSON…','Importing pasted Showcase JSON…');
      await importShowcaseText(text,'paste-button');
    }catch(e){
      console.error('Pasted Showcase import failed',e);
      if(status)status.textContent=ui('粘贴内容导入失败：','Pasted Showcase import failed: ')+(e?.message||String(e));
    }
  }
  function clearPastedShowcase(){
    const area=$('assistPasteShowcase'),status=$('assistSubmitStatus');
    if(area){area.value='';area.focus()}
    if(status)status.textContent=ui('已清空粘贴内容。','Pasted content cleared.');
  }
  async function readClipboardAndImport(){
    const status=$('assistSubmitStatus');
    try{
      validateShowcaseSelection(showcaseFormValues());
      if(!navigator.clipboard?.readText)throw new Error(ui('当前浏览器不支持网页直接读取剪贴板','This browser cannot read the clipboard directly'));
      if(status)status.textContent=ui('正在读取剪贴板中的 Showcase JSON…','Reading Showcase JSON from clipboard…');
      const text=await navigator.clipboard.readText();
      await importShowcaseText(text,'clipboard-read');
    }catch(e){
      console.error('Showcase clipboard import failed',e);
      const area=$('assistPasteShowcase');
      if(area){area.focus();try{area.scrollIntoView({behavior:'smooth',block:'center'})}catch(_){}}
      if(status)status.textContent=ui(
        '无法直接读取剪贴板。请在下方粘贴 Showcase JSON，然后点击“导入已粘贴 JSON”。',
        'Could not read the clipboard. Paste Showcase JSON below, then click “Import pasted JSON”.'
      );
    }
  }
  async function handleShowcasePaste(event){
    const status=$('assistSubmitStatus'),area=$('assistPasteShowcase');
    const text=event.clipboardData?.getData('text/plain')||'';
    if(!text)return;
    event.preventDefault();
    if(area)area.value=text;
    try{
      if(status)status.textContent=ui('检测到 Showcase JSON，正在自动导入…','Showcase JSON detected. Importing…');
      await importShowcaseText(text,'paste');
    }catch(e){
      console.error('Showcase paste import failed',e);
      if(status)status.textContent=ui('粘贴导入失败：','Paste import failed: ')+(e?.message||String(e));
    }
  }

  function localizeAssistStaticUi(){
    const root=$('morimensAssistPanel');if(!root)return;
    const setText=(el,cn,en)=>{if(el)el.textContent=ui(cn,en)};
    const bySel=sel=>root.querySelector(sel);
    setText($('morimensAssistTitle'),'互助助战列表','Assist List');
    setText($('morimensAssistLead'),
      '整理第'+seasonRange().cn+'期融灾记录中实际被借用的助战配置（随融灾榜单自动同步）。按助战提供者 UID 与角色配装聚合，统计被使用次数。',
      'Aggregates Assist builds actually borrowed in D-Zone Seasons '+seasonRange().en+' (synced automatically with the D-Zone leaderboard), grouped by provider UID and Awakener build with observed use counts.'
    );
    if($('morimensAssistStatus')&&!initialized)setText($('morimensAssistStatus'),'等待载入','Waiting to load');

    const scope=bySel('.assistImportScopeNotice');
    if(scope)scope.innerHTML=zh()
      ?'<strong>导入说明：</strong>当前助战导入仅使用 <b>Eremora Showcase</b>，包含等级、启灵、命轮、密契与密契词条；<b>不包含技能、灵塑</b>。如需查看完整养成详情，可直接点击列表中的 <b>UID</b> 跳转 Eremora 玩家详情页。'
      :'<strong>Import note:</strong> Assist imports use <b>Eremora Showcase</b> only, including level, Enlighten, Wheels, Covenants, and Covenant substats. <b>Skills and Soulforge are not imported.</b> Click a <b>UID</b> in the list to open the full Eremora player profile.';

    setText(bySel('.assistGuideBanner strong'),
      '如何在对方没关注自己的情况下使用助战',
      'How to use an Assist from a player who does not follow you'
    );
    setText(bySel('.assistGuideBanner span'),'查看图文 / 视频教程 →','View illustrated / video guide →');

    const summary=bySel('#assistSubmitBox > summary');
    if(summary){
      setText(summary.querySelector('strong'),'＋ 导入助战信息','＋ Import Assist Build');
      setText(summary.querySelector('span'),
        '先尝试自动导入；失败后使用 Eremora 数据页 + 剪贴板导入',
        'Try automatic import first; if it fails, use the Eremora data page + clipboard import.'
      );
    }

    const uidInput=$('assistSubmitUid'),charSelect=$('assistSubmitCharacter');
    setText(uidInput?.closest('label')?.querySelector('span'),'玩家 UID *','Player UID *');
    setText(charSelect?.closest('label')?.querySelector('span'),'助战角色 *','Assist Awakener *');
    if(uidInput)uidInput.placeholder=ui('例如 100759759','e.g. 100759759');
    if(charSelect&&!initialized&&charSelect.options.length)charSelect.options[0].textContent=ui('正在读取角色…','Loading Awakeners…');

    const attempt=bySel('.assistAutoAttempt');
    if(attempt){
      setText(attempt.querySelector('strong'),'优先尝试：自动导入','First choice: automatic import');
      setText(attempt.querySelector('span'),
        '会直接读取 Eremora Showcase。由于 Eremora 的 CORS / Cloudflare 限制，这个方法大概率失败；失败后请使用下面的剪贴板导入。',
        'This directly reads Eremora Showcase. It may fail because of Eremora CORS / Cloudflare restrictions; if so, use the clipboard fallback below.'
      );
    }
    setText($('assistAutoImportAttempt'),'尝试自动导入（可能失败）','Try automatic import (may fail)');

    const steps=[...root.querySelectorAll('.assistClipboardStep')];
    if(steps[0]){
      setText(steps[0].querySelector('strong'),
        '自动导入失败时：打开 Eremora Showcase 数据页',
        'If automatic import fails: open the Eremora Showcase data page'
      );
      const span=steps[0].querySelector('span');
      if(span)span.innerHTML=zh()
        ?'会根据上面的 UID 和助战角色自动生成正确的 <code>uid + tid</code> 地址。'
        :'The correct <code>uid + tid</code> URL is generated automatically from the UID and Assist Awakener above.';
    }
    if(steps[1]){
      setText(steps[1].querySelector('strong'),'复制 Showcase JSON','Copy the Showcase JSON');
      const span=steps[1].querySelector('span');
      if(span)span.innerHTML=zh()
        ?'电脑：<code>Ctrl+A → Ctrl+C</code>；手机：长按页面内容 → 全选 → 复制。'
        :'Desktop: <code>Ctrl+A → Ctrl+C</code>. Mobile: long-press the page content → Select All → Copy.';
    }
    if(steps[2]){
      setText(steps[2].querySelector('strong'),'返回本页并导入','Return here and import');
      setText(steps[2].querySelector('span'),
        '优先点击“从剪贴板读取并导入”。若手机浏览器不允许网页读取剪贴板，可在下方输入框长按“粘贴”，粘贴完成后会自动导入。',
        'Use “Read clipboard and import” first. If your mobile browser blocks clipboard access, long-press the box below and paste the JSON; pasted data can be imported directly.'
      );
    }

    setText($('assistOpenShowcase'),'① 打开 Showcase 配置页','① Open Showcase data page');
    setText($('assistCopyShowcaseUrl'),'复制 Showcase 地址','Copy Showcase URL');
    const preview=$('assistShowcaseUrlPreview');
    if(preview&&!preview.dataset.url)setText(preview,'请先填写 UID 并选择助战角色。','Enter a UID and select an Assist Awakener first.');
    setText($('assistClipboardImport'),'③ 从剪贴板读取并导入','③ Read clipboard and import');

    const paste=$('assistPasteShowcase');
    setText(paste?.closest('label')?.querySelector('span'),
      '手机 / Safari 兜底：长按下方区域并粘贴 JSON',
      'Mobile / Safari fallback: long-press below and paste the JSON'
    );
    if(paste)paste.placeholder=ui(
      '在这里粘贴 Eremora Showcase 返回的完整 JSON。',
      'Paste the complete JSON returned by Eremora Showcase here.'
    );
    setText($('assistImportPastedJson'),'导入已粘贴 Showcase JSON','Import pasted Showcase JSON');
    setText($('assistClearPastedJson'),'清空粘贴内容','Clear pasted content');

    const importInfo=bySel('.assistAutoImportInfo');
    if(importInfo){
      setText(importInfo.querySelector('strong'),'导入内容','Imported fields');
      setText(importInfo.querySelector('span'),
        'Showcase 导入：角色等级、启灵、命轮及叠位、密契套装、六件密契最终汇总词条。',
        'Showcase import: Awakener level, Enlighten, Wheels and stacks, Covenant set, and aggregated final substats from all six Covenant pieces.'
      );
      setText(importInfo.querySelector('small'),
        '技能、灵塑不包含在导入范围内；如需查看完整详情，请点击列表中的 UID 跳转 Eremora 玩家页。重新导入同一 UID + 角色只会更新当前 Showcase 配置，不会清空历史使用次数。',
        'Skills and Soulforge are not included. For full progression details, click the UID in the list to open the Eremora player profile. Re-importing the same UID + Awakener updates the current Showcase build without clearing historical use counts.'
      );
    }
    setText(bySel('.assistSubmitPrivacy'),
      '请只导入本人或已公开的助战信息。若同一 UID + 角色已有导入记录，将以最新一次导入配置为准，历史融灾使用次数不会被清零。',
      'Only import your own or publicly available Assist information. If the same UID + Awakener already exists, the latest imported build replaces the current configuration while historical D-Zone use counts are preserved.'
    );

    const labelMap={
      assistSeason:['期次','Season'],
      assistUidFilter:['玩家 UID','Player UID'],
      assistCharacterFilter:['挂的助战角色','Assist Awakener'],
      assistLevelFilter:['角色等级','Awakener Level'],
      assistEnlightFilter:['启灵','Enlighten'],
      assistWheelFilter:['命轮','Wheel'],
      assistCovenantFilter:['密契','Covenant'],
      assistSourceFilter:['来源','Source']
    };
    for(const [id,[cn,en]] of Object.entries(labelMap))setText(root.querySelector('label[for="'+id+'"]'),cn,en);
    const uidFilter=$('assistUidFilter');if(uidFilter)uidFilter.placeholder=ui('输入 UID / 玩家名搜索','Search UID / player name');

    const season=$('assistSeason');
    if(season){
      const texts={all:ui('全部期次（'+seasonRange().plus+'）','All Seasons ('+seasonRange().plus+')')};
      for(const id of seasonIds())texts[id]=ui('第 '+id+' 期','Season '+id);
      for(const option of season.options)if(texts[option.value])option.textContent=texts[option.value];
    }
    setText($('assistReset'),'清空筛选','Clear filters');

    const coverage=$('assistCoverageNote');
    if(coverage)coverage.innerHTML=zh()
      ?'数据只统计仓库现有第'+seasonRange().cn+'期记录中明确标记为 <code>borrowed</code> 且带 <code>assistUid</code> 的助战角色。当前手动/自动导入仅使用 Eremora Showcase，不包含技能、灵塑；需要完整养成信息请点击 UID 查看 Eremora 玩家详情。密契“最终词条”只汇总带 <code>rollQuality</code> 的洗练词条。'
      :'Only Assist Awakeners explicitly marked <code>borrowed</code> with an <code>assistUid</code> in the stored Season '+seasonRange().en+' records are counted. Manual/automatic imports use Eremora Showcase only and do not include Skills or Soulforge; click a UID for full progression details on Eremora. “Final substats” include only rolled Covenant substats carrying <code>rollQuality</code>.';

    const table=$('assistTable');
    if(table&&!initialized&&table.querySelector('.dtideEmpty')){
      table.querySelector('.dtideEmpty').textContent=ui('点击“互助助战列表”后载入数据。','Open “Assist List” to load data.');
    }
  }

  function optionRows(list,selector){
    const map=new Map();
    for(const row of list)for(const item of selector(row)||[]){const id=String(item?.id||item?.name||'');if(id)map.set(id,item?.name||id)}
    return [...map].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),zh()?'zh-CN':'en-US'));
  }
  function covenantOptions(){
    const map=new Map();
    for(const row of rows)for(const x of row.covenants||[]){const id=String(x?.id||x?.name||'');if(id)map.set(id,x?.name||id)}
    return [...map].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),zh()?'zh-CN':'en-US'));
  }
  function populate(){
    const char=$('assistCharacterFilter'),level=$('assistLevelFilter'),enlight=$('assistEnlightFilter'),wheel=$('assistWheelFilter'),cov=$('assistCovenantFilter'),source=$('assistSourceFilter');
    if(!char||!level||!enlight||!wheel||!cov||!source)return;
    const keep=[char.value,level.value,enlight.value,wheel.value,cov.value,source.value];
    const chars=[...new Map(rows.map(r=>[r.characterKey,r.characterName]))].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),zh()?'zh-CN':'en-US'));
    const levels=[...new Set(rows.map(r=>r.level).filter(x=>x!=null&&x!==''))].sort((a,b)=>Number(a)-Number(b));
    const enlights=[...new Set(rows.map(r=>String(r.enlightenment||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-CN',{numeric:true}));
    char.innerHTML='<option value="">'+ui('全部角色','All Awakeners')+'</option>'+chars.map(([id,name])=>'<option value="'+esc(id)+'">'+esc(name)+'</option>').join('');
    level.innerHTML='<option value="">'+ui('全部等级','All Levels')+'</option>'+levels.map(x=>'<option value="'+esc(x)+'">Lv.'+esc(x)+'</option>').join('');
    enlight.innerHTML='<option value="">'+ui('全部启灵','All Enlighten')+'</option>'+enlights.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');
    wheel.innerHTML='<option value="">'+ui('全部命轮','All Wheels')+'</option>'+optionRows(rows,r=>r.wheels).map(([id,name])=>'<option value="'+esc(id)+'">'+esc(name)+'</option>').join('');
    cov.innerHTML='<option value="">'+ui('全部密契','All Covenants')+'</option>'+covenantOptions().map(([id,name])=>'<option value="'+esc(id)+'">'+esc(name)+'</option>').join('');
    source.innerHTML='<option value="">'+ui('全部来源','All Sources')+'</option><option value="historical">'+ui('历史融灾记录','Historical D-Zone records')+'</option><option value="showcase">'+ui('Eremora Showcase 导入','Eremora Showcase import')+'</option><option value="legacy">'+ui('旧版在线补充','Legacy online submission')+'</option>';
    [char,level,enlight,wheel,cov,source].forEach((el,i)=>{if([...el.options].some(o=>o.value===keep[i]))el.value=keep[i]});
  }
  function filtered(){
    const uid=String($('assistUidFilter')?.value||'').trim(),char=$('assistCharacterFilter')?.value||'',level=$('assistLevelFilter')?.value||'',enlight=$('assistEnlightFilter')?.value||'',wheel=$('assistWheelFilter')?.value||'',cov=$('assistCovenantFilter')?.value||'',source=$('assistSourceFilter')?.value||'';
    return rows.filter(r=>{
      if(uid&&!r.uid.includes(uid)&&!String(r.player||'').toLowerCase().includes(uid.toLowerCase()))return false;
      if(char&&r.characterKey!==char)return false;
      if(level&&String(r.level??'')!==String(level))return false;
      if(enlight&&String(r.enlightenment||'')!==String(enlight))return false;
      if(wheel&&!r.wheels.some(x=>String(x.id||x.name)===wheel))return false;
      if(cov&&!r.covenants.some(x=>String(x.id||x.name)===cov))return false;
      if(source&&sourceKey(r)!==source)return false;
      return true;
    });
  }
  function wheelRefinementLabel(level,enhanceLevel){
    const n=Number(level);
    if(!Number.isFinite(n))return '';
    const lv=Math.trunc(n);
    const extraRaw=Number(enhanceLevel),hasEnhance=enhanceLevel!=null&&Number.isFinite(extraRaw);
    // Raw game data (Season 69 post-bug onwards, no enhance field): level 0..15 is the stack ladder itself, 0..3 = N stacks, 15 = +12.
    // Older Eremora data carries an enhance_level: Lv.1..4 => 0..3 stacks, Lv.15 (+11) + enhance 1 => +12.
    if(!hasEnhance&&lv<0)return '';
    if(hasEnhance&&lv<1)return '';
    const progress=hasEnhance?Math.min(15,Math.max(0,(lv-1)+Math.max(0,Math.trunc(extraRaw)))):Math.min(15,lv);
    if(progress<=3)return zh()?(progress+'叠'):(progress+' Stack'+(progress===1?'':'s'));
    return '+'+Math.min(12,progress-3);
  }
  function wheelCards(items){
    if(!items?.length)return '<span class="assistSuitTag">'+ui('无记录','No record')+'</span>';
    return '<div class="assistGear">'+items.map(x=>{
      const meta=[],refinement=wheelRefinementLabel(x.level,x.enhanceLevel);
      if(refinement)meta.push(refinement);
      return '<div class="assistGearCard'+(x.image?'':' assistGearTextOnly')+'">'+(x.image?'<img src="'+esc(x.image)+'" alt="" loading="lazy" onerror="this.hidden=true">':'')+'<div><b>'+esc(x.name)+'</b>'+(meta.length?'<small>'+esc(meta.join(' · '))+'</small>':'')+'</div></div>';
    }).join('')+'</div>';
  }
  function covenantSummary(row){
    const suits=row.covenants||[],attrs=row.finalAttrs||[];
    const suitHtml=suits.length?'<div class="assistGear">'+suits.map(x=>'<div class="assistGearCard'+(x.image?'':' assistGearTextOnly')+'">'+(x.image?'<img src="'+esc(x.image)+'" alt="" loading="lazy" onerror="this.hidden=true">':'')+'<div><b>'+esc(x.name)+'</b><small>'+esc(x.count!=null?(x.count+ui(' 件',' pieces')):ui('密契套装','Covenant set'))+'</small></div></div>').join('')+'</div>':'<span class="assistSuitTag">'+ui('无套装记录','No set record')+'</span>';
    const attrHtml=row.needsReimport
      ?'<div class="assistAttrList"><span class="assistAttr assistAttrWarn">'+ui('旧导入词条不可校验，请重新导入','Legacy imported stats cannot be verified; re-import required')+'</span></div>'
      :(attrs.length?'<div class="assistAttrList">'+attrs.map(a=>'<span class="assistAttr">'+esc(attrText(a))+'</span>').join('')+'</div>':'<div class="assistAttrList"></div>');
    return suitHtml+attrHtml;
  }
  async function copyUid(uid,button){
    try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(uid);else{const t=document.createElement('textarea');t.value=uid;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();document.execCommand('copy');t.remove()}button.textContent=ui('已复制','Copied');button.classList.add('copied');setTimeout(()=>{button.textContent=ui('复制 UID','Copy UID');button.classList.remove('copied')},1200)}catch(e){console.warn('UID copy failed',e)}
  }
  function seasonTags(row){
    return [...(row.seasons||[])].sort((a,b)=>Number(a)-Number(b)).map(s=>'<span class="assistSeasonTag">'+ui('第 '+s+' 期','Season '+s)+'</span>').join('');
  }
  function sourceKey(row){
    if(row?.imported||row?.source==='showcase')return 'showcase';
    if(row?.manual)return 'legacy';
    return 'historical';
  }
  function sourceHtml(row){
    const date=row.submittedAt?new Date(row.submittedAt):null,valid=date&&!Number.isNaN(date.getTime());
    if(row.imported||row.source==='showcase'){
      return '<div class="assistSource"><span class="assistSourceTag online">'+ui('Eremora Showcase 导入','Eremora Showcase import')+'</span>'+(valid?'<small>'+esc(date.toLocaleDateString(zh()?'zh-CN':'en-US'))+'</small>':'')+(seasonTags(row)?'<div>'+seasonTags(row)+'</div>':'<small>'+ui('暂无历史借用记录','No historical borrow record')+'</small>')+'</div>';
    }
    if(row.manual){
      return '<div class="assistSource"><span class="assistSourceTag online">'+ui('旧版在线补充','Legacy submission')+'</span>'+(valid?'<small>'+esc(date.toLocaleDateString(zh()?'zh-CN':'en-US'))+'</small>':'')+'</div>';
    }
    return '<div class="assistSource">'+(seasonTags(row)||'<span class="assistSourceTag">'+ui('历史记录','Historical')+'</span>')+'</div>';
  }
  let detailDone=new Set();
  const uidRows=uid=>{const u=String(uid);return rows.filter(r=>String(r.uid)===u).sort((a,b)=>(Number(b.count)||0)-(Number(a.count)||0))};
  function uidDetail(uid){
    const list=uidRows(uid);
    const body=list.map(r=>'<div class="assistUidCard"><div class="assistCharacter">'+(r.characterImage?'<img src="'+esc(r.characterImage)+'" alt="" loading="lazy" onerror="this.hidden=true">':'')+'<span><b>'+esc(r.characterName)+'</b><small>Lv.'+esc(r.level??'—')+' · '+ui('启灵','Enlighten')+' '+esc(r.enlightenment||'—')+(r.manual?'':' · '+ui('使用 ','Uses ')+esc(r.count??0))+'</small></span></div>'+wheelCards(r.wheels)+'<div>'+covenantSummary(r)+'</div><div class="assistSource">'+seasonTags(r)+'</div></div>').join('');
    return '<tr class="assistUidDetail"><td colspan="6"><div class="assistUidCards">'+(body||'<span>'+ui('暂无','None')+'</span>')+'</div></td></tr>';
  }
  function render(){
    const list=filtered(),pages=Math.max(1,Math.ceil(list.length/PAGE_SIZE));page=Math.min(page,pages);
    const shown=list.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
    const uses=list.reduce((n,r)=>n+(Number.isFinite(Number(r.count))?Number(r.count):0),0),manualCount=list.filter(r=>r.imported||r.manual).length,uids=new Set(list.map(r=>r.uid)),chars=new Set(list.map(r=>r.characterKey));
    if($('assistSummary'))$('assistSummary').innerHTML=[
      [ui('助战提供者','Assist Providers'),uids.size],
      [ui('助战配置','Assist Configurations'),list.length],
      [ui('融灾使用次数','D-Zone Uses'),uses],
      [ui('自动导入 / 补充','Imports / Submissions'),manualCount]
    ].map(([a,b])=>'<div class="dtideStat"><small>'+esc(a)+'</small><strong>'+esc(b)+'</strong></div>').join('');
    const host=$('assistTable');
    if(host)host.innerHTML=shown.length?'<table class="dtideTable assistTable"><thead><tr>'+
      '<th>'+ui('玩家','Player')+'</th>'+
      '<th>'+ui('助战角色','Assist Awakener')+'</th>'+
      '<th>'+ui('命轮','Wheel')+'</th>'+
      '<th>'+ui('密契 / 最终词条','Covenant / Final Stats')+'</th>'+
      '<th>'+ui('来源','Source')+'</th>'+
      '<th>'+ui('使用','Uses')+'</th>'+
      '</tr></thead><tbody>'+(()=>{detailDone=new Set();return ''})()+shown.map(r=>{
        const playerCell='<td class="assistUid"><div class="assistUidLine"><a class="assistUidDetailLink" href="https://eremora.com/u/'+encodeURIComponent(r.uid)+'" target="_blank" rel="noopener noreferrer" title="'+ui('查看 Eremora 玩家详情','View Eremora player details')+'">'+esc(r.uid)+'</a><button type="button" class="assistCopyUid" data-copy-uid="'+esc(r.uid)+'">'+ui('复制 UID','Copy UID')+'</button></div>'+(r.player?'<strong>'+esc(r.player)+'</strong>':'<small>'+ui('未匹配到玩家名','Player name unavailable')+'</small>')+(()=>{const n=uidRows(r.uid).length,op=openUids.has(r.uid);return '<button type="button" class="assistUidToggle" data-uid-toggle="'+esc(r.uid)+'" aria-expanded="'+op+'">'+(op?'▾ ':'▸ ')+ui('该 UID 全部助战角色','All assist Awakeners of this UID')+' ('+n+')</button>'})()+'</td>';
        const roleCell='<td><div class="assistCharacter">'+(r.characterImage?'<img src="'+esc(r.characterImage)+'" alt="" loading="lazy" onerror="this.hidden=true">':'')+'<span><b>'+esc(r.characterName)+'</b><small>'+((r.imported||r.source==='showcase')?ui('Eremora Showcase 当前配置','Current Eremora Showcase build'):(r.manual?ui('旧版在线补充配置','Legacy submitted build'):(ui('被 ','Borrowed by ')+r.borrowers.size+ui(' 名玩家',' players'))))+'</small></span></div><div class="assistBuildMeta"><span><b>Lv.</b> '+esc(r.level??'—')+'</span><span><b>'+ui('启灵','Enlighten')+'</b> '+esc(r.enlightenment||'—')+'</span></div></td>';
        const useCell=r.manual?'<td class="assistCountCell"><span class="assistManualUse">'+ui('旧版补充','Legacy')+'</span><small style="display:block;margin-top:4px;color:#718096">'+ui('不计入融灾使用次数','Not counted as D-Zone use')+'</small></td>':'<td class="assistCountCell"><span class="assistCount">'+esc(r.count??0)+'</span>'+(r.imported?'<small style="display:block;margin-top:4px;color:#718096">'+ui('历史实战累计','Historical observed uses')+'</small>':'')+'</td>';
        return '<tr class="'+(r.imported?'assistManualRow':(r.manual?'assistManualRow':'assistObservedRow'))+'">'+playerCell+roleCell+'<td>'+wheelCards(r.wheels)+'</td><td>'+covenantSummary(r)+'</td><td>'+sourceHtml(r)+'</td>'+useCell+'</tr>'+(openUids.has(r.uid)&&!detailDone.has(r.uid)&&detailDone.add(r.uid)?uidDetail(r.uid):'');
      }).join('')+'</tbody></table>':'<div class="dtideEmpty">'+ui('当前筛选条件下没有助战配置记录。','No assist configurations match the current filters.')+'</div>';
    host?.querySelectorAll('[data-uid-toggle]').forEach(btn=>btn.addEventListener('click',()=>{const u=btn.dataset.uidToggle;if(openUids.has(u))openUids.delete(u);else openUids.add(u);render()}));
    host?.querySelectorAll('[data-copy-uid]').forEach(btn=>btn.addEventListener('click',()=>copyUid(btn.dataset.copyUid,btn)));
    const pager=$('assistPager');
    if(pager)pager.innerHTML=pages>1?'<button type="button" class="ghostBtn" id="assistPrev" '+(page<=1?'disabled':'')+'>'+ui('上一页','Previous')+'</button><span>'+ui('第 ','Page ')+page+' / '+pages+ui(' 页','')+' · '+list.length+ui(' 条',' rows')+'</span><button type="button" class="ghostBtn" id="assistNext" '+(page>=pages?'disabled':'')+'>'+ui('下一页','Next')+'</button>':'<span>'+list.length+ui(' 条配置',' configurations')+'</span>';
    $('assistPrev')?.addEventListener('click',()=>{if(page>1){page--;render()}});
    $('assistNext')?.addEventListener('click',()=>{if(page<pages){page++;render()}});
    if($('morimensAssistStatus'))$('morimensAssistStatus').textContent=(activeSeason==='all'?ui('全部期次','All Seasons'):(ui('第 ','Season ')+activeSeason+ui(' 期','')))+' · '+ui('Eremora 当前配置 + 历史实战统计','Eremora current builds + historical observed usage');
  }
  async function load(id){
    activeSeason=String(id||'all');page=1;
    if($('morimensAssistStatus'))$('morimensAssistStatus').textContent=ui('正在载入…','Loading…');
    if($('assistTable'))$('assistTable').innerHTML='<div class="dtideEmpty">'+ui('正在读取助战配置…','Loading assist configurations…')+'</div>';
    const bundle=await bundleFor(activeSeason);indexShowcaseTids(bundle);const observed=extract(bundle);rows=mergeManual(observed);populate();populateSubmitForm();render();
    const note=$('assistCoverageNote');
    if(note){
      const counts=bundle.map(({seasonId,data})=>'第 '+seasonId+' 期 '+Number(data?.recordCount||data?.records?.length||0)+' 条').join(' + ');
      note.innerHTML=zh()
        ?(activeSeason==='all'?'当前为 <b>全部期次</b>，合并统计 '+counts+'。':'当前统计 <b>第 '+activeSeason+' 期</b>。')+' 实战部分仅统计 <code>borrowed=true</code> 且带 <code>assistUid</code> 的实际借用并去重；<b>Eremora Showcase 导入</b>只覆盖当前助战配置，来源会明确标记，但同一 UID + 角色的历史融灾借用次数、借用人数与期次会继续合并累计。'
        :(activeSeason==='all'?'All stored Season '+seasonRange().en+' records are combined.':'Only Season '+activeSeason+' is included.')+' Observed usage counts only deduplicated borrowed records with an assistUid. Eremora Showcase imports replace the current build fields while preserving and aggregating the historical observed usage count for the same UID + Awakener.';
    }
  }
  function bindImportDelegates(){
    if(importDelegatesBound)return;
    importDelegatesBound=true;
    document.addEventListener('click',event=>{
      const target=event.target?.closest?.('#assistAutoImportAttempt,#assistOpenShowcase,#assistCopyShowcaseUrl,#assistClipboardImport,#assistImportPastedJson,#assistClearPastedJson');
      if(!target)return;
      if(target.id==='assistAutoImportAttempt'){event.preventDefault();tryDirectAutoImport();return}
      if(target.id==='assistOpenShowcase'){openShowcasePage(event);return}
      if(target.id==='assistCopyShowcaseUrl'){event.preventDefault();copyShowcaseUrl();return}
      if(target.id==='assistClipboardImport'){event.preventDefault();readClipboardAndImport();return}
      if(target.id==='assistImportPastedJson'){event.preventDefault();importPastedShowcase();return}
      if(target.id==='assistClearPastedJson'){event.preventDefault();clearPastedShowcase();return}
    });
    document.addEventListener('input',event=>{
      if(event.target?.id==='assistSubmitUid')updateShowcaseUrlPreview();
    });
    document.addEventListener('change',event=>{
      if(event.target?.id==='assistSubmitCharacter')updateShowcaseUrlPreview();
    });
    document.addEventListener('paste',event=>{
      if(event.target?.id==='assistPasteShowcase')handleShowcasePaste(event);
    });
  }
  function bind(){
    $('assistSeason')?.addEventListener('change',()=>load($('assistSeason').value).catch(error));
    for(const id of ['assistCharacterFilter','assistLevelFilter','assistEnlightFilter','assistWheelFilter','assistCovenantFilter','assistSourceFilter'])$(id)?.addEventListener('change',()=>{page=1;render()});
    $('assistUidFilter')?.addEventListener('input',()=>{page=1;render()});
    $('assistReset')?.addEventListener('click',()=>{for(const id of ['assistUidFilter','assistCharacterFilter','assistLevelFilter','assistEnlightFilter','assistWheelFilter','assistCovenantFilter','assistSourceFilter'])if($(id))$(id).value='';page=1;render()});
    bindImportDelegates();
    updateShowcaseUrlPreview();
  }
  function error(e){
    console.error('Assist list load failed',e);
    if($('morimensAssistStatus'))$('morimensAssistStatus').textContent=ui('载入失败','Load failed');
    if($('assistTable'))$('assistTable').innerHTML='<div class="dtideEmpty">'+ui('助战列表载入失败：','Assist list failed to load: ')+esc(e?.message||e)+'</div>';
  }
  async function init(){
    if(initialized||loading)return;loading=true;style();
    try{
      for(let i=0;i<50&&!$('morimensAssistPanel');i++)await new Promise(r=>setTimeout(r,100));
      if(!$('morimensAssistPanel'))return;
      localizeAssistStaticUi();
      const response=await fetch('data/morimens/eremora/manifest.json',{cache:'no-store'});if(!response.ok)throw new Error('manifest HTTP '+response.status);
      manifest=await response.json();syncSeasonOptions();localizeAssistStaticUi();await Promise.all([loadTop1000Names(),loadGearMetadata()]);await loadManualRows();bind();initialized=true;await load($('assistSeason')?.value||'all');
    }catch(e){error(e)}finally{loading=false}
  }
  function relocalize(){
    if($('morimensAssistTab'))$('morimensAssistTab').textContent=ui('互助助战列表','Assist List');
    localizeAssistStaticUi();
    if(initialized){
      manualRows=manualRows.map(row=>{
        if(row?._payload){
          return manualRowFromPayload(row._payload,{insertedAt:row.submittedAt,objectId:row.commentId})||row;
        }
        const rec=gear.awakenerById.get(String(row?.characterKey||''));
        if(rec)row.characterName=displayAwakener(rec).name;
        row.wheels=(row.wheels||[]).map(x=>({...x,name:wheelName(x)}));
        row.covenants=(row.covenants||[]).map(x=>({...x,name:covenantName(x)}));
        return row;
      });
      populateSubmitForm();
      load(activeSeason).catch(error);
    }
  }
  bindImportDelegates();
  queueMicrotask(()=>localizeAssistStaticUi());
  window.MorimensAssistList={open:init,reload:()=>load($('assistSeason')?.value||activeSeason||'all')};
  window.addEventListener('morimens-assist-list-open',init);
  window.addEventListener('morimens-language-change',relocalize);
  window.addEventListener('morimens-data-ready',()=>{if(initialized)load(activeSeason).catch(error)});
  if(location.hash==='#assist')init();
})();