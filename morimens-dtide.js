(()=>{
  const $=id=>document.getElementById(id);
  const nativeAtob=window.atob.bind(window);window.atob=value=>{const clean=String(value).replace(/[^A-Za-z0-9+/_-]/g,'').replace(/-/g,'+').replace(/_/g,'/');return nativeAtob(clean+'='.repeat((4-clean.length%4)%4))};
  const esc=s=>String(decodeMojibake(s)??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const decodeMojibake=value=>{const text=String(value??'');if(!/[ÃÂæåçèéêëìíîïðñòóôõö÷øùúûüýþã]/.test(text)||typeof TextDecoder==='undefined')return text;try{const bytes=Uint8Array.from([...text].map(c=>c.charCodeAt(0)&255));const fixed=new TextDecoder('utf-8',{fatal:true}).decode(bytes);return /�/.test(fixed)?text:fixed}catch{return text}};
  const pct=v=>Number.isFinite(Number(v))?`${Number(v).toFixed(1)}%`:'—';
  const zh=()=>localStorage.getItem('morimens.language')!=='en';
  const ui=(cn,en)=>zh()?cn:en;
  const rankCaps=[50,200,500,1000,2000];
  const difficultyOrder=['threatC','threatB','threatA','threatS','threatSS','threatSSS','threatDown'];
  const difficultyZh={all:'全部难度',threatC:'危险等级 C',threatB:'危险等级 B',threatA:'危险等级 A',threatS:'危险等级 S',threatSS:'危险等级 SS',threatSSS:'危险等级 SSS',threatDown:'危险等级 ▼',unknown:'未识别'};
  const difficultyEn={all:'All Difficulties',threatC:'Threat Level C',threatB:'Threat Level B',threatA:'Threat Level A',threatS:'Threat Level S',threatSS:'Threat Level SS',threatSSS:'Threat Level SSS',threatDown:'Threat Level ▼',unknown:'Unknown'};
  const enlightOrder=['e0_2','e3_plus3','plus4_11','plus12'];
  const enlightZh={e0_2:'0～2启',e3_plus3:'3启～+3',plus4_11:'+4～+11',plus12:'+12',unknown:'未知'};
  const enlightEn={e0_2:'E0–E2',e3_plus3:'E3–+3',plus4_11:'+4–+11',plus12:'+12',unknown:'Unknown'};
  const enlightColors={e0_2:'#8c97a8',e3_plus3:'#d9a441',plus4_11:'#62b7ff',plus12:'#d978d0',unknown:'#6b7280'};
  const wheelStackOrder=['stack0_2','stack3_11','stack12'];
  const wheelStackZh={stack0_2:'0～2叠',stack3_11:'3叠～+11',stack12:'+12'};
  const wheelStackEn={stack0_2:'0–2 stacks',stack3_11:'3–+11',stack12:'+12'};
  const wheelStackColors={stack0_2:'#8c97a8',stack3_11:'#62b7ff',stack12:'#d978d0'};
  const realmOrder=['Chaos','Aequor','Caro','Ultra'];
  const realmZh={Chaos:'混沌',Aequor:'深海',Caro:'血肉',Ultra:'超维'};
  const realmIcons={Chaos:'Icon_Career2_Hundun.webp',Aequor:'Icon_Career2_Shenhai.webp',Caro:'Icon_Career2_Xuerou.webp',Ultra:'Icon_Career2_Chaowei.webp'};
  function legacyRealmLabel(value){
    const raw=String(value||'');
    if(zh())return raw;
    return ({'混沌':'Chaos','深海':'Aequor','血肉':'Caro','超维':'Ultra',Chaos:'Chaos',Aequor:'Aequor',Caro:'Caro',Ultra:'Ultra'})[raw]||raw;
  }
  const roleOrder=['Warden','Chorus','Assault'];
  const roleZh={Warden:'防御型',Chorus:'辅助型',Assault:'伤害型'};
  const realmIconSrc=name=>'assets/morimens/realms-svg/'+(realmIcons[name]||'Icon_Career2_Hundun.webp').replace(/\.webp$/i,'.svg');
  function localAsset(src,kind){const raw=String(src||'');if(!raw)return '';const file=raw.split(/[\\/]/).pop().split('?')[0];if(kind==='wheel'&&/^Weapon_(Full|Mini)_/.test(file))return 'assets/morimens/wheels/'+(file.startsWith('Weapon_Mini_')?'Mini/':'')+file;if(kind==='creation'&&/^Icon_Creation_/.test(file))return 'assets/morimens/relics/'+file;if(kind==='covenant'&&/^Icon_Trinket_/.test(file))return 'assets/morimens/covenants/Icon/'+file;if(kind==='portrait'&&raw.startsWith('assets/'))return raw;return raw;}
  let manifest=null,season=null,stats=null,legacyStructured=null,aggregateMeta=null,activeSeasonEntry=null,awakenerMap=new Map(),rankByUid=new Map(),rankScoreByUid=new Map(),rankOverrideByUid=new Map(),rankOverrideScope=0,filtersReady=false,searchPerformed=false;
  let flatTeamsCache=null,analysisCache=null,seasonAssistHeatMax=0,seasonLoadToken=0,renderFrame=0;
  const currentSeasonRosterSupplementIds=['awakener-0061'];
  function currentSeasonRosterSupplements(){
    if(!manifest||!season||Number(season.seasonId)!==Number(manifest.currentSeason))return [];
    const records=window.MorimensData?.db?.records||[];
    return currentSeasonRosterSupplementIds.map(id=>records.find(x=>x.id===id)).filter(Boolean);
  }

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
    const current=Number(season?.seasonId)===Number(manifest?.currentSeason);
    if(current&&rankOverrideScope&&cap<=rankOverrideScope){
      const override=rankOverrideByUid.get(String(record?.uid??''));
      return Number.isFinite(override)&&override>0&&override<=cap;
    }
    const rank=rankOf(record);if(rank!=null)return rank<=cap;
    return !current&&rankByUid.size===0;
  }
  function selectedRankCap(){const raw=String($('dtideRankScope')?.value||'all');return raw==='all'||raw==='0'?0:(Number(raw)||0)}
  function rankScopeLabel(cap){return cap?`Top ${cap}`:(zh()?'全部范围':'All Ranks')}

  function injectStyle(){
    if($('morimensDtideStyle'))return;
    const s=document.createElement('style');s.id='morimensDtideStyle';s.textContent=`
      .morimensTabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 18px;padding:6px;border:1px solid rgba(148,163,184,.16);border-radius:15px;background:rgba(15,23,42,.94);position:sticky;top:8px;z-index:40}/* 这里原来是 backdrop-filter:blur(12px)：页签条是 sticky 且压在一张几千行的表格上，浏览器每帧都要把背后整片内容模糊一次（软件渲染下实测切换榜单会卡死几秒）。改成接近不透明的纯色。 */
      .morimensTab{border:1px solid transparent;border-radius:10px;padding:10px 15px;background:transparent;color:#9eabba;cursor:pointer;font:700 13px/1.2 inherit}.morimensTab[aria-selected="true"]{color:#f1ddb5;border-color:rgba(213,177,118,.36);background:rgba(213,177,118,.12)}.morimensTabBeta{display:inline-block;margin-left:5px;padding:0 4px;border-radius:5px;font-size:9px;font-weight:700;line-height:13px;letter-spacing:.05em;background:rgba(213,177,118,.85);color:#12161e;vertical-align:1px}
      .dtideHero{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}.dtideControls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:16px}.dtideFilters{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.dtideField{display:flex;flex-direction:column;gap:6px}.dtideField.span2{grid-column:span 2}.dtideField label{font-size:11px;color:#98a4b6}.dtideField input,.dtideField select{min-height:40px;border:1px solid #334155;border-radius:10px;background:#111827;color:#edf2f7;padding:8px 10px}.dtideField select[multiple]{min-height:132px}.dtideField small{font-size:10px;color:#718096;line-height:1.45}
      .dtideCharacterPicker{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:7px;max-height:286px;overflow:auto;padding:8px;border:1px solid #334155;border-radius:11px;background:#0b1220}.dtideCharacterChoice{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0;padding:7px 5px;border:1px solid rgba(148,163,184,.18);border-radius:9px;background:#111827;color:#cfd7e3;cursor:pointer;font:inherit}.dtideCharacterChoice:hover{border-color:rgba(217,179,108,.55)}.dtideCharacterChoice img{width:44px;height:44px;border-radius:9px;object-fit:cover;background:#08101d}.dtideCharacterChoiceName{width:100%;white-space:normal;overflow:visible;word-break:break-all;text-align:center;line-height:1.2;font-size:10px;text-align:center}.dtideCharacterChoice.isSelected{border-color:#d9b36c;background:rgba(213,177,118,.18);color:#f7e3bd;box-shadow:0 0 0 1px rgba(213,177,118,.16) inset}.dtideCharacterChoice.isSelected:after{content:'✓';position:absolute;right:5px;top:5px;display:grid;place-items:center;width:17px;height:17px;border-radius:50%;background:#d9b36c;color:#172033;font-size:11px;font-weight:900}.dtideCharacterChoice:focus-visible{outline:2px solid #d9b36c;outline-offset:2px}
      .dtideStatGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:14px}.dtideStat{padding:13px;border-radius:12px;background:rgba(255,255,255,.035);border:1px solid rgba(148,163,184,.12)}.dtideStat small{display:block;color:#8290a2;font-size:10px}.dtideStat strong{display:block;margin-top:4px;font-size:20px;color:#f1dfbc}
      .dtideSection{margin-top:18px}.dtideSection h3{font-size:15px;margin:0 0 10px;color:#ead9b9}.dtideSubhead{display:flex;justify-content:space-between;align-items:end;gap:10px;flex-wrap:wrap;margin:0 0 10px}.dtideLeaderboardTabs{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 10px}.dtideLeaderboardTab{border:1px solid rgba(148,163,184,.22);border-radius:9px;background:#111827;color:#aeb8c7;padding:7px 14px;font:inherit;font-size:12px;font-weight:800;cursor:pointer}.dtideLeaderboardTab[aria-selected="true"]{border-color:#b99a61;background:rgba(185,154,97,.16);color:#f1d69f}.dtideScroll{overflow:auto;border:1px solid rgba(148,163,184,.13);border-radius:12px}.dtideTable{width:100%;border-collapse:collapse;min-width:720px}.dtideTable th,.dtideTable td{padding:9px 10px;border-bottom:1px solid rgba(148,163,184,.1);text-align:left;font-size:11px}.dtideTable th{position:sticky;top:0;background:#111827;color:#aeb8c7;z-index:1}.dtideTable td{color:#d4dbe5}
      .dtideScroll>.dtideTable th:first-child,.dtideScroll>.dtideTable td:first-child{position:sticky;left:0;z-index:2;background:#0f1927;box-shadow:1px 0 0 rgba(148,163,184,.16)}.dtideScroll>.dtideTable th:first-child{z-index:3;background:#111827}.dtideHeat{background:var(--dtide-heat,transparent);transition:background-color .18s ease}.dtideGearIcon{width:30px;height:30px;border-radius:7px;object-fit:cover;background:#0b1220;flex:none}.dtideSortHead,.dtideMatrixCharacter{border:0;background:transparent;color:inherit;font:inherit;font-weight:700;padding:0;cursor:pointer}.dtideSortHead:hover,.dtideMatrixCharacter:hover{color:#f1d69f}.dtideMatrixCharacter{width:100%;text-align:left}.dtideTable tr:last-child td{border-bottom:0}.dtideRate{font-variant-numeric:tabular-nums;color:#f1d69f;font-weight:800}.dtideChar{display:flex;align-items:center;gap:8px;min-width:130px}.dtideChar img{width:30px;height:30px;border-radius:8px;object-fit:cover;background:#0b1220}.dtideEnlightBar{display:flex;width:72px;height:6px;margin-left:2px;border-radius:99px;overflow:hidden;background:#263244;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);flex:none}.dtideEnlightBar span{height:100%;min-width:1px}body.dtide-ext-on #dtideMatrix,body.dtide-ext-on #dtideTableDownload,body.dtide-ext-on .dtideCreationFilter,body.dtide-ext-on #dtideRatioLegend{display:none!important}
      .dtideRankedItem{display:flex;align-items:center;gap:8px}.dtideRankedItem>.dtideMatrixCharacter{width:auto;min-width:0;flex:1 1 auto}.dtideRankedItem>.dtideEnlightBar{margin-left:auto}.dtideEntityHead{display:flex;align-items:center;justify-content:space-between;gap:12px}.dtideEnlightLegend{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap;font-size:9px;font-weight:600;color:#9da8b8}.dtideEnlightLegend span{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}.dtideEnlightLegend i{width:9px;height:5px;border-radius:2px}.dtideRankMark{width:38px;flex:0 0 38px;text-align:center;font-variant-numeric:tabular-nums}.dtideRankMark>b{display:block;color:#dbe3ee;font-size:12px}.dtideRankMark>small{display:block;margin-top:2px;font-size:9px;font-weight:800;white-space:nowrap}.dtideRankUp{color:#36d17c}.dtideRankDown{color:#f15b69}.dtideRankSame{color:#7f8a9c}.dtideRankNew{color:#55b6ff}
      .dtideReports{margin:18px 0 6px;padding:14px 16px;border:1px solid rgba(213,177,118,.3);border-radius:12px;background:rgba(12,16,23,.55)}.dtideReports h3{font-size:16px;margin:0 0 10px;color:#f1d69f}.dtideReportLinks{display:flex;flex-wrap:wrap;gap:10px}.dtideReportBtn{display:inline-block;padding:9px 16px;border-radius:10px;border:1px solid rgba(213,177,118,.45);background:linear-gradient(135deg,rgba(140,26,18,.55),rgba(60,20,16,.7));color:#f6e6c8;font-weight:700;text-decoration:none}.dtideReportBtn:hover{filter:brightness(1.18)}.dtideTable .dtideLegacyDetailRow>td{padding:0;border-bottom:1px solid rgba(148,163,184,.16)}.dtideLegacyDetail{position:relative;isolation:isolate;overflow:hidden;background:#101b2e;border-top:1px solid rgba(145,185,221,.18);color:#eaf2ff}.dtideLegacyDetail::before{content:'';position:absolute;inset:0;background-image:var(--legacy-cg);background-repeat:no-repeat;background-position:82% 24%;background-size:auto 155%;opacity:.32;pointer-events:none}.dtideLegacyDetail::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,19,35,.56),rgba(10,19,35,.25) 58%,rgba(10,19,35,.5));pointer-events:none}.dtideLegacyDetail>strong{position:relative;z-index:1;display:block;padding:13px 16px 0;font:700 13px/1.5 system-ui,sans-serif;letter-spacing:.02em;color:#f5f8ff}.dtideLegacyDetail svg{position:relative;z-index:1;display:block;width:100%;height:270px;font-family:system-ui,sans-serif;font-variant-numeric:tabular-nums;overflow:visible}.dtideAssistRealm{font-weight:800}.dtideAssistRows>div:last-child{border-bottom:0!important}.dtideSeasonDate{margin:0 0 9px;padding:8px 11px;border-left:3px solid #d9b36c;border-radius:7px;background:rgba(217,179,108,.08);color:#f1d69f;font-size:12px;font-weight:800;letter-spacing:.03em}.dtideSeasonDate[hidden]{display:none}.dtideSeasonResources{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 12px}.dtideSeasonResources[hidden]{display:none}.dtideSeasonResourceLink{display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border:1px solid rgba(217,179,108,.36);border-radius:9px;background:rgba(217,179,108,.08);color:#f1d69f!important;font-size:11px;font-weight:800;text-decoration:none!important}.dtideSeasonResourceLink:hover,.dtideSeasonResourceLink:focus-visible{background:rgba(217,179,108,.16);border-color:rgba(217,179,108,.7);outline:none}.dtideLegacyRank{width:48px;text-align:center!important;color:#e9d0a0!important;font-weight:900;font-variant-numeric:tabular-nums}
      .dtideTableDownload{margin:0 auto 10px 0;padding:7px 12px;border:1px solid #b99a61;border-radius:9px;background:rgba(185,154,97,.16);color:#f1d69f;font:700 12px/1.4 system-ui,sans-serif;cursor:pointer}.dtideTableDownload:hover{background:rgba(185,154,97,.28)}.dtideTableDownload:disabled{opacity:.6;cursor:wait}.dtideTableDownload[hidden]{display:none}
      .dtideUsageCards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.dtideGearUsageName{display:flex;align-items:center;gap:8px;min-width:0}.dtideGearUsageName>img{width:34px;height:34px;flex:0 0 34px;object-fit:contain;border-radius:7px;background:rgba(7,12,20,.45);border:1px solid rgba(224,189,130,.18);padding:2px}.dtideGearUsageName>span{min-width:0}.dtideUsage{padding:10px;border:1px solid rgba(148,163,184,.12);border-radius:11px;background:rgba(255,255,255,.028);display:flex;justify-content:space-between;gap:10px;align-items:center}.dtideUsage b{font-size:12px}.dtideUsage small{display:block;color:#77869a;margin-top:3px}.dtideUsage strong{font-size:15px;color:#e9d0a0;white-space:nowrap}.dtideEnlightItem{border-color:var(--dtide-enlight-color)!important;background:linear-gradient(135deg,var(--dtide-enlight-fill),rgba(10,17,28,.72))!important;box-shadow:inset 4px 0 0 var(--dtide-enlight-color)}.dtideEnlightItem b,.dtideEnlightItem strong{color:#f4f7fb!important}.dtideRatioBar{display:flex;width:86px;height:7px;margin-left:auto;border-radius:99px;overflow:hidden;background:#263244;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);flex:none}.dtideRatioBar span{height:100%;min-width:1px}.dtideFilterPreset{display:flex;gap:6px;flex-wrap:wrap}.dtideFilterChip{display:inline-flex;align-items:center;gap:5px;min-height:36px;padding:6px 10px;border:1px solid #334155;border-radius:10px;background:#111827;color:#cfd7e3;cursor:pointer;font:inherit;font-size:11px}.dtideFilterChip img{width:22px;height:22px;object-fit:contain}.dtideFilterChip.isActive{border-color:#d9b36c;background:rgba(213,177,118,.18);color:#f4ddb3;box-shadow:0 0 0 1px rgba(213,177,118,.15) inset}.dtideMemberAvatar{width:30px;height:30px;border-radius:8px;object-fit:cover;float:left;margin:0 7px 3px 0;background:#0b1220}
      .dtideResults{display:grid;gap:9px}.dtideResult{padding:12px;border:1px solid rgba(148,163,184,.14);border-radius:13px;background:rgba(255,255,255,.025)}.dtideResultHead{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}.dtideResultHead b{font-size:13px}.dtideResultLinks{display:flex;flex-direction:column;align-items:flex-end;gap:5px;min-width:118px}.dtideResultLinks a{font-size:11px;color:#d5b176}.dtideReplayCopy{appearance:none;border:1px solid rgba(213,177,118,.34);border-radius:7px;background:rgba(213,177,118,.09);color:#e5c894;padding:5px 8px;font:700 10px/1.2 inherit;cursor:pointer}.dtideReplayCopy:hover{background:rgba(213,177,118,.18);border-color:rgba(213,177,118,.62)}.dtideReplayCopy.isCopied{color:#9fe0ba;border-color:rgba(90,190,130,.45);background:rgba(70,150,105,.12)}.dtideMembers{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:9px}.dtideMember{padding:8px;border-radius:9px;background:#111827;min-width:0}.dtideMember b{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}.dtideMember small{display:block;color:#7f8da1;margin-top:3px;font-size:9px;line-height:1.45}.dtideBorrow{color:#d7a85b!important}.dtideGear{color:#b8c4d6!important}.dtideNotice{padding:11px 12px;border-radius:11px;border:1px solid rgba(215,168,91,.25);background:rgba(215,168,91,.07);color:#b9c3d0;font-size:11px;line-height:1.65}.dtideEmpty{padding:22px;text-align:center;color:#7f8da1;font-size:12px}.dtideActions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.dtidePager{display:flex;gap:8px;align-items:center;justify-content:flex-end;margin-top:10px;color:#8290a2;font-size:11px}.dtideGearSummary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:10px}.dtideGearSummary>div{padding:10px;border:1px solid rgba(148,163,184,.12);border-radius:10px;background:rgba(255,255,255,.02)}.dtideGearSummary small{display:block;color:#77869a;font-size:9px}.dtideGearSummary b{font-size:13px;color:#e8d4ae}.dtideCharacterInsight{display:grid;grid-template-columns:minmax(260px,360px) minmax(0,1fr);gap:16px;margin-top:14px;padding-top:14px;border-top:1px solid rgba(148,163,184,.14)}.dtideCharacterPortrait{grid-row:1 / span 2;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:8px;padding:12px;border:1px solid rgba(148,163,184,.14);border-radius:12px;background:rgba(255,255,255,.025);min-width:0}.dtideCharacterPortraitImage{width:100%;height:470px;display:flex;align-items:center;justify-content:center;border-radius:10px;overflow:hidden;background:linear-gradient(180deg,rgba(13,20,31,.96),rgba(7,11,18,.98));color:#718096;font-size:11px}.dtideCharacterPortraitImage img{width:100%;height:100%;object-fit:contain;object-position:center center;transform:scale(1.04)}.dtideCharacterPortrait>b{font-size:14px;color:#ead7b3;text-align:center}.dtideCharacterPortrait>small{font-size:9px;color:#758398}.dtideCharacterInsightRight{display:grid;grid-template-rows:auto auto;gap:10px;min-width:0}.dtideInsightPanel{padding:11px;border:1px solid rgba(148,163,184,.12);border-radius:11px;background:rgba(255,255,255,.022);min-width:0}.dtideInsightPanel h4{display:flex;align-items:baseline;gap:7px;margin:0 0 9px;font-size:12px;color:#ead7b3}.dtideInsightPanel h4 small{font-size:9px;font-weight:500;color:#77869a}.dtideInsightEnlight{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}.dtideInsightEnlightRow{padding:8px;border-radius:9px;background:#111827;min-width:0}.dtideInsightEnlightRow span,.dtideInsightEnlightRow small,.dtideInsightEnlightRow b{display:block}.dtideInsightEnlightRow span{font-size:10px;color:#cfd7e3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dtideInsightEnlightRow small{margin-top:2px;font-size:9px;color:#718096}.dtideInsightEnlightRow b{margin-top:4px;font-size:13px;color:#e9d0a0}.dtideSquadList{display:grid;gap:7px}.dtideSquadRow{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px;border-radius:10px;background:#111827}.dtideSquadRank{font-size:11px;font-weight:800;color:#d5b176;text-align:center}.dtideSquadMembers{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;min-width:0}.dtideSquadMember{display:flex;align-items:center;gap:5px;min-width:0}.dtideSquadMember img{width:28px;height:28px;border-radius:7px;object-fit:cover;background:#0b1220;flex:none}.dtideSquadMember span{font-size:9px;color:#cfd7e3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dtideSquadRate{text-align:right;white-space:nowrap}.dtideSquadRate b,.dtideSquadRate small{display:block}.dtideSquadRate b{font-size:12px;color:#e9d0a0}.dtideSquadRate small{margin-top:2px;font-size:9px;color:#718096}.dtideCompareGrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.dtideCoverageWarn{margin-top:10px}.morimensAnnouncement{margin:0 0 12px;padding:12px 15px;border:1px solid rgba(224,189,130,.28);border-left:3px solid #d8b573;border-radius:12px;background:linear-gradient(90deg,rgba(85,62,33,.22),rgba(9,15,24,.55));color:#cfd7e3;font-size:12px;line-height:1.7;box-shadow:0 8px 24px rgba(0,0,0,.18)}.morimensAnnouncement strong{color:#f0d9ad}.announcementTag{display:inline-block;color:#fff3c4;background:#8f3441;border:1px solid #d8b573;border-radius:4px;padding:0 5px;font-weight:900;letter-spacing:.04em}.announcementAssistHighlight{display:inline-block;margin:5px 0 2px;padding:4px 10px;border:1px solid rgba(89,225,245,.78);border-radius:7px;background:linear-gradient(90deg,rgba(20,105,126,.86),rgba(39,65,106,.82));color:#e9fbff;font-weight:900;letter-spacing:.04em;box-shadow:0 0 18px rgba(89,225,245,.18)}.announcementDetailHint{display:inline-block;margin:5px 0 2px;padding:3px 9px;border:1px solid rgba(246,205,126,.72);border-radius:6px;background:linear-gradient(90deg,rgba(157,89,43,.82),rgba(117,49,62,.78));color:#fff3c4;font-weight:900;letter-spacing:.04em;box-shadow:0 0 16px rgba(216,181,115,.16)}.morimensDemoBadge{position:fixed;right:16px;top:12px;z-index:120;padding:4px 8px;border:1px solid rgba(255,255,255,.18);border-radius:999px;background:rgba(7,11,18,.72);backdrop-filter:blur(10px);color:#d9dee8;font-size:9px;letter-spacing:.18em;text-transform:uppercase;box-shadow:0 6px 22px rgba(0,0,0,.24)}
      .dtideInsightEnlightRow{border:1px solid color-mix(in srgb,var(--dtide-enlight-color,#5f6b7a) 68%,transparent);background:color-mix(in srgb,var(--dtide-enlight-color,#5f6b7a) 32%,#111827);box-shadow:inset 3px 0 0 var(--dtide-enlight-color,#5f6b7a)}.dtideInsightEnlightRow span{color:#f4f7fb}.dtideInsightEnlightRow small{color:rgba(244,247,251,.68)}.dtideInsightEnlightRow b{color:#fff3d6}.dtideWikiLink{color:inherit;text-decoration:none}.dtideWikiLink:hover span,.dtideWikiLink:focus-visible span{color:#f1d69f;text-decoration:underline}.dtideCharacterPortraitImage.dtideWikiLink{cursor:pointer;outline:none}.dtideCharacterPortraitImage.dtideWikiLink:hover,.dtideCharacterPortraitImage.dtideWikiLink:focus-visible{box-shadow:0 0 0 2px rgba(217,179,108,.7),0 10px 28px rgba(0,0,0,.32)}
      .morimensCommentHero{position:relative;overflow:hidden;min-height:150px;padding:22px;border:1px solid rgba(224,189,130,.2);border-radius:18px;background:radial-gradient(circle at 88% 12%,rgba(224,189,130,.12),transparent 34%),linear-gradient(145deg,rgba(24,32,46,.68),rgba(8,13,21,.56));box-shadow:inset 0 1px 0 rgba(255,255,255,.035)}
      .morimensCommentHero:after{content:"";position:absolute;right:-56px;top:-76px;width:210px;height:210px;border:1px solid rgba(224,189,130,.14);border-radius:50%;box-shadow:0 0 70px rgba(224,189,130,.08);pointer-events:none}
      .morimensCommentHero .eyebrow{margin-bottom:7px}.morimensCommentHero h2{font-size:24px}.morimensCommentLead{max-width:760px;margin:9px 0 0;color:#aeb8c7;font-size:13px;line-height:1.75}.morimensCommentHint{display:flex;gap:7px;flex-wrap:wrap;margin-top:13px}.morimensCommentHint span{padding:5px 9px;border-radius:999px;border:1px solid rgba(213,177,118,.22);background:rgba(213,177,118,.07);color:#d9c7a7;font-size:10px}
      .morimensWalineWrap{margin-top:16px;padding:18px;border:1px solid rgba(148,163,184,.14);border-radius:16px;background:rgba(6,11,18,.5);box-shadow:inset 0 1px 0 rgba(255,255,255,.025)}
      #morimensWaline{--waline-theme-color:#d5b176;--waline-active-color:#efd39e;--waline-color:#c8d0dc;--waline-bg-color:transparent;--waline-bg-color-light:rgba(17,24,39,.78);--waline-bg-color-hover:rgba(31,41,55,.8);--waline-border-color:rgba(148,163,184,.22);--waline-disable-bg-color:rgba(15,23,42,.75);--waline-disable-color:#738096;--waline-info-bg-color:rgba(15,23,42,.62);--waline-info-color:#8794a7;--waline-border:1px solid var(--waline-border-color);--waline-box-shadow:none}
      #morimensWaline .wl-panel{border-radius:14px;background:rgba(10,16,25,.54);backdrop-filter:blur(8px)}#morimensWaline .wl-header{border-bottom-color:rgba(148,163,184,.16)}#morimensWaline .wl-editor{color:#edf2f7}#morimensWaline .wl-card{border-bottom-color:rgba(148,163,184,.13)}#morimensWaline .wl-card .wl-content{color:#d5dce6}#morimensWaline .wl-nick{color:#e2c99e}#morimensWaline .wl-btn{border-radius:9px}#morimensWaline .wl-btn.primary{background:linear-gradient(135deg,#8d6a43,#c29b60);border-color:#c29b60;color:#11151d;font-weight:900}#morimensWaline .wl-login-info,#morimensWaline .wl-meta-head{color:#8390a2}
      #morimensWaline .wl-emoji-popup{max-width:min(620px,calc(100vw - 56px))}
      #morimensWaline .wl-emoji-popup .wl-tab-wrapper{max-height:280px;padding:10px}
      #morimensWaline .wl-emoji-popup .wl-tab-wrapper>button{width:56px;height:56px;margin:3px;line-height:56px;border-radius:8px}
      #morimensWaline .wl-emoji-popup .wl-emoji{width:48px!important;height:48px!important;max-width:48px!important;max-height:48px!important;object-fit:contain}
      #morimensWaline .wl-emoji-popup .wl-emoji-preview{width:96px!important;height:96px!important;max-width:96px!important;max-height:96px!important;object-fit:contain}
      #morimensWaline .wl-preview .wl-emoji{width:auto!important;height:2.2em!important;max-width:4.4em!important;max-height:2.2em!important;vertical-align:-.52em;object-fit:contain}
      #morimensWaline .wl-card .wl-content .wl-emoji{width:auto!important;height:64px!important;max-width:128px!important;max-height:64px!important;margin:4px 6px!important;vertical-align:middle!important;object-fit:contain}
      .morimensWalineStatus{margin:12px 0 0;color:#8794a7;font-size:11px;line-height:1.6}.morimensWalineStatus.error{color:#e69a9f}.morimensWalineStatus.loading{color:#d8c199}
      @media(max-width:900px){.dtideControls,.dtideFilters{grid-template-columns:repeat(2,minmax(0,1fr))}.dtideUsageCards{grid-template-columns:repeat(2,minmax(0,1fr))}.dtideMembers{grid-template-columns:repeat(2,minmax(0,1fr))}.dtideInsightEnlight{grid-template-columns:repeat(2,minmax(0,1fr))}.dtideSquadMembers{grid-template-columns:repeat(2,minmax(0,1fr))}.dtideCompareGrid{grid-template-columns:1fr}}
      @media(max-width:820px){.morimensTabs{position:sticky!important;top:56px;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity;scrollbar-width:none;margin-left:-6px;margin-right:-6px;border-radius:12px;background:rgba(10,15,24,.97);backdrop-filter:none;gap:6px}.morimensTabs::-webkit-scrollbar{display:none}.morimensTabs .morimensTab{flex:0 0 auto;white-space:nowrap;scroll-snap-align:center;padding:9px 13px;font-size:13px}}
      .morimensToTop{position:fixed;right:14px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:10010;width:44px;height:44px;border-radius:50%;border:1px solid rgba(213,177,118,.45);background:rgba(12,16,23,.94);color:#f0d5a5;font:700 20px/1 system-ui,sans-serif;cursor:pointer;opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .2s,transform .2s,visibility .2s;box-shadow:0 6px 18px rgba(0,0,0,.4)}.morimensToTop.isShown{opacity:1;visibility:visible;transform:none}
      @media(max-width:580px){.morimensTabs{position:static}.dtideControls,.dtideFilters,.dtideStatGrid,.dtideUsageCards,.dtideGearSummary,.dtideCharacterInsight{grid-template-columns:1fr}.dtideField.span2{grid-column:auto}.dtideMembers{grid-template-columns:1fr}.dtideCharacterPortrait{grid-row:auto}.dtideCharacterPortraitImage{height:360px}.dtideSquadRow{grid-template-columns:22px minmax(0,1fr)}.dtideSquadRate{grid-column:2;text-align:left;display:flex;gap:6px;align-items:baseline}.dtideSquadMembers{grid-template-columns:repeat(2,minmax(0,1fr))}#morimensWaline .wl-emoji-popup .wl-tab-wrapper>button{width:50px;height:50px;line-height:50px}#morimensWaline .wl-emoji-popup .wl-emoji{width:44px!important;height:44px!important;max-width:44px!important;max-height:44px!important}#morimensWaline .wl-emoji-popup .wl-emoji-preview{width:84px!important;height:84px!important;max-width:84px!important;max-height:84px!important}#morimensWaline .wl-card .wl-content .wl-emoji{height:56px!important;max-width:112px!important;max-height:56px!important}}
    `;document.head.appendChild(s);
  }

  function announcementHtml(){return [
    '<strong>'+ui('公告：','Notice:')+'</strong>'+ui('目前已经是多种功能的工具箱，可根据标签取用。融灾榜单当期基本按天更新，目前数据主要为自行获取，部分会对接 Eremora 网站。','This is now a multi-purpose toolbox — pick what you need from the tabs. The current D-Zone leaderboard is updated roughly daily; the data is mostly collected by myself, with some of it synced from the Eremora site.'),
    '<span class="announcementTabs">'+ui('标签页与功能：','Tabs and features: ')+'</span>',
    '<span>'+ui('· 融灾榜单：当期 / 往期融灾队伍使用率、角色 / 命轮 / 造物榜、战斗数据榜、社区上传与导入；','· D-Zone Leaderboard: usage of current / past D-Zone teams, Awakener / wheel / creation rankings, battle stats, community uploads and import;')+'</span>',
    '<span>'+ui('· 战斗回放复盘：导入融灾战斗回放，还原逐回合出牌、伤害 / 防御 / 治疗统计，命轮、密契、造物触发与效果，守密人六维评分与 MVP 图片；','· Battle Replay Review: import a D-Zone replay to rebuild per-round plays, damage / defence / healing stats, wheel / covenant / creation triggers and effects, the Keeper six-dimension rating and MVP image;')+'</span>',
    '<span>'+ui('· 地图怪物总览：每期各区域地图、怪物特性与行动意图、初始造物；','· Map & Monster Overview: per-season zone maps, monster traits and intents, starting creations;')+'</span>',
    '<span>'+ui('· 自定义T表：拖放排 T 表，悬浮看详情，可导入导出和分享图片；','· Custom Tier List: drag-and-drop tiers with hover details, import / export and a shareable image;')+'</span>',
    '<span>'+ui('· 互助助战列表：可导入、更新的助战配置；','· Assist List: importable and updatable assist builds;')+'</span>',
    '<span>'+ui('· 伤害计算器：唤醒体 / 命轮 / 密契 / 造物伤害计算（测试中，欢迎反馈）；','· Damage Calculator: Awakener / wheel / covenant / creation damage calculation (in testing, feedback welcome);')+'</span>',
    '<span>'+ui('· 卡池活动复刻日历：卡池与活动月历、复刻空窗榜；','· Banner & Rerun Calendar: monthly banner / event calendar and rerun gap leaderboards;')+'</span>',
    '<span>'+ui('· 每日签、爱的节奏榜、留言板；','· Daily Fortune, Love Rhythm ranking and Guestbook;')+'</span>',
    '<span>'+ui('· 校猫日志：制作人 Mythag Cat ～ Light 在官方 Discord 的发言汇编，含版本公告、活动说明与玩家问答；','· Schoolcat Notes: an archive of producer Mythag Cat ～ Light’s official Discord messages, including patch notes, event posts and player Q&A;')+'</span>',
    '<span>'+ui('· 右上角：爱发电、视频发布、生日日历、更新日志、关于。','· Top right: 爱发电, release video, birthday calendar, changelog and about.')+'</span>',
    '<span>'+ui('数据来源：','Data sources: ')+'<a href="https://eremora.com/" target="_blank" rel="noopener noreferrer">Eremora</a> · <a href="https://docs.qq.com/sheet/DR2NCWEt4b3dpU01M" target="_blank" rel="noopener noreferrer">'+ui('旧版融灾425出场率在线文档','Legacy D-Zone 425 appearance-rate sheet')+'</a></span>',
    '<span>'+ui('我不是数据的制造者，我只是节奏的搬运工。','I do not manufacture the data; I only carry the rhythm.')+'</span>',
    '<span>'+ui('没有一无是处的唤醒体，只有恨铁不成钢的守密人。','There are no worthless Awakeners—only Keepers wishing they could do more.')+'</span>'
  ].join('<br>')}

  // ---------- top-right actions: video, changelog and about (the last two open a dialog) ----------
  const VIDEO_URL='https://www.bilibili.com/video/BV1MzeU66EPG/?spm_id_from=333.1387.homepage.video_card.click&vd_source=efc2a0b4226400a6761c7c467369fa05';
  // main notice: shown as a dialog on load unless the visitor chose "don't show again" for this version of the notice
  const NOTICE_VERSION='2026-10-03-toolbox';
  const noticeHidden=()=>{try{return localStorage.getItem('morimens.notice.hidden')===NOTICE_VERSION}catch{return false}};
  function setNoticeHidden(on){try{if(on)localStorage.setItem('morimens.notice.hidden',NOTICE_VERSION);else localStorage.removeItem('morimens.notice.hidden')}catch{}}
  function renderNotice(){
    const el=$('morimensNoticePanel');if(!el)return;
    const checked=$('noticeHide')?.checked??noticeHidden();
    el.innerHTML=`<div class="panelHead"><div><p class="eyebrow">NOTICE</p><h2>${ui('公告','Notice')}</h2></div></div><div class="morimensAnnouncement" style="margin:8px 0 14px">${announcementHtml()}</div><div class="noticeFoot" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;justify-content:space-between;border-top:1px solid rgba(148,163,184,.2);padding-top:12px"><label style="font-size:13px;color:#aab6c8;cursor:pointer"><input type="checkbox" id="noticeHide"${checked?' checked':''}> ${ui('下次不再提示','Don’t show again')}</label><button type="button" id="noticeOk" style="background:#3a2f17;color:#f1d69f;border:1px solid #f1d69f;border-radius:8px;padding:7px 18px;cursor:pointer">${ui('我知道了','Got it')}</button></div>`;
  }
  document.addEventListener('click',e=>{if(e.target?.id==='noticeOk')closeModal()});
  document.addEventListener('change',e=>{if(e.target?.id==='noticeHide')setNoticeHidden(e.target.checked)});
  function openModal(name){
    const modal=$('morimensModal');if(!modal)return;
    const body=modal.querySelector('.morimensModalBody'),want=name==='about'?'morimensAboutPanel':name==='birthday'?'morimensBirthdayPanel':name==='notice'?'morimensNoticePanel':'morimensChangelogPanel';
    for(const id of ['morimensChangelogPanel','morimensAboutPanel','morimensBirthdayPanel','morimensNoticePanel'])if($(id))$(id).hidden=id!==want;
    if(name==='notice')renderNotice();
    if(name==='birthday')window.MorimensBirthdays?.render($('morimensBirthdayPanel'));
    modal.hidden=false;body.scrollTop=0;document.body.classList.add('morimensModalOpen');
    history.replaceState(null,'',`#${name}`);
    if(name==='about')loadAboutSubmissionRecords();
    modal.querySelector('.morimensModalClose')?.focus();
  }
  function closeModal(){
    const modal=$('morimensModal');if(!modal||modal.hidden)return;
    if(!$('morimensNoticePanel')?.hidden&&$('noticeHide')?.checked)setNoticeHidden(true);
    modal.hidden=true;document.body.classList.remove('morimensModalOpen');
    const keep=document.querySelector('#morimensTabs .morimensTab[aria-selected="true"]')?.id||'';
    const map={morimensDtideTab:'dtide',morimensZonesTab:'zones',morimensMainHardTab:'mainhard',morimensReplayTab:'replay',morimensTierTab:'tier',morimensAssistTab:'assist',morimensCalcTab:'calc',morimensSummonTab:'summon',morimensFortuneTab:'fortune',morimensLoveTab:'love',morimensCatlogTab:'catlog','morimensTab-box':'box','morimensTab-xp':'xp','morimensTab-growcalc':'growcalc',morimensCommentsTab:'comments'};
    if(keep&&map[keep])history.replaceState(null,'',`#${map[keep]}`);
    else history.replaceState(null,'',location.pathname+location.search);
  }
  function refreshTopActions(){
    const bar=$('morimensTopActions');if(!bar)return;window.__morimensTopSync?.();
    bar.querySelector('[data-top=video] span').textContent=ui('视频发布','Release video');
    bar.querySelector('[data-top=afdian] span').textContent=ui('爱发电','爱发电');
    bar.querySelector('[data-top=afdian]').title=ui('爱发电','爱发电');
    bar.querySelector('[data-top=notice]').textContent='📢 '+ui('公告','Notice');
    bar.querySelector('[data-top=birthday]').textContent='🎂 '+ui('生日日历','Birthdays');
    bar.querySelector('[data-top=changelog]').textContent=ui('更新日志','Changelog');
    bar.querySelector('[data-top=about]').textContent=ui('关于','About');
    bar.querySelector('[data-top=video]').title=ui('查看本次更新介绍视频','Watch the update overview video');
    const sw=$('morimensLangSwitch');
    if(sw&&innerWidth>700)bar.style.right=Math.round(innerWidth-sw.getBoundingClientRect().left+10)+'px';else bar.style.right='';
    const close=document.querySelector('#morimensModal .morimensModalClose');if(close)close.setAttribute('aria-label',ui('关闭','Close'));
  }
  function setupBackToTop(){
    if($('morimensToTop'))return;
    const b=document.createElement('button');b.id='morimensToTop';b.type='button';b.className='morimensToTop';b.textContent='↑';
    const lab=()=>{const t=ui('回到顶部','Back to top');b.setAttribute('aria-label',t);b.title=t};lab();window.addEventListener('morimens-language-change',lab);
    b.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));document.body.appendChild(b);
    let ticking=false;const upd=()=>{ticking=false;b.classList.toggle('isShown',(window.scrollY||document.documentElement.scrollTop||0)>520)};
    window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(upd)}},{passive:true});upd();
    // keep the chosen tab visible in the horizontally scrolling tab strip
    document.addEventListener('click',e=>{const t=e.target.closest?.('.morimensTab');if(t&&t.scrollIntoView)setTimeout(()=>t.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'}),0)},{passive:true});
  }
  function setupTopActions(changelog,about){
    if($('morimensTopActions'))return;
    const style=document.createElement('style');
    style.textContent='.morimensTopActions{position:fixed;top:14px;right:140px;z-index:10020;display:flex;gap:6px;align-items:center;padding:4px;border:1px solid rgba(213,177,118,.28);border-radius:12px;background:rgba(12,16,23,.88);backdrop-filter:blur(12px);box-shadow:0 8px 28px rgba(0,0,0,.3)}.morimensTopActions a,.morimensTopActions button{border:0;border-radius:8px;padding:7px 11px;font:600 12px/1 system-ui,"Microsoft YaHei",sans-serif;cursor:pointer;text-decoration:none;white-space:nowrap}.morimensTopActions button{background:transparent;color:#aeb8c7}.morimensTopActions button:hover{background:rgba(213,177,118,.18);color:#f4dfb9}.morimensTopActions .topVideo{display:inline-flex;gap:6px;align-items:center;background:linear-gradient(135deg,#d94f6a,#f08a4b);color:#fff;animation:topVideoPulse 2.6s infinite}.morimensTopActions .topAfdian{display:inline-flex;gap:5px;align-items:center;background:linear-gradient(135deg,#7a5cff,#b86bff);color:#fff}.morimensTopActions .topAfdian:hover{filter:brightness(1.12)}.morimensTopActions .topVideo:hover{filter:brightness(1.1)}@keyframes topVideoPulse{0%{box-shadow:0 0 0 0 rgba(240,138,75,.5)}70%{box-shadow:0 0 0 9px rgba(240,138,75,0)}100%{box-shadow:0 0 0 0 rgba(240,138,75,0)}}.morimensTopActions :focus-visible{outline:2px solid #d5b176;outline-offset:2px}@media(max-width:700px){.morimensTopActions{top:50px;right:8px;max-width:calc(100vw - 16px);flex-wrap:wrap;justify-content:flex-end}.morimensTopActions button.topToggle{display:inline-flex}.morimensTopActions.isCollapsed{padding:3px}.morimensTopActions.isCollapsed>:not(.topToggle){display:none}}.morimensTopActions .topToggle{display:none;align-items:center;gap:5px;background:rgba(213,177,118,.16)!important;color:#f4dfb9!important}@media(prefers-reduced-motion:reduce){.morimensTopActions .topVideo{animation:none}}.morimensModal{position:fixed;inset:0;z-index:10040;display:flex;align-items:flex-start;justify-content:center;padding:4vh 12px;background:rgba(3,6,12,.72);backdrop-filter:blur(3px)}.morimensModal[hidden]{display:none}.morimensModalBox{position:relative;width:min(980px,100%);max-height:92vh;display:flex;flex-direction:column;border:1px solid rgba(213,177,118,.35);border-radius:14px;background:#0d131c;box-shadow:0 24px 70px rgba(0,0,0,.6)}.morimensModalBody{overflow:auto;padding:6px 14px 18px}.morimensModalClose{position:absolute;top:8px;right:10px;z-index:2;width:32px;height:32px;border:1px solid rgba(148,163,184,.35);border-radius:50%;background:#111827;color:#dbe4f0;font-size:16px;cursor:pointer}.morimensModalClose:hover{border-color:#f1d69f;color:#f1d69f}body.morimensModalOpen{overflow:hidden}';
    document.head.appendChild(style);
    const bar=document.createElement('div');bar.id='morimensTopActions';bar.className='morimensTopActions';
    bar.innerHTML=`<button type="button" class="topToggle" data-top="toggle" aria-expanded="false"></button><a class="topAfdian" data-top="afdian" href="https://afdian.com/a/qingdengbuyi" target="_blank" rel="noopener noreferrer">♥ <span></span></a><a class="topVideo" data-top="video" href="${VIDEO_URL}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M17.8 4.2l1.9-1.9a.9.9 0 10-1.3-1.3l-2.5 2.5h-3.8L9.6 1A.9.9 0 108.3 2.3l1.9 1.9H6.5A4.5 4.5 0 002 8.7v8.8A4.5 4.5 0 006.5 22h11a4.5 4.5 0 004.5-4.5V8.7a4.5 4.5 0 00-4.2-4.5zM20 17.5c0 1.4-1.1 2.5-2.5 2.5h-11A2.5 2.5 0 014 17.5V8.7c0-1.4 1.1-2.5 2.5-2.5h11c1.4 0 2.5 1.1 2.5 2.5v8.8zM8 11a1 1 0 011 1v1.5a1 1 0 11-2 0V12a1 1 0 011-1zm8 0a1 1 0 011 1v1.5a1 1 0 11-2 0V12a1 1 0 011-1z"/></svg> <span></span></a><button type="button" data-top="notice"></button><button type="button" data-top="birthday"></button><button type="button" data-top="changelog"></button><button type="button" data-top="about"></button>`;
    document.body.appendChild(bar);setupBackToTop();
    // phones: the bar stays fixed on screen, so it can be folded into one small button
    {const tg=bar.querySelector('.topToggle'),KEY='morimens.topActionsOpen';let open=false;try{open=localStorage.getItem(KEY)==='1'}catch{}
      const sync=()=>{bar.classList.toggle('isCollapsed',!open);tg.setAttribute('aria-expanded',String(open));tg.textContent=open?ui('收起 ▲','Hide ▲'):ui('菜单 ▼','Menu ▼')};
      tg.addEventListener('click',()=>{open=!open;try{localStorage.setItem(KEY,open?'1':'0')}catch{}sync()});
      window.__morimensTopSync=sync;sync();window.addEventListener('resize',sync)}
    const modal=document.createElement('div');modal.id='morimensModal';modal.className='morimensModal';modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
    modal.innerHTML='<div class="morimensModalBox"><button type="button" class="morimensModalClose">✕</button><div class="morimensModalBody"></div></div>';
    changelog.hidden=false;about.hidden=true;
    const birthday=document.createElement('div');birthday.id='morimensBirthdayPanel';birthday.hidden=true;
    const notice=document.createElement('div');notice.id='morimensNoticePanel';notice.hidden=true;
    modal.querySelector('.morimensModalBody').append(changelog,about,birthday,notice);
    document.body.appendChild(modal);
    bar.querySelector('[data-top=notice]').addEventListener('click',()=>openModal('notice'));
    bar.querySelector('[data-top=birthday]').addEventListener('click',()=>openModal('birthday'));
    bar.querySelector('[data-top=changelog]').addEventListener('click',()=>openModal('changelog'));
    bar.querySelector('[data-top=about]').addEventListener('click',()=>openModal('about'));
    modal.querySelector('.morimensModalClose').addEventListener('click',closeModal);
    modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)closeModal()});
    window.addEventListener('resize',refreshTopActions);
    refreshTopActions();setTimeout(refreshTopActions,600);
  }

  function setupTabs(){
    const main=document.querySelector('main.wrap'),hero=main?.querySelector('.hero'),grid=main?.querySelector('.grid2');if(!main||!hero||!grid||$('morimensTabs'))return;
    const standalone=document.body.dataset.morimensStandalone||'';
    const source=Array.from(main.children).find(x=>x!==hero&&x!==grid&&x.matches?.('section.panel'))||null;
    if(!document.querySelector('.morimensDemoBadge')){const badge=document.createElement('div');badge.className='morimensDemoBadge';badge.textContent='demo';document.body.appendChild(badge)}
        const tabs=document.createElement('nav');tabs.id='morimensTabs';tabs.className='morimensTabs';tabs.setAttribute('role','tablist');tabs.innerHTML='<button class="morimensTab" id="morimensDtideTab" role="tab" aria-selected="true" aria-controls="morimensDtidePanel">融灾榜单</button><button class="morimensTab" id="morimensZonesTab" role="tab" aria-selected="false" aria-controls="morimensZonesPanel">地图怪物总览</button><button class="morimensTab" id="morimensReplayTab" role="tab" aria-selected="false" aria-controls="morimensReplayPanel">战斗回放复盘</button><button class="morimensTab" id="morimensMainHardTab" role="tab" aria-selected="false" aria-controls="morimensMainHardPanel">主线困难榜单</button><button class="morimensTab" id="morimensTierTab" role="tab" aria-selected="false" aria-controls="morimensTierPanel">自定义T表</button><button class="morimensTab" id="morimensAssistTab" role="tab" aria-selected="false" aria-controls="morimensAssistPanel">互助助战列表</button><button class="morimensTab" id="morimensCalcTab" role="tab" aria-selected="false" aria-controls="morimensCalcPanel">伤害计算器</button><button class="morimensTab" id="morimensSummonTab" role="tab" aria-selected="false" aria-controls="morimensSummonPanel">卡池活动复刻日历</button><button class="morimensTab" id="morimensFortuneTab" role="tab" aria-selected="false" aria-controls="morimensFortunePanel">每日签</button><button class="morimensTab" id="morimensLoveTab" role="tab" aria-selected="false" aria-controls="morimensLovePanel">爱的节奏榜</button><button class="morimensTab" id="morimensCatlogTab" role="tab" aria-selected="false" aria-controls="morimensCatlogPanel">校猫日志</button><button class="morimensTab" id="morimensChangelogTab" hidden style="display:none" role="tab" aria-selected="false" aria-controls="morimensChangelogPanel">更新日志</button><button class="morimensTab" id="morimensTab-box" role="tab" aria-selected="false" aria-controls="morimensBoxPanel">定制配队推荐<span class="morimensTabBeta">beta</span></button><button class="morimensTab" id="morimensTab-xp" role="tab" aria-selected="false" aria-controls="morimensXpPanel">XP排名鉴定<span class="morimensTabBeta">new</span></button><button class="morimensTab" id="morimensTab-growcalc" role="tab" aria-selected="false" aria-controls="morimensGrowPanel">培养计算器</button><button class="morimensTab" id="morimensCommentsTab" role="tab" aria-selected="false" aria-controls="morimensCommentsPanel">留言板</button><button class="morimensTab" id="morimensAboutTab" hidden style="display:none" role="tab" aria-selected="false" aria-controls="morimensAboutPanel">关于</button>';
    if(tabs.querySelector('#morimensAssistTab'))tabs.querySelector('#morimensAssistTab').textContent=ui('互助助战列表','Assist List');
    if(tabs.querySelector('#morimensSummonTab'))tabs.querySelector('#morimensSummonTab').textContent=ui('卡池活动复刻日历','Banner & Rerun Calendar');if(tabs.querySelector('#morimensTab-box'))tabs.querySelector('#morimensTab-box').firstChild.textContent=ui('定制配队推荐','Custom Lineup');
    if(tabs.querySelector('#morimensDtideTab'))tabs.querySelector('#morimensDtideTab').textContent=ui('融灾榜单','D-Zone Leaderboard');if(tabs.querySelector('#morimensZonesTab'))tabs.querySelector('#morimensZonesTab').textContent=ui('地图怪物总览','Map & Monster Overview');if(tabs.querySelector('#morimensTierTab'))tabs.querySelector('#morimensTierTab').textContent=ui('自定义T表','Custom Tier List');if(tabs.querySelector('#morimensMainHardTab'))tabs.querySelector('#morimensMainHardTab').textContent=ui('主线困难榜单','Hard Main-story');if(tabs.querySelector('#morimensReplayTab'))tabs.querySelector('#morimensReplayTab').textContent=ui('战斗回放复盘','Replay Review');if(tabs.querySelector('#morimensCatlogTab'))tabs.querySelector('#morimensCatlogTab').textContent=ui('校猫日志',"Schoolcat's Notes");if(tabs.querySelector('#morimensTab-xp'))tabs.querySelector('#morimensTab-xp').firstChild.textContent=ui('XP排名鉴定','XP Rank Test');if(tabs.querySelector('#morimensTab-growcalc'))tabs.querySelector('#morimensTab-growcalc').textContent=ui('培养计算器','Growth Calc');
        const calc=document.createElement('div');calc.id='morimensCalcPanel';calc.setAttribute('role','tabpanel');calc.appendChild(grid.querySelector('[aria-labelledby="calcTitle"]'));
    const fortune=document.createElement('div');fortune.id='morimensFortunePanel';fortune.setAttribute('role','tabpanel');fortune.hidden=true;fortune.appendChild(grid.querySelector('.fortuneCard'));
    if(standalone==='calc'||standalone==='fortune'){hero.remove();main.querySelector('.topbar')?.remove();grid.remove();if(standalone==='calc'){main.appendChild(calc)}else{main.appendChild(fortune);fortune.hidden=false}return;}
    if(source)calc.appendChild(source);
    const dtide=document.createElement('div');dtide.id='morimensDtidePanel';dtide.setAttribute('role','tabpanel');dtide.innerHTML='<section class="panel"><p style="padding:14px 6px;color:#93a1b1;font-size:12px">'+ui('融灾榜单正在载入…','Loading D-Zone leaderboard…')+'</p></section>';
    const zones=document.createElement('div');zones.id='morimensZonesPanel';zones.setAttribute('role','tabpanel');zones.hidden=true;
    const tier=document.createElement('div');tier.id='morimensTierPanel';tier.setAttribute('role','tabpanel');tier.hidden=true;
    const summon=document.createElement('div');summon.id='morimensSummonPanel';summon.setAttribute('role','tabpanel');summon.hidden=true;
    const assist=document.createElement('div');assist.id='morimensAssistPanel';assist.setAttribute('role','tabpanel');assist.hidden=true;assist.innerHTML=assistListHtml();
    const love=document.createElement('div');love.id='morimensLovePanel';love.setAttribute('role','tabpanel');love.hidden=true;love.innerHTML=loveRankingHtml();
    const changelog=document.createElement('div');changelog.id='morimensChangelogPanel';changelog.setAttribute('role','tabpanel');changelog.hidden=true;changelog.innerHTML=changelogHtml();
    const comments=document.createElement('div');comments.id='morimensCommentsPanel';comments.setAttribute('role','tabpanel');comments.hidden=true;comments.innerHTML=commentsHtml();
    const about=document.createElement('div');about.id='morimensAboutPanel';about.setAttribute('role','tabpanel');about.hidden=true;about.innerHTML=aboutHtml();
    /* 定制配队推荐的页签改成**静态渲染**：以前由 morimens-box.js 在模块载入后 add() 上来，
       而 box 排在二十多个 await import 的最后，别人打开页面时标签栏早渲染完了，
       这个页签要过几秒才「跳」出来。现在页签 + 面板跟其它页签一起建，
       box.js 只负责往里面填内容（见其 boot()）。 */
    const boxPanel=document.createElement('div');boxPanel.id='morimensBoxPanel';boxPanel.setAttribute('role','tabpanel');boxPanel.hidden=true;boxPanel.innerHTML='<p style="padding:20px 4px;color:#93a1b1;font-size:12px">定制配队推荐正在载入…</p>';
    /* 其余晚加载的页签（主线困难 / 回放复盘 / 校猫日志 / XP 鉴定 / 培养计算器）也在这里静态建好占位，
       这样标签栏一出现就是完整的；各模块载入后只负责往自己的面板里填内容，不再「过几秒跳一个标签出来」。 */
    const pendingPanel=(id,text)=>{const p=document.createElement('div');p.id=id;p.setAttribute('role','tabpanel');p.hidden=true;p.innerHTML='<section class="panel"><p style="padding:14px 6px;color:#93a1b1;font-size:12px">'+text+'</p></section>';return p};
    const mainHardPanel=pendingPanel('morimensMainHardPanel','主线困难榜单正在载入…');
    const replayPanel=pendingPanel('morimensReplayPanel','战斗回放复盘正在载入…');
    const catlogPanel=pendingPanel('morimensCatlogPanel','校猫日志正在载入…');
    const xpPanel=pendingPanel('morimensXpPanel','XP 排名鉴定正在载入…');
    const growPanel=pendingPanel('morimensGrowPanel','培养计算器正在载入…');
    hero.after(tabs,dtide,zones,tier,assist,calc,summon,fortune,love,boxPanel,comments,mainHardPanel,replayPanel,catlogPanel,xpPanel,growPanel);$('morimensBootShell')?.remove();document.body.classList.remove('morimensBooting');const extraTabs=[{name:'mainhard',tab:$('morimensMainHardTab'),panel:mainHardPanel},{name:'replay',tab:$('morimensReplayTab'),panel:replayPanel},{name:'catlog',tab:$('morimensCatlogTab'),panel:catlogPanel},{name:'xp',tab:$('morimensTab-xp'),panel:xpPanel},{name:'growcalc',tab:$('morimensTab-growcalc'),panel:growPanel}];
    /* dtide 现在最先加载，其它模块可能还没求值：深链 / 提前点击时轮询等模块挂上再打开 */
    const laterOpen=(ready,run)=>{if(ready()){run();return}let n=0;const timer=setInterval(()=>{if(ready()){clearInterval(timer);run()}else if(++n>800)clearInterval(timer)},60)};
    const activate=name=>{if(name==='changelog'||name==='about'||name==='birthday'||name==='notice'){openModal(name);return}closeModal();const isS=name==='summon',isT=name==='tier',isZ=name==='zones',isD=name==='dtide',isH=name==='assist',isC=name==='calc',isF=name==='fortune',isR=name==='love',isL=name==='changelog',isM=name==='comments',isA=name==='about',isB=name==='box';for(const [id,on] of [['morimensDtideTab',isD],['morimensZonesTab',isZ],['morimensTierTab',isT],['morimensAssistTab',isH],['morimensCalcTab',isC],['morimensSummonTab',isS],['morimensFortuneTab',isF],['morimensLoveTab',isR],['morimensTab-box',isB],['morimensCommentsTab',isM]])$(id).setAttribute('aria-selected',String(on));dtide.hidden=!isD;zones.hidden=!isZ;tier.hidden=!isT;assist.hidden=!isH;calc.hidden=!isC;summon.hidden=!isS;fortune.hidden=!isF;love.hidden=!isR;comments.hidden=!isM;boxPanel.hidden=!isB;history.replaceState(null,'',`#${name}`);window.MorimensOnTabActivate?.(name);window.MorimensEnsureTab?.(name);if(isD)loadOnce();if(isZ)laterOpen(()=>window.MorimensDtideZones?.open,()=>window.MorimensDtideZones.open());if(isT)laterOpen(()=>window.MorimensTierList?.open,()=>window.MorimensTierList.open());if(isS)laterOpen(()=>window.MorimensSummonCalendar?.open,()=>window.MorimensSummonCalendar.open());if(isH){laterOpen(()=>window.MorimensAssistList?.open,()=>window.MorimensAssistList.open());window.dispatchEvent(new CustomEvent('morimens-assist-list-open'))}if(isR){laterOpen(()=>window.MorimensLoveRanking?.open,()=>window.MorimensLoveRanking.open());window.dispatchEvent(new CustomEvent('morimens-love-ranking-open'))}if(isM)initComments();if(isB)laterOpen(()=>window.MorimensBox?.ensure,()=>window.MorimensBox.ensure());for(const e of extraTabs){e.panel.hidden=e.name!==name;if(e.tab)e.tab.setAttribute('aria-selected',String(e.name===name))}};
    $('morimensDtideTab').addEventListener('click',()=>activate('dtide'));$('morimensZonesTab').addEventListener('click',()=>activate('zones'));$('morimensTierTab').addEventListener('click',()=>activate('tier'));$('morimensAssistTab').addEventListener('click',()=>activate('assist'));$('morimensCalcTab').addEventListener('click',()=>activate('calc'));$('morimensSummonTab').addEventListener('click',()=>activate('summon'));$('morimensFortuneTab').addEventListener('click',()=>activate('fortune'));$('morimensLoveTab').addEventListener('click',()=>activate('love'));$('morimensChangelogTab').addEventListener('click',()=>activate('changelog'));$('morimensTab-box').addEventListener('click',()=>activate('box'));$('morimensCommentsTab').addEventListener('click',()=>activate('comments'));$('morimensAboutTab').addEventListener('click',()=>activate('about'));const initialRaw=String(window.MorimensInitialHash||location.hash||'').replace(/^#/,'');const initialTab=initialRaw==='awaken'?'summon':initialRaw;if(['dtide','zones','tier','assist','calc','summon','fortune','love','comments','box','mainhard','replay','catlog','xp','growcalc'].includes(initialTab))activate(initialTab);for(const e of extraTabs){e.tab?.addEventListener('click',()=>activate(e.name))}
    // 其他脚本（例如定制配队推荐）可以往标签栏里加自己的页签
    window.MorimensTabs={activate,ui,list:extraTabs,add(entry){
      if(!entry||!entry.panel||!entry.name)return null;
      const exists=extraTabs.find(e=>e.name===entry.name);
      if(exists)return exists;
      const btn=document.createElement('button');btn.type='button';btn.className='morimensTab';btn.id=`morimensTab-${entry.name}`;btn.setAttribute('role','tab');btn.textContent=entry.label;
      const anchor=$('morimensCommentsTab')||$('morimensAboutTab');
      if(anchor&&anchor.parentNode===tabs)tabs.insertBefore(btn,anchor);else tabs.appendChild(btn);
      btn.addEventListener('click',()=>activate(entry.name));
      entry.tab=btn;entry.panel.hidden=true;
      const beforePanel=$('morimensCommentsPanel');
      if(beforePanel&&beforePanel.parentNode===main)main.insertBefore(entry.panel,beforePanel);else main.appendChild(entry.panel);
      extraTabs.push(entry);
      return entry;
    }};
    setupTopActions(changelog,about);if(['#changelog','#about','#birthday','#notice'].includes(location.hash))openModal(location.hash.slice(1));
    else if(!noticeHidden())openModal('notice');
  }

  function loveRankingHtml(){return `
    <section class="panel" aria-labelledby="morimensLoveRankingTitle">
      <div class="loveRankHero">
        <div>
          <p class="eyebrow">LOVE RHYTHM RANKING</p>
          <h2 id="morimensLoveRankingTitle">爱的节奏榜</h2>
          <p class="loveRankLead">给喜欢的唤醒体点赞，也可以点踩。榜单按 <b>赞 − 踩</b> 的净分实时排序，颜色深浅表示当前净分热度。</p>
        </div>
        <div class="loveRankLegend" aria-label="热力图图例"><span><i class="hot"></i>正向热度</span><span><i class="cold"></i>负向热度</span></div>
      </div>
      <div id="morimensLoveRankingStatus" class="loveRankStatus">等待载入角色数据……</div>
      <div id="morimensLoveRankingList" class="loveRankList" aria-live="polite"></div>
    </section>
  `}

  let commentsLoading=false,commentsLoaded=false,commentsApp=null;
  function commentsHtml(){return `
    <section class="panel" aria-labelledby="morimensCommentsTitle">
      <div class="morimensCommentHero">
        <p class="eyebrow">KEEPER'S MESSAGE BOARD</p>
        <h2 id="morimensCommentsTitle">守密人留言板</h2>
        <p class="morimensCommentLead">欢迎在这里交流《忘却前夜》、融灾榜单、角色配置与网页建议。留言由 Waline 提供在线存储，可跨设备查看。</p>
        <div class="morimensCommentHint"><span>匿名可用</span><span>昵称 / 邮箱非必填</span><span>最多 300 字</span><span>最新留言优先</span></div>
      </div>
      <div class="morimensWalineWrap">
        <div id="morimensWaline"></div>
        <p id="morimensWalineStatus" class="morimensWalineStatus loading">正在连接留言板……</p>
      </div>
    </section>
  `}
  async function resolveGuestbookPath(){
    const server='https://morimens.qingdengbuyi.top/api/waline';
    try{
      const response=await fetch(server+'/api/comment?type=recent&count=50',{cache:'no-store'});
      if(!response.ok)throw new Error('HTTP '+response.status);
      const payload=await response.json();
      if(payload&&payload.errno)throw new Error(payload.errmsg||('Waline errno '+payload.errno));
      const rows=Array.isArray(payload?.data)?payload.data:Array.isArray(payload?.data?.data)?payload.data.data:[];
      const counts=new Map();
      for(const row of rows){
        const path=String(row?.url||row?.path||'').trim();
        if(!path||path.startsWith('/__qdby_site_views__/')||path.startsWith('/__morimens_assist_submissions__/'))continue;
        counts.set(path,(counts.get(path)||0)+1);
      }
      for(const path of ['/','/index.html','/guestbook','/comments','/message'])if(counts.has(path))return path;
      return [...counts.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||'/';
    }catch(error){
      console.warn('Waline guestbook path discovery failed, fallback to /',error);
      return '/';
    }
  }
  async function initComments(){
    if(commentsLoaded||commentsLoading)return;
    commentsLoading=true;
    const status=$('morimensWalineStatus');
    try{
      if(!document.querySelector('link[data-morimens-waline]')){
        const link=document.createElement('link');link.rel='stylesheet';link.href='https://unpkg.com/@waline/client@v3/dist/waline.css';link.dataset.morimensWaline='true';document.head.appendChild(link);
      }
      const [{init},{MORIMENS_EMOJI_PRESET},guestbookPath]=await Promise.all([import('https://unpkg.com/@waline/client@v3/dist/waline.js'),import('./waline-morimens-emoji.js?v=20260920.2'),resolveGuestbookPath()]);
      commentsApp=init({el:'#morimensWaline',serverURL:'https://morimens.qingdengbuyi.top/api/waline',path:guestbookPath,lang:zh()?'zh-CN':'en-US',emoji:[MORIMENS_EMOJI_PRESET],meta:['nick','mail','link'],requiredMeta:[],login:'disable',wordLimit:300,pageSize:10,commentSorting:'latest'});
      commentsLoaded=true;
      if(status)status.remove();
    }catch(error){
      console.error('Waline load failed',error);
      if(status){status.innerHTML=zh()?'留言板连接失败。（评论服务未响应）':'Guestbook connection failed. (comment service unreachable)';status.classList.remove('loading');status.classList.add('error')}
    }finally{commentsLoading=false}
  }

  function changelogHtml(){return `
    <section class="panel" aria-labelledby="morimensChangelogTitle">
      <div class="panelHead"><div><p class="eyebrow">CHANGELOG</p><h2 id="morimensChangelogTitle">${ui('更新日志','Changelog')}</h2><p class="panelLead">${ui('记录忘忘看报的重要功能与重大更新。','Major features and updates for Morimens Weekly.')}</p></div><span class="statusPill">${ui('持续更新','Ongoing')}</span></div>
      <div class="sourceList">
        <div class="sourceItem"><strong>2026-12-28</strong><br>${ui('第76期融灾榜单刷新到 12月28日 14:26 快照（Top 2000：2,000 人 / 9,867 行配队）','Season 76 board refreshed to the Dec 28 14:26 snapshot: Top 2,000, 2,000 players and 9,867 team rows')}</div>
        <div class="sourceItem"><strong>2026-12-25</strong><br>${ui('第76期融灾榜单刷新到 12月25日 01:23 快照（Top 2000：1,999 人 / 9,724 行配队）','Season 76 board refreshed to the Dec 25 01:23 snapshot: Top 2,000, 1,999 players and 9,724 team rows')}</div>
        <div class="sourceItem"><strong>2026-12-22</strong><br>${ui('第76期融灾榜单刷新到 12月22日 20:09 快照（Top 2000 全量：1,998 人 / 8,834 行配队）','Season 76 board refreshed to the Dec 22 20:09 snapshot: full Top 2,000, 1,998 players and 8,834 team rows')}</div>
        <div class="sourceItem"><strong>2026-12-21</strong><br>${ui('第75期融灾终榜结算（2,000 人 / 9,922 行配队）并上线 7 版终榜特刊；第76期「血肉戒指」开榜，当前为 Top 1000 快照','Season 75 final board settled (2,000 players) and its 7-page final report is live; Season 76 Caro Ring opened, currently a Top 1000 snapshot')}</div>
        <div class="sourceItem"><strong>2026-12-21</strong><br>${ui('第75期融灾终榜结算：采用 12月21日 17:37 抓取的最终 Top 2000 快照（2,000 人全部带配队详情，9,922 行配队），第75期标记为已结算终榜；第75期终榜特刊同步上线。','Season 75 D-Zone final board: the settled Top 2,000 snapshot captured at Dec 21, 17:37 (all 2,000 players with team details, 9,922 team rows); Season 75 is now marked as the settled final board and its final report is published.')}</div>
        <div class="sourceItem"><strong>2026-12-13</strong><br>${ui('第75期融灾榜单刷新：12月13日 02:28 抓取的 Top 2000 快照，2,000 人全部带配队详情（9,930 行配队），低配榜与玩家近期排名同步重算；「角色 / 命轮近期出场率」里 52 个造物名改用客户端官方中文（含 2.7.0 新增与创构造物），不再出现 #编号 或旧译名。','Season 75 D-Zone leaderboard refreshed: the Top 2,000 snapshot captured at Dec 13, 02:28, all 2,000 players with team details (9,930 team rows); the low-investment board and the recent-player ranking are recalculated too. The appearance-rate tabs now show the official Chinese name of 52 creations (including the 2.7.0 additions and crafted creations), with no more bare #ids or outdated translations.')}</div>
        <div class="sourceItem"><strong>2026-12-10</strong><br>${ui('两个出场率榜单现在跟随上方的难度筛选：切换难度会读取该难度的数据（分母改为该难度当期的出场人数），展开明细同样是该难度口径；同时修掉了切换难度后页签被顶回「角色榜单」的问题。反复切换页签改为复用已渲染的表格、连续点击合并成一次渲染，不再每次都整表重建。','Both appearance-rate tabs now follow the difficulty select above: switching it loads that difficulty’s data (the denominator becomes the players who entered that difficulty), and the expanded breakdown uses the same scope. Switching the difficulty no longer knocks the tab back to “Awakener ranking”, and flipping between tabs reuses the rendered table instead of rebuilding it on every click.')}</div>
        <div class="sourceItem"><strong>2026-12-10</strong><br>${ui('「玩家近期排名」展开一个玩家原本要下载六期的低配榜单文件（约 6 MB），现在改成按玩家预分片：每名玩家一次只取约 25 KB 的一个分片，并写入浏览器缓存，同一玩家再次打开零请求；鼠标停在行上会提前取好。展开 / 收起改为就地更新，不再重排整张表；角色出场率先出，与平均值的 ↑↓ 对比随后补上。','Opening a player used to download six low-investment board files (~6 MB); the data is now pre-sharded per player, so one ~25 KB request opens it and the browser cache makes a second visit free. Resting the pointer on a row prefetches its shard, expand / collapse updates in place instead of re-rendering the whole table, and the appearance-rate block paints before the ↑↓ average comparison arrives.')}</div>
        <div class="sourceItem"><strong>2026-12-10</strong><br>${ui('「玩家近期排名」展开后新增该玩家的角色出场率：汇总最近十期用过的角色，列出出场期次与占比，并用颜色标出最常用的启灵等级（越暖启灵越高）；卡片底色是该角色本人的出场率热力，↑↓ 标出与该角色近期平均出场率的差值。同时把两个新标签改名为「角色近期出场率」「命轮近期出场率」。','The recent-player ranking now opens with the player’s Awakener appearance rate: the Awakeners used over the latest ten seasons, the seasons and share of each, and the most used Enlightenment level shown by colour (warmer = higher); the card background is heat-mapped by the player’s own rate and ↑↓ marks the gap to the character’s recent average. The two new tabs are renamed to “Awakener appearance rate” and “Wheel appearance rate”.')}</div>
        <div class="sourceItem"><strong>2026-12-10</strong><br>${ui('新增「角色近期出场率」「命轮近期出场率」两个标签：汇总第 68 期到当前的融灾配队明细，逐期给出出场率、排名与助战率，点表头可按任一期排序，合计列附总出场率与启灵（命轮为叠位）分布。出场率按人次统计：该期用过它的玩家数 ÷ 该期玩家数，一名玩家无论上几支队都只算一次；晚上线的角色只统计上线之后的期次。表格按出场率着热力图（与原生角色榜单同色阶），点行展开该角色 / 命轮全部期次合并的配队、命轮、密契、钥令与造物 Top 10，并标注各期戒指；造物统计已剔除各禁区初始造物、锈蚀钥匙、赛季戒指，以及除该角色自己以外的维度影像。','New “Awakener appearance rate” and “Wheel appearance rate” tabs: the D-Zone lineup details from Season 68 to the current season, with the appearance rate, rank and assist rate of every season, sortable by any season, plus the total rate and the Enlightenment (wheel stack for wheels) distribution. The rate counts players: players who used it ÷ players of that season, once per player however many lineups they played; late releases only count the seasons from their release on. Cells use the same heat scale as the Awakener board; expand a row for the Top 10 lineups, wheels, covenants, key tokens and creations merged over every season, with each season’s ring listed; creations exclude each zone’s starting creations, the Rusted Key, the season rings and every other Awakener’s Dimensional Image.')}</div>
        <div class="sourceItem"><strong>2026-12-10</strong><br>${ui('修复低配榜单两处漏队：第75期把最难的「▼」难度写成 Threat Level ▼ 未被识别，导致只在 ▼ 通关的 65 名高分玩家整期缺席（500 分段由 7 人恢复为 39 人）；另有 3 条命轮英文名与 SKeyDB 现名不一致，其 SSR 叠位未被计入。六期低配榜与玩家近期排名已全部重算。','Fixed two gaps in the low-investment board: the season 75 hardest tier was written as Threat Level ▼ and was not parsed, so the 65 high-score players who only cleared ▼ were missing (the 500-point group goes back from 7 to 39); three wheel names had drifted from the current SKeyDB names, so their SSR stacks were not counted. All six seasons and the recent-player ranking have been recalculated.')}</div>
        <div class="sourceItem"><strong>2026-12-10</strong><br>${ui('第75期融灾榜单扩到 Top 2000：12月10日 03:00 抓取的 Top 2000 快照，2,000 人全部带配队详情（9,895 行配队 / 10,656 场战斗），低配榜与玩家近期排名同步刷新。','Season 75 D-Zone leaderboard extended to the Top 2,000: the Top 2,000 snapshot captured at Dec 10, 03:00, all 2,000 players with team details (9,895 team rows / 10,656 battles); the low-investment board and the recent-player ranking are refreshed too.')}</div>
        <div class="sourceItem"><strong>2026-12-08</strong><br>${ui('第75期融灾（混沌戒指）榜单开放：12月8日 02:12 抓取的 Top 1000 快照，1000 人全部带配队详情（4,613 行配队 / 4,801 场战斗）；本版同时上线第73、74期终榜特刊（各 7 版）。','Season 75 D-Zone (Chaos Ring) leaderboard added: the Top 1,000 snapshot captured at Dec 8, 02:12, all 1,000 players with team details (4,613 team rows / 4,801 battles); the Season 73 and 74 final special issues (7 pages each) are online too.')}</div>
<div class="sourceList">
        <div class="sourceItem"><strong>2026-12-08</strong><br>${ui('第74期融灾终榜（最终结算）已更新：12月8日 01:31 的 Top 2000 结算快照，2000 人全部带配队详情（23,273 行配队 / 11,077 场战斗），低配榜单与玩家近期排名同步刷新。','Season 74 final leaderboard (settled) updated: the Top 2000 settlement snapshot of Dec 8, 01:31, all 2,000 players with team details (23,273 team rows / 11,077 battles); the low-investment board and the recent-player ranking are refreshed too.')}</div>
        <div class="sourceItem"><strong>2026-12-08</strong><br>${ui('地图怪物总览新增第75期融灾（混沌戒指，12-07 ~ 12-21）：五个禁区地图、各场战斗的怪物与初始造物，以及 36 只怪物（含 19 只新怪）的行动意图与技能数值。','Map & Monster Overview adds Season 75 D-Zone (Chaos Ring, Dec 7 to Dec 21): the five zone maps, the monsters and starting creations of every battle, and intent icons, skills and computed values for all 36 monsters (19 of them new).')}</div>
        <div class="sourceItem"><strong>2026-12-02</strong><br>${ui('「地图怪物总览 · 全部地图」更新到客户端 2.7.0：关卡 5977 → 6254、地图格位 1171 → 1177、怪物 622 → 662，补入星辰篇第七章 H7-11 ~ H7-19 等新关卡与新怪物行动意图（数值由关卡怪物模板换算）。','Map & Monster Overview · All maps updated to client 2.7.0: stages 5,977 → 6,254, map boards 1,171 → 1,177, monsters 622 → 662, adding the Chapter 7 (H7-11 to H7-19) stages and the new monsters’ action intents (values computed from the stage monster templates).')}</div>
        <div class="sourceItem"><strong>2026-11-24</strong><br>${ui('第 74 期融灾榜单上线：深海戒指，Top 2000 与全部配队','Season 74 D-Zone board is live: Aequor Ring, Top 2000 with full team details')}</div>
        <div class="sourceItem"><strong>2026-11-18</strong><br>${ui('更新第73期融灾榜单(至最新抓取),低配榜单与玩家近期排名同步更新','Updated the Season 73 leaderboard to the latest capture; the low-investment board and recent player ranking are refreshed too')}</div>
        <div class="sourceItem"><strong>2026-11-15</strong><br>${ui('修正「定制配队推荐」的算分：之前全 3 启的 BOX 也能推出 525。现在启灵每差一档按 5% 折算，启灵 +N（三启之后的 +N）、命轮叠位也计入缺口，并按「练度相近的玩家实际拿到过的分数」封顶（全员 3 启 +0 约 435 分，+12 且满配才能到 525）；等级上限也随 +N 变化（三启 +0~+7 最高 80 级，+8 起 85 级，+12 才能 90 级），示例预设已按此修正。请在「我的 BOX」里如实填写启灵 +N','Fixed the scoring of the custom team recommender: an all-E3 box could reach 525. Enlightenment gaps now cost 5% per step, the +N after E3 and wheel stacks count too, and predictions are capped by what players of similar investment actually scored (all E3 with +0 is about 435; only a fully invested +12 box reaches 525); the level cap also follows +N (E3 +0 to +7: Lv.80, +8: Lv.85, only +12 reaches Lv.90) and the demo presets were corrected. Fill in the +N in My Box')}</div>
        <div class="sourceItem"><strong>2026-11-15</strong><br>${ui('融灾榜单新增「玩家近期排名」：汇总近十期（仅统计第70期起，目前为已有的全部榜单）Top2000 玩家，显示玩家当前ID、UID、每期排名与分数、平均分数与平均排名，展开可查看每期出的队伍详情；同时修复低配榜单标签偶尔消失的问题','New leaderboard tab "Recent player ranking": the latest ten seasons counted from Season 70 on (all of them so far) with current ID, UID, rank and score per season, averages, and the lineups of every season on expand; also fixed the low-investment tab sometimes disappearing')}</div>
        <div class="sourceItem"><strong>2026-11-15</strong><br>${ui('更新第73期融灾榜单(至最新抓取),低配榜单同步更新','Updated the Season 73 leaderboard to the latest capture; the low-investment board is refreshed too')}</div>
        <div class="sourceItem"><strong>2026-11-13</strong><br>${ui('新增「定制配队推荐」标签：可以用游戏截图在本地识别自己的唤醒体等级、启灵与命轮叠位（一次最多 5 张，会自动区分角色页和命轮页，也能分开补图），也可以手动录入并在 BOX 里调整；BOX 可导出/导入分享代码，也能导出按界域分区的长图；最后按 BOX 生成融灾五个区的推荐阵容、目标分数与可参考的通关记录。','Added the Custom Lineup tab: read your own roster screenshots locally (up to 5 at a time, auto-detects roster vs. wheel pages) or enter Awakeners by hand, share the BOX as a code, export a long image grouped by realm, and get recommended teams plus target scores for all five D-Zone zones.')}</div>
        <div class="sourceItem"><strong>2026-11-12</strong><br>${ui('更新第73期融灾榜单(至最新抓取),并同步低配榜单','Updated the Season 73 leaderboard to the latest capture and re-synced the low/high-investment board')}</div>
        <div class="sourceItem"><strong>2026-11-10</strong><br>${ui('新增第73期融灾（超维戒指）榜单。','Added the Season 73 (Ultra Ring) leaderboard.')}</div>
        <div class="sourceItem"><strong>2026-11-09</strong><br>${ui('融灾地图怪物的技能与怪物描述统一使用中文（取自游戏内表），没有中文的韩文说明不再显示。','Monster skill and description texts in the zone guide now use Chinese (from the game tables); Korean-only text is no longer shown.')}</div>
        <div class="sourceItem"><strong>2026-11-09</strong><br>${ui('地图怪物总览新增第73期融灾地图（取自仓库内地图列表）与怪物行动意图。','Map & Monster Overview: added the Season 73 D-Zone maps (from the maps already stored in the repo) and monster intents.')}</div>
        <div class="sourceItem"><strong>2026-11-09</strong><br>${ui('第72期融灾终榜（最终结算）上线，并新增第72期融灾看报（6 版 + 最终战增刊）。','The Season 72 final leaderboard is settled, and the Season 72 newspaper (6 pages + a Final battle extra) is out.')}</div>
        <div class="sourceItem"><strong>2026-11-09</strong><br>${ui('第72期融灾终榜（最终结算）已更新。','Season 72 final leaderboard (settled) updated.')}</div>
        <div class="sourceItem"><strong>2026-11-02</strong><br>${ui('更新第72期融灾榜单与低配榜单数据。','Updated the Season 72 leaderboard and Low-investment data.')}</div>
        <div class="sourceItem"><strong>2026-10-31</strong><br>${ui('新增「主线困难榜单」标签：忘却篇 / 星辰篇 11 个主线困难关卡的通关回放统计，每个关卡一列，含角色、钥令、速通榜与常用配队。','Added a Hard Main-story leaderboard tab: statistics of the public clears of 11 hard main-story stages, one column per stage, with Awakeners, keeper skills, fastest clears and common teams.')}</div>
        <div class="sourceItem"><strong>2026-10-31</strong><br>${ui('更新第72期融灾榜单与低配榜单数据。','Updated the Season 72 leaderboard and Low-investment data.')}</div>
        <div class="sourceItem"><strong>2026-10-28</strong><br>${ui('更新第72期融灾榜单与低配榜单数据。','Updated the Season 72 leaderboard and Low-investment data.')}</div>
        <div class="sourceItem"><strong>2026-10-28</strong><br>${ui('新增「校猫日志」标签页：汇总制作人 Mythag Cat ～ Light 在官方 Discord 的公开发言（旧号 @game.producer.light 与现号 @lightproud 合并），共 467 帖 / 3,762 条，按校猫日志、给校猫的留言、官方问答、活动资讯与其他帖子分区；支持分类 / 年份 / 账号筛选与正文检索，每条回复都保留原贴全文与上文。','Added the “Schoolcat Notes” tab: an archive of producer Mythag Cat ～ Light’s public Discord messages (the old @game.producer.light merged with the current @lightproud), 467 threads / 3,762 messages across five sections, with category / year / account filters, full-text search, and the original post kept with every reply.')}</div>
        <div class="sourceItem"><strong>2026-10-28</strong><br>${ui('融灾榜单新增「低配榜单」：按总启灵数、技能总级别、灵塑适性、SSR命轮叠位、守密人等级给出综合评分与各项排序，表头点击可升序 / 降序，评分升序即高配（第70–72期）。','Added a Low-investment leaderboard tab: overall score and sortable columns (click a header; ascending score = high investment) by total enlightenment, skill levels, Soulforge aptitude, SSR wheel stacks and keeper level (Seasons 70-72).')}</div>
        <div class="sourceItem"><strong>2026-10-28</strong><br>${ui('更新第72期融灾榜单（10月27日 23:38 快照）。','Updated the Season 72 leaderboard (Oct 27 23:38 snapshot).')}</div>
        <div class="sourceItem"><strong>2026-10-26</strong><br>${ui('第70、71期榜单报纸新增「最终战增刊」：首领战回合数、分布与速杀队伍。','Added a Final battle extra to the Season 70 and 71 reports: boss-fight rounds, distribution and fastest teams.')}</div>
        <div class="sourceItem"><strong>2026-10-26</strong><br>${ui('第71、72期融灾地图与怪物改用 Morimens.Info.kr 数据同步（修复第70期地图被覆盖），新增地形恶沼。','Season 71 and 72 zone maps and monsters now sync from Morimens.Info.kr (fixes the Season 70 map being overwritten); added the Miasma Bog terrain.')}</div>
        <div class="sourceItem"><strong>2026-10-26</strong><br>${ui('新增第72期融灾（血肉戒指）榜单，同步地图总览与助战列表。','Added the Season 72 (Caro Ring) leaderboard; map overview and assist list synced.')}</div>
        <div class="sourceItem"><strong>2026-10-26</strong><br>${ui('第71期终榜特刊上线（6 版）：总览、各禁区配队榜、数据之最、小众数据、启灵榜，新增第6版「与第70期对比」；入口在第71期榜单下方。','Season 71 final report (6 pages) added, incl. a new page 6 comparing with Season 70; links sit below the Season 71 leaderboard.')}</div>
        <div class="sourceItem"><strong>2026-10-26</strong><br>${ui('第71期榜单更新为结算终榜（10/26 16:47，Top 2000，2000 人均有队伍详情）。','Season 71 leaderboard updated to the final settlement board (10/26 16:47, Top 2000, all 2,000 players with team details).')}</div>
        <div class="sourceItem"><strong>2026-10-25</strong><br>${ui('第71期榜单合并最新抓取（10/25 04:19，2000 人，11634 支队伍）：2000/2000 名上榜玩家均已补齐队伍详情（此前 370 人仅有排名），并补入新密契 151695「Nightborn Evil」。','Season 71 leaderboard merged with the latest capture (10/25 04:19, 2,000 players, 11,634 team rows): all 2,000 ranked players now have team details (370 of them were rank-only before); new keeper skill 151695 "Nightborn Evil" named.')}</div>
        <div class="sourceItem"><strong>2026-10-25</strong><br>${ui('修复「战斗回放复盘」无法读取近期回放：兼容游戏更新后直接返回的 LZ4 数据，同时保留旧版 compStr 格式支持；命令行回放导出工具同步修正。','Fixed Battle Replay Review for recent replays: support direct LZ4 responses introduced by the game update while retaining the older compStr format; the command-line replay exporter was updated too.')}</div>
        <div class="sourceItem"><strong>2026-10-06</strong><br>${ui('第70期更新为最新 Top 2000（10/6 17:31）；已核对玩家名无乱码，11081 支队伍的唤醒体与回放原始数据逐一比对一致。','Season 70 updated to the latest Top 2000 (Oct 6, 17:31); player names checked for garbled text and the awakeners of 11,081 teams were cross-checked against the raw data.')}</div>
        <div class="sourceItem"><strong>2026-10-21</strong><br>${ui('第71期榜单更新为最新 Top 2000 快照（10/21 14:24，2000 人，9790 支队伍）。','Season 71 leaderboard updated to the latest Top 2000 snapshot (10/21 14:24, 2,000 players, 9,790 team rows).')}</div>
        <div class="sourceItem"><strong>2026-10-19</strong><br>${ui('同步 V2.6.2.0 维护公告的官方中文名：薇薇安卡池「怠惰巫灵 / 朽烂灌溉」、命轮「先知的难题」「她和她的树洞」「伊玛戈的诊室」、玩法活动「今夜无人生还」、意识潜游「公主日记」、特别纪行「洞察心灵」、幻衣活动复刻「不发糖就捣蛋」等。','Official Chinese names from the V2.6.2.0 maintenance announcement synced (Vivian banner, wheels, events).')}</div>
        <div class="sourceItem"><strong>2026-10-19</strong><br>${ui('第71期榜单恢复为 Top 2000 快照（10/19 14:56，1998 人，9670 支队伍）。','Season 71 leaderboard is back to a Top 2000 snapshot (10/19 14:56, 1,998 players, 9,670 team rows).')}</div>
        <div class="sourceItem"><strong>2026-10-19</strong><br>${ui('第71期榜单更新为最新快照（10/19 14:10，本次抓取为 Top 1000，4940 支队伍）；唤醒体薇薇安上线，已同步 SKeyDB 资料、卡池与活动日历。','Season 71 leaderboard updated (10/19 14:10, this capture covers Top 1000, 4,940 team rows); Vivian is out - SKeyDB data, banner and event calendar synced.')}</div>
        <div class="sourceItem"><strong>2026-10-17</strong><br>${ui('第71期榜单更新为最新 Top 2000 快照（10/17 11:24，1996 人，9589 支队伍）。','Season 71 leaderboard updated to the latest Top 2000 snapshot (10/17 11:24, 1,996 players, 9,589 team rows).')}</div>
        <div class="sourceItem"><strong>2026-10-16</strong><br>${ui('第71期榜单更新为最新 Top 2000 快照（10/16 00:20，2000 人，9355 支队伍）。','Season 71 leaderboard updated to the latest Top 2000 snapshot (10/16 00:20, 2,000 players, 9,355 team rows).')}</div>
        <div class="sourceItem"><strong>2026-10-15</strong><br>${ui('第71期榜单更新为最新 Top 2000 快照（10/15 12:05，2000 人，9204 支队伍）。','Season 71 leaderboard updated to the latest Top 2000 snapshot (10/15 12:05, 2,000 players, 9,204 team rows).')}</div>
        <div class="sourceItem"><strong>2026-10-14</strong><br>${ui('第71期榜单更新为最新 Top 2000 快照（10/14 12:14，1998 人，8839 支队伍）。','Season 71 leaderboard updated to the latest Top 2000 snapshot (10/14 12:14, 1,998 players, 8,839 team rows).')}</div>
        <div class="sourceItem"><strong>2026-10-13</strong><br>${ui('· 地图怪物总览：怪物行动意图改用游戏客户端配置表，技能效果按怪物攻击 / 防御 / 生命推算出具体数值（伤害、护盾、力量等）；去掉意图处的来源与翻译说明；收录配置表中的全部怪物（622 个），依赖玩家血量 / 手牌 / 层数的技能显示为带数值的算式。','· Map & Monster Overview: monster intents now come from the game client tables, with damage / shield / strength computed from the monster ATK / DEF / HP; source and translation notes removed; all 622 monsters of the tables are covered, and skills that depend on player HP / hand / stacks show a formula with the numbers filled in.')}</div>
        <div class="sourceItem"><strong>2026-10-13</strong><br>${ui('第71期（混沌戒指）榜单上线：官方 Top 2000 实时快照（10/13 02:00），含逐场战斗数据；赛季进行中，数据随快照更新。','Season 71 (Chaos Ring) leaderboard added: live official Top 2000 snapshot (10/13 02:00) with per-battle stats; updated as new snapshots arrive.')}</div>
        <div class="sourceItem"><strong>2026-10-13</strong><br>${ui('· 「融灾怪物图鉴」更名为「地图怪物总览」；新增记忆回廊「疾驰的欢愉专列」（含V2）全部路线、随机战斗与怪物；后续融灾期数与新唤醒体内容已入库，到上线时间自动解锁。','· The D-Zone guide is now “Map & Monster Overview”; added Memory Corridor “Galloping Delight Express” (incl. V2) routes, random battles and monsters; upcoming D-Zone periods and new-awakener content are stored and unlock automatically at release time.')}</div>
        <div class="sourceItem"><strong>2026-10-13</strong><br>${ui('· 地图怪物总览新增「全部地图」视图：游戏中全部已上线的地图、战斗与怪物（主线 / 融灾 / 日常 / 活动等），默认仍是融灾当期地图；未上线内容到时间自动解锁。','· D-Zone guide: new “All maps” view with every released map, battle and monster (story / D-Zone / daily / events); the current season stays the default; unreleased content unlocks automatically on time.')}</div>
        <div class="sourceItem"><strong>2026-10-12</strong><br>${ui('第70期更新为终榜 Top 2000（10/12 14:08）；地图怪物总览新增第71期（10/12 ~ 10/26，混沌戒指）及完整地图与每场战斗的怪物（读取自游戏本地表）。','Season 70 updated to the final Top 2000 (Oct 12, 14:08); monster guide: Season 71 added (Oct 12 – 26, Chaos Ring), with the full map and the monsters of every battle (read from the game tables).')}</div>
        <div class="sourceItem"><strong>2026-10-09</strong><br>${ui('第70期更新为最新 Top 2000（10/9 08:37）。','Season 70 updated to the latest Top 2000 (Oct 9, 08:37).')}</div>
        <div class="sourceItem"><strong>2026-10-05</strong><br>${ui('新增「战斗回放复盘」：逐回合时间线（含超维回合）、伤害 / 防御 / 治疗 / 抽牌统计，命轮 / 密契 / 造物 / 灵塑触发与效果审计，开场配队与启灵、技能等级，守密人六维评分（资源、出牌、节奏、钥令、风险、协同）与雷达图，MVP 图片下载；融灾榜单更新时间改为实际数据节点。','New “Battle Replay Review”: per-round timeline (including ultra-space rounds), damage / defence / healing / draw stats, audited triggers and effects of wheels / covenants / creations / Soulforge, opening team with Enlightenment and skill levels, a six-dimension Keeper rating (resources, plays, tempo, keyflare, risk, synergy) with a radar chart, and MVP image download; the D-Zone board update time now shows the actual data time.')}</div>
        <div class="sourceItem"><strong>2026-10-05</strong><br>${ui('第70期更新为最新 Top 2000（10/5 07:04）；已核验社区上传记录（均早于官方快照，榜单采用官方数据）。','Season 70 updated to the latest Top 2000 (Oct 5, 07:04); community uploads were verified (all older than the official snapshot, so official data is used).')}</div>
        <div class="sourceItem"><strong>2026-10-04</strong><br>${ui('第70期更新为最新 Top 2000（10/4 07:40）。','Season 70 updated to the latest Top 2000 (Oct 4, 07:40).')}</div>
        <div class="sourceItem"><strong>2026-10-03</strong><br>${ui('· T表图库新增筛选：唤醒体（类型/界域）、命轮（主属性）、造物（忘却篇/星辰篇/融灾/时灵摆等）、怪物（阶级/特性）。<br>· 新增「卡池活动复刻日历」标签页：卡池 / 活动月历与全年视图（可下载图片）、未来预测、复刻空窗榜（唤醒体 / 命轮 / 首发组合 / 角色活动），数据来自灰机维基、微博、Steam 公告与 SKeyDB。<br>· 地图怪物总览：每个区域按数据生成地图并标注怪物与攻击意图循环、地块说明；名称带 @2 的怪物使用对应怪物意图。<br>· 自定义T表：悬浮显示详情、可开启标签说明，导出图片带说明；命轮 / 造物 / 钥令 / 密契补全中文效果。<br>· 新增生日日历（右上角）与爱发电按钮，视频按钮改用 B 站图标；更新日志 / 关于 / 公告改为弹窗，公告可选「下次不再提示」。<br>· 造物榜单剔除各禁区初始造物；造物 / 命轮 / 密契中文名统一使用游戏翻译；修复每日签偶发「命轮数据校验失败」（新命轮缺中文名）。','· Tier list pool filters (awakener type / realm, wheel main stat, creation source, monster rank / trait).<br>· New Banner & Rerun Calendar tab: monthly and full-year banner / event calendar (downloadable as an image), forecast and rerun gap leaderboards (Awakeners / wheels / launch pairs / character events), with data from the Huiji Wiki, Weibo, Steam announcements and SKeyDB.<br>· Map & Monster Overview: generated zone maps with monsters, intent loops and tile descriptions; monsters with @2 in their names use the matching monster’s intents.<br>· Custom Tier List: hover details, optional tag explanations, exported images include them; Chinese effect text for wheels / creations / key tokens / covenants.<br>· Birthday calendar and 爱发电 button (top right), Bilibili icon on the video button; changelog / about / notice are dialogs and the notice has a “don’t show again” option.<br>· The creation ranking removes each zone’s starting creations; creation / wheel / covenant Chinese names follow the game localization; fixed the occasional “wheel data validation failed” in Daily Fortune (new wheels lacked Chinese names).')}</div>
        <div class="sourceItem"><strong>2026-10-02</strong><br>${ui('第70期更新为最新 Top 2000（10/2 23:53）；第69期 Bug后改为终榜 Top 2000；互助助战列表加入第70期并补全密契词条；榜单左侧排名 / 角色列横向拖动时固定；战斗数据榜新增队伍算力消耗与最高力量 / 中毒 / 反击 / 触腕伤害 Top 5 配队；主界面新增友情链接；新增「地图怪物总览」与「自定义T表」标签页（T表可拖放唤醒体 / 命轮 / 造物 / 钥令 / 密契 / 头像 / 怪物图标，鼠标悬浮显示名称与详细属性，可开启「标签说明」在行下方展开详情并随分享图片导出，支持导入导出与分享图片）；地图怪物总览（与融灾榜单并列，原地图 / 总览链接移入其中），按期次 / 区域 / 威胁等级展开怪物与初始造物，点击怪物可看行动意图图标、中英文技能与特性（第 67 期起；数据来自 SKeyDB / Morimens.Info.kr / 游戏翻译表），并显示各威胁等级的融灾计分。','Season 70 updated to the latest Top 2,000 (Oct 2, 23:53); Season 69 post-bug now uses the final Top 2,000; the Assist List adds Season 70 with full Covenant affixes; rank and awakener columns stay pinned when scrolling sideways; Battle Stats gain team compute cost and Top 5 builds for highest Strength / Poison / Counter / Tentacle damage; a friend link was added to the main page; a new Map & Monster Overview tab and a Custom Tier List tab (drag awakener / wheel / creation / key token / covenant / avatar / monster icons, with data import / export and a shareable image; hover an icon for its name and details, and turn on tag details to expand them under each row and in the shared image); the codex (next to the leaderboard; the old map / overview links moved into it) lists zones, threat levels, monsters and starting creations - click a monster for intent icons, zh/en skills and traits (Season 67+; data from SKeyDB / Morimens.Info.kr / the game localization table) and the D-Zone score of each threat level.')}</div>
        <div class="sourceItem"><strong>2026-10-01</strong><br>${ui('新增“战斗数据榜”：角色战斗数据、玩家战斗榜、热力图与筛选，可展开最佳队伍、复制回放、下载图片；第70期改用官方 Top 2000；大幅优化加载速度（WebP 图片、精简统计文件、缓存）；补全中英文适配。','New “Battle Stats” tab: per-awakener and per-player stats, heatmaps and filters, expandable best teams, replay copy and image download; Season 70 now uses the official Top 2,000; much faster loading (WebP images, slimmer stats files, caching); English localisation completed.')}</div>
        <div class="sourceItem"><strong>2026-09-29</strong><br>${ui('融灾榜单开放社区自行导入，第69期拆分 Bug前 / Bug后；新增互助助战列表（Showcase 导入、密契词条校准）；第70期数据修复与额外队伍解析；社区记录读取、提交稳定性修复，社区数据定期归档到 GitHub。','Community self-import for the D-Zone board, with Season 69 split into pre-bug / post-bug; new Mutual Assist List (Showcase import, Covenant affix calibration); Season 70 data and extra-team parsing fixed; community record reading / submission made more reliable and archived to GitHub periodically.')}</div>
        <div class="sourceItem"><strong>2026-09-24</strong><br>${ui('英文适配系统性补全（计算器、榜单、留言板、更新日志等）。','English localisation completed across the calculator, leaderboards, guestbook, changelog and more.')}</div>
        <div class="sourceItem"><strong>2026-09-21</strong><br>${ui('伤害计算器审查与精简（同步 SKeyDB 数据与公式）；融灾榜单数据与筛选修复（统一角色身份、队伍去重）；新增爱的节奏榜。','Damage calculator reviewed and trimmed (SKeyDB data and formulas synced); D-Zone data and filter fixes (unified awakener identity, team de-duplication); Love Rhythm Ranking added.')}</div>
        <div class="sourceItem"><strong>2026-09-20</strong><br>${ui('新增留言板、匿名头像与《忘却前夜》表情；爱的节奏榜按净分排序并带热力图；旧版榜单更名为“旧版融灾425出场率”。','Guestbook added, with anonymous avatars and Morimens emoji; Love Rhythm Ranking sorted by net score with a heatmap; the legacy board renamed “Legacy D-Zone 425 Usage Rate”.')}</div>
        <div class="sourceItem"><strong>2026-09-19</strong><br>${ui('角色、命轮、造物及旧版榜单新增“下载图片”。','Image download added for the awakener, wheel, creation and legacy leaderboards.')}</div>
        <div class="sourceItem"><strong>2026-09-18</strong><br>${ui('搜索配队改为头像多选并新增波次筛选；整页中英文切换；新增更新日志；榜单增加界域 / 类型筛选、命轮叠位比例条、启灵颜色与助战率热力图。','Team search uses avatar multi-select with a wave filter; full-page Chinese / English switching and the Changelog tab; leaderboards gain realm / type filters, wheel stack bars, enlightenment colours and an assist-rate heatmap.')}</div>
        <div class="sourceItem"><strong>2026-09-17</strong><br>${ui('接入多期融灾数据：角色、命轮、造物逐波出场率；角色可展开查看启灵、常用队伍、命轮与密契，并跳转中文维基。','Multi-season D-Zone data: per-wave usage for awakeners, wheels and creations; awakeners expand to enlightenment, common teams, wheels and covenants, with Chinese wiki links.')}</div>
      </div>
    </section>
  `}

  let aboutSubmissionsLoading=false;
  async function loadAboutSubmissionRecords(){
    const host=$('morimensSubmissionRecords');if(!host||aboutSubmissionsLoading)return;
    aboutSubmissionsLoading=true;host.textContent=ui('正在载入自行提交记录……','Loading community submission records…');
    try{
      const marker='MORIMENS_ASSIST_V1:',rows=[];let page=1;
      while(page<=5){
        const response=await fetch('https://morimens.qingdengbuyi.top/api/waline/api/comment?path='+encodeURIComponent('/__morimens_assist_submissions__/')+'&page='+page+'&pageSize=100&sortBy=insertedAt_desc&lang=zh-CN',{cache:'no-store'});
        if(!response.ok)throw new Error('Waline HTTP '+response.status);
        const payload=await response.json();if(payload?.errno)throw new Error(payload.errmsg||('Waline errno '+payload.errno));
        const items=Array.isArray(payload?.data)?payload.data:Array.isArray(payload?.data?.data)?payload.data.data:[];
        for(const item of items){
          try{
            const comment=String(item?.comment||''),idx=comment.indexOf(marker);if(idx<0)continue;
            const encoded=comment.slice(idx+marker.length).trim().split(/\\s/)[0];
            const bin=atob(encoded),bytes=Uint8Array.from(bin,ch=>ch.charCodeAt(0)),data=JSON.parse(new TextDecoder().decode(bytes));
            const uid=String(data?.uid||'').trim(),awaker=String(data?.awaker?.name||data?.characterName||data?.characterId||'').trim();
            if(!uid)continue;
            rows.push({uid,awaker,insertedAt:item?.insertedAt||data?.fetchedAt||'',source:String(data?.source||'eremora-showcase')});
          }catch(_){}
        }
        const total=Number(payload?.data?.count??payload?.data?.total??payload?.count??payload?.total);
        if(items.length<100||(Number.isFinite(total)&&page*100>=total))break;
        page++;
      }
      try{
        const dzoneRows=await window.MorimensDzoneImport?.listSubmissionRecords?.({refresh:true})||[];
        for(const row of dzoneRows){
          const phase=Number(row.seasonId)===69?(String(row.communityVariant||'prebug')==='postbug'?ui('Bug后','Post-bug'):ui('Bug前','Pre-bug')):'';
          rows.push({uid:String(row.uid||''),awaker:ui('第 '+row.seasonId+' 期融灾','Season '+row.seasonId+' D-Zone')+(phase?' · '+phase:''),insertedAt:row.submittedAt||'',source:'eremora-dzone',submittedBy:String(row.submittedBy||ui('匿名','Anonymous'))});
        }
      }catch(error){console.warn('D-Zone community submission records unavailable in About',error)}
      rows.sort((a,b)=>String(b.insertedAt).localeCompare(String(a.insertedAt)));
      const shown=rows.slice(0,50);
      host.innerHTML=shown.length?shown.map(row=>{
        const d=row.insertedAt?new Date(row.insertedAt):null,date=d&&!Number.isNaN(d.getTime())?d.toLocaleString(zh()?'zh-CN':'en-US'):'—';
        return '<div style="padding:7px 0;border-bottom:1px solid rgba(148,163,184,.12)"><b>UID '+esc(row.uid)+'</b> · '+esc(row.awaker||ui('未知角色','Unknown Awakener'))+'<br><small>'+esc(date)+' · '+(row.source==='eremora-dzone'?(ui('融灾数据自行提交','D-Zone community submission')+(row.submittedBy?(' · '+ui('更新人：','By: ')+esc(row.submittedBy)):'')):ui('Eremora Showcase 自行提交','Eremora Showcase submission'))+'</small></div>';
      }).join(''):(zh()?'暂无自行提交记录。':'No community submissions yet.');
    }catch(error){
      console.warn('About submission records unavailable',error);
      host.textContent=ui('自行提交记录暂时载入失败。','Community submission records are temporarily unavailable.');
    }finally{aboutSubmissionsLoading=false}
  }

  function aboutHtml(){return `
    <section class="panel" aria-labelledby="morimensAboutTitle">
      <div class="panelHead"><div><p class="eyebrow">ABOUT · CREDITS</p><h2 id="morimensAboutTitle">${ui('关于忘忘看报','About Morimens Weekly')}</h2><p class="panelLead">${ui('本工具箱为《忘却前夜》玩家制作的粉丝向项目，免费使用，不进行任何商业化运营。','This is a free, non-commercial fan project made by Morimens players.')}</p></div><span class="statusPill">${ui('非官方 · 非商业','Unofficial · Non-commercial')}</span></div>
      <div class="sourceList">
        <div class="sourceItem"><strong>${ui('数据与资料来源','Data & References')}</strong><br>${ui('感谢','Thanks to')} <a href="https://eremora.com/leaderboard/abyss" target="_blank" rel="noopener noreferrer">Eremora</a> ${ui('提供融灾榜单与挑战记录；感谢','for D-Zone leaderboards and challenge records;')} <a href="https://github.com/dansa/SKeyDB" target="_blank" rel="noopener noreferrer">dansa/SKeyDB</a> ${ui('提供角色、技能、命轮及密契等结构化数据；感谢','for structured Awakener, skill, Wheel and Covenant data; and')} <a href="https://morimens.huijiwiki.com/" target="_blank" rel="noopener noreferrer">${ui('忘却前夜中文维基','Morimens Chinese Wiki')}</a> ${ui('提供中文名称、资料与文本参考。','for Chinese names and reference material.')}</div>
        <div class="sourceItem"><strong>${ui('特别说明','Notice')}</strong><br>${ui('本页面不是官方产品，与游戏官方及上述数据网站不存在隶属或商业合作关系。《忘却前夜》相关角色、图片、文本及其他素材版权归各自权利方所有；本站仅用于玩家交流与资料查询。','This is not an official product and has no affiliation or commercial partnership with the game publisher or the data sites above. Morimens characters, images, text, and other assets belong to their respective rights holders; this site is only for player communication and reference.')}</div>
        <div class="sourceItem"><strong>${ui('社区 / 自行提交记录','Community / Self-submission Records')}</strong><br><span>${ui('社区维护记录汇总提交人昵称、UID、提交内容与提交时间；第69期融灾记录会区分 Bug前 / Bug后。融灾数据可自行上传，不必等待本人手动更新。','The community maintenance log lists contributor name, UID, submitted content, and time. Season 69 D-Zone entries distinguish pre-bug and post-bug data. D-Zone data can be uploaded directly without waiting for my manual update.')}</span><br><a href="morimens-community-records.html" target="_blank" rel="noopener noreferrer" style="display:inline-flex;margin:10px 8px 6px 0;padding:7px 11px;border:1px solid rgba(88,220,246,.28);border-radius:8px;color:#bceffa;text-decoration:none">${ui('查看社区维护记录','View Community Maintenance Log')}</a><a href="morimens-dzone-submit.html" target="_blank" rel="noopener noreferrer" style="display:inline-flex;margin:10px 0 6px;padding:7px 11px;border:1px solid rgba(148,163,184,.22);border-radius:8px;color:#aebdca;text-decoration:none">${ui('融灾数据自行提交','Submit D-Zone Data')}</a><div id="morimensSubmissionRecords">${ui('正在载入近期提交记录……','Loading recent submissions…')}</div></div>
        <div class="sourceItem"><strong>GitHub · ${ui('半成品 MMA 工具','unfinished MMA tool')}</strong><br>${ui('如果有大佬愿意继续做，可以提供一点微不足道的帮助：','If anyone wants to continue the project, I can offer a little help:')} <a href="https://github.com/Z769018860/MMA-5771" target="_blank" rel="noopener noreferrer">MMA-5771</a></div><div class="sourceItem"><strong>${ui('制作者','Creator')}</strong><br>Bilibili: <a href="https://space.bilibili.com/95687310?spm_id_from=333.1007.0.0" target="_blank" rel="noopener noreferrer">@青灯不弈</a></div>
      </div>
    </section>
  `}


  function assistListHtml(){return `
    <section class="panel" aria-labelledby="morimensAssistTitle">
      <div class="panelHead">
        <div>
          <p class="eyebrow">D-ZONE · SUPPORT ASSIST</p>
          <h2 id="morimensAssistTitle">互助助战列表</h2>
          <p class="panelLead" id="morimensAssistLead">整理第68、69期融灾记录中实际被借用的助战配置。按助战提供者 UID 与角色配装聚合，统计被使用次数。</p>
        </div>
        <span class="statusPill" id="morimensAssistStatus">等待载入</span>
      </div>
      <div class="dtideNotice assistNotice assistImportScopeNotice"><strong>导入说明：</strong>当前助战导入仅使用 <b>Eremora Showcase</b>，包含等级、启灵、命轮、密契与密契词条；<b>不包含技能、灵塑</b>。如需查看完整养成详情，可直接点击列表中的 <b>UID</b> 跳转 Eremora 玩家详情页。</div>
      <a class="assistGuideBanner" href="morimens-assist-guide.html">
        <strong>如何在对方没关注自己的情况下使用助战</strong>
        <span>查看图文 / 视频教程 →</span>
      </a>
      <details class="assistSubmitBox" id="assistSubmitBox">
        <summary><strong>＋ 导入助战信息</strong><span>先尝试自动导入；失败后使用 Eremora 数据页 + 剪贴板导入</span></summary>
        <form id="assistSubmitForm" class="assistSubmitForm" onsubmit="return false">
          <div class="assistSubmitGrid assistSubmitGridCompact">
            <label><span>玩家 UID <b>*</b></span><input id="assistSubmitUid" name="uid" inputmode="numeric" autocomplete="off" pattern="[0-9]{5,20}" maxlength="20" required placeholder="例如 100759759"></label>
            <label><span>助战角色 <b>*</b></span><select id="assistSubmitCharacter" name="character" required><option value="">正在读取角色…</option></select></label>
          </div>
          <div class="assistAutoAttempt">
            <div><strong>优先尝试：自动导入</strong><span>会直接读取 Eremora Showcase。由于 Eremora 的 CORS / Cloudflare 限制，这个方法大概率失败；失败后请使用下面的剪贴板导入。</span></div>
            <button class="primaryBtn" id="assistAutoImportAttempt" type="button">尝试自动导入（可能失败）</button>
          </div>
          <div class="assistClipboardSteps">
            <div class="assistClipboardStep"><b>1</b><div><strong>自动导入失败时：打开 Eremora Showcase 数据页</strong><span>会根据上面的 UID 和助战角色自动生成正确的 <code>uid + tid</code> 地址。</span></div></div>
            <div class="assistSubmitActions">
              <a class="primaryBtn" id="assistOpenShowcase" href="#" target="_blank" rel="noopener noreferrer">① 打开 Showcase 配置页</a>
              <button class="ghostBtn" id="assistCopyShowcaseUrl" type="button">复制 Showcase 地址</button>
            </div>
            <div class="assistShowcaseUrl" id="assistShowcaseUrlPreview">请先填写 UID 并选择助战角色。</div>
            <div class="assistClipboardStep"><b>2</b><div><strong>复制 Showcase JSON</strong><span>电脑：<code>Ctrl+A → Ctrl+C</code>；手机：长按页面内容 → 全选 → 复制。</span></div></div>
            <div class="assistClipboardStep"><b>3</b><div><strong>返回本页并导入</strong><span>优先点击“从剪贴板读取并导入”。若手机浏览器不允许网页读取剪贴板，可在下方输入框长按“粘贴”，粘贴完成后会自动导入。</span></div></div>
            <div class="assistSubmitActions">
              <button class="primaryBtn" id="assistClipboardImport" type="button">③ 从剪贴板读取并导入</button>
              <span id="assistSubmitStatus" aria-live="polite"></span>
            </div>
            <label class="assistPasteLabel" for="assistPasteShowcase"><span>手机 / Safari 兜底：长按下方区域并粘贴 JSON</span>
              <textarea id="assistPasteShowcase" rows="6" spellcheck="false" placeholder="在这里粘贴 Eremora Showcase 返回的完整 JSON。"></textarea>
            </label>
            <div class="assistSubmitActions assistPasteActions">
              <button class="primaryBtn" id="assistImportPastedJson" type="button">导入已粘贴 Showcase JSON</button>
              <button class="ghostBtn" id="assistClearPastedJson" type="button">清空粘贴内容</button>
            </div>
          </div>
          <div class="assistAutoImportInfo">
            <strong>导入内容</strong>
            <span>Showcase 导入：角色等级、启灵、命轮及叠位、密契套装、六件密契最终汇总词条。</span>
            <small>技能、灵塑不包含在导入范围内；如需查看完整详情，请点击列表中的 UID 跳转 Eremora 玩家页。重新导入同一 UID + 角色只会更新当前 Showcase 配置，不会清空历史使用次数。</small>
          </div>
          <p class="assistSubmitPrivacy">请只导入本人或已公开的助战信息。若同一 UID + 角色已有导入记录，将以最新一次导入配置为准，历史融灾使用次数不会被清零。</p>
        </form>
      </details>
            <div class="assistFilters">
        <div class="dtideField"><label for="assistSeason">期次</label><select id="assistSeason"><option value="all" selected>全部期次（68 + 69 + 70）</option><option value="70">第 70 期</option><option value="69">第 69 期</option><option value="68">第 68 期</option></select></div>
        <div class="dtideField"><label for="assistUidFilter">玩家 UID</label><input id="assistUidFilter" type="search" inputmode="numeric" placeholder="输入 UID / 玩家名搜索"></div>
        <div class="dtideField"><label for="assistCharacterFilter">挂的助战角色</label><select id="assistCharacterFilter"><option value="">全部角色</option></select></div>
        <div class="dtideField"><label for="assistLevelFilter">角色等级</label><select id="assistLevelFilter"><option value="">全部等级</option></select></div>
        <div class="dtideField"><label for="assistEnlightFilter">启灵</label><select id="assistEnlightFilter"><option value="">全部启灵</option></select></div>
        <div class="dtideField"><label for="assistWheelFilter">命轮</label><select id="assistWheelFilter"><option value="">全部命轮</option></select></div>
        <div class="dtideField"><label for="assistCovenantFilter">密契</label><select id="assistCovenantFilter"><option value="">全部密契</option></select></div>
        <div class="dtideField"><label for="assistSourceFilter">来源</label><select id="assistSourceFilter"><option value="">全部来源</option><option value="historical">历史融灾记录</option><option value="showcase">Eremora Showcase 导入</option><option value="legacy">旧版在线补充</option></select></div>
        <div class="dtideField assistFilterAction"><label>&nbsp;</label><button type="button" class="ghostBtn" id="assistReset">清空筛选</button></div>
      </div>
      <div class="dtideStatGrid" id="assistSummary"></div>
      <div class="dtideNotice assistNotice" id="assistCoverageNote">数据只统计仓库现有第68、69期记录中明确标记为 borrowed 且带 assistUid 的助战角色。当前手动/自动导入仅使用 Eremora Showcase，不包含技能、灵塑；需要完整养成信息请点击 UID 查看 Eremora 玩家详情。密契“最终词条”只汇总带 rollQuality 的洗练词条。</div>
      <div class="dtideSection">
        <div class="dtideScroll" id="assistTable"><div class="dtideEmpty">点击“互助助战列表”后载入数据。</div></div>
        <div class="dtidePager" id="assistPager"></div>
      </div>
    </section>
  `}

  function panelHtml(){return `
    <section class="panel" aria-labelledby="dtideTitle">
      <div class="dtideHero"><div><p class="eyebrow">EREMORA · D-ZONE ANALYTICS</p><h2 id="dtideTitle">融灾榜单</h2><p class="panelLead" id="dtideUpdatedAt">更新时间节点：10月1日 05:00</p></div><span class="statusPill" id="dtideStatus">等待数据</span></div>
      <div class="dtideControls">
        <div class="dtideField"><label>期次</label><select id="dtideSeason"></select></div>
        <div class="dtideField"><label>榜单范围</label><select id="dtideRankScope"><option value="all" selected>全部范围（含未知排名）</option>${rankCaps.map(x=>`<option value="${x}">Top ${x}</option>`).join('')}</select></div>
        <div class="dtideField"><label>难度</label><select id="dtideDifficulty"><option value="all">全部难度</option>${difficultyOrder.map(x=>`<option value="${x}">${difficultyZh[x]}</option>`).join('')}</select></div>
        <div class="dtideField"><label>融灾总得分</label><select id="dtideTotalScore"><option value="all">全部分数</option><option value="520:525">520–525 分</option><option value="510:519">510–519 分</option><option value="500:509">500–509 分</option><option value="490:499">490–499 分</option><option value="480:489">480–489 分</option><option value="470:479">470–479 分</option><option value="460:469">460–469 分</option><option value="450:459">450–459 分</option><option value="440:449">440–449 分</option><option value="430:439">430–439 分</option><option value="420:429">420–429 分</option><option value="410:419">410–419 分</option><option value="400:409">400–409 分</option><option value="390:399">390–399 分</option><option value="380:389">380–389 分</option><option value="370:379">370–379 分</option><option value="360:369">360–369 分</option><option value="350:359">350–359 分</option><option value="340:349">340–349 分</option><option value="330:339">330–339 分</option></select></div><input id="dtideWave" type="hidden" value="all"><input id="dtideEntityType" type="hidden" value="character">
        <div class="dtideField span2"><label>界域</label><div class="dtideFilterPreset" id="dtideRealmFilters">${realmOrder.map(x=>`<button type="button" class="dtideFilterChip" data-realm="${x}"><img src="${realmIconSrc(x)}" alt="">${realmZh[x]}</button>`).join('')}</div></div>
        <div class="dtideField span2"><label>唤醒体类型</label><div class="dtideFilterPreset" id="dtideRoleFilters">${roleOrder.map(x=>`<button type="button" class="dtideFilterChip" data-role="${x}">${roleZh[x]}</button>`).join('')}</div></div>
        <input id="dtideClearType" type="hidden" value="all">
        <input id="dtideRateMode" type="hidden" value="team">
      </div>
      <div class="dtideStatGrid" id="dtideSummary"></div>
      <div id="dtideCoverageWarn" class="dtideCoverageWarn"></div>
      <div class="dtideSection"><div class="dtideSeasonDate" id="dtideSeasonDate" hidden></div><div class="dtideSeasonResources" id="dtideSeasonResources" hidden></div><div class="dtideEntityHead"><h3 id="dtideMatrixTitle">角色逐波出场率</h3><div class="dtideEnlightLegend" id="dtideRatioLegend" aria-label="启灵颜色图例">${enlightOrder.map(key=>`<span><i style="background:${enlightColors[key]}"></i>${enlightZh[key]}</span>`).join('')}</div></div><div class="dtideLeaderboardTabs" role="tablist" aria-label="出场率榜单类型"><button type="button" class="dtideLeaderboardTab" data-dtide-entity="character" role="tab" aria-selected="true">角色榜单</button><button type="button" class="dtideLeaderboardTab" data-dtide-entity="wheel" role="tab" aria-selected="false">命轮榜单</button><button type="button" class="dtideLeaderboardTab" data-dtide-entity="creation" role="tab" aria-selected="false">造物榜单</button><button type="button" class="dtideLeaderboardTab" data-dtide-battle-tab role="tab" aria-selected="false" hidden>战斗数据榜</button><label class="dtideCreationFilter"><input type="checkbox" id="dtideCreationFilter"> 筛选造物</label></div><button type="button" class="dtideTableDownload" id="dtideTableDownload">下载图片</button><div class="dtideScroll" id="dtideMatrix"></div><div class="dtideBattle" id="dtideBattle" hidden></div></div>
    </section>
    <section class="panel">
      <div class="panelHead"><div><h2>搜索配队</h2><p class="panelLead">筛选条件作用于公开的融灾队伍记录；选择角色后可进一步查看其常用队友、命轮与密契。</p></div><span class="statusPill" id="dtideFilterCoverage">字段覆盖检查中</span></div>
      <div class="dtideFilters" style="margin-top:15px">
        <div class="dtideField span2"><label>包含角色（可多选）</label><div class="dtideCharacterPicker" id="dtideCharacters" role="group" aria-label="包含角色"></div><small>直接点击头像即可勾选多个角色；再次点击可取消。</small></div>
        <div class="dtideField"><label>角色匹配方式</label><select id="dtideCharacterMode"><option value="all">包含全部所选角色</option><option value="any">包含任一所选角色</option></select></div>
        <div class="dtideField"><label>排除角色（可多选）</label><div class="dtideCharacterPicker" id="dtideExcludeCharacters" role="group" aria-label="排除角色"></div></div>
        <div class="dtideField"><label>波次</label><select id="dtideSearchWave"><option value="all">全部波次</option></select></div>
        <div class="dtideField"><label>最低角色等级</label><input id="dtideLevelMin" type="number" min="1" placeholder="不限"></div>
        <div class="dtideField"><label>最高角色等级</label><input id="dtideLevelMax" type="number" min="1" placeholder="不限"></div>
        <div class="dtideField"><label>启灵分组</label><select id="dtideProgression"><option value="">不限</option>${enlightOrder.map(x=>`<option value="${x}">${enlightZh[x]}</option>`).join('')}</select></div>
        <div class="dtideField"><label>借用助战</label><select id="dtideBorrowed"><option value="">不限</option><option value="yes">队伍包含助战</option><option value="no">队伍不含助战</option></select></div>
        <div class="dtideField"><label>命轮</label><select id="dtideWheel"><option value="">不限</option></select></div>
        <div class="dtideField"><label>密契套装</label><select id="dtideCovenant"><option value="">不限</option></select></div>
        <div class="dtideField"><label>最低密契评分</label><input id="dtideCovenantScoreMin" type="number" min="0" placeholder="不限"></div>
        <div class="dtideField"><label>最高密契评分</label><input id="dtideCovenantScoreMax" type="number" min="0" placeholder="不限"></div>
        <div class="dtideField"><label>最低榜单分</label><input id="dtideScoreMin" type="number" min="0" placeholder="不限"></div>
        <div class="dtideField"><label>最高榜单排名</label><input id="dtideRankMax" type="number" min="1" max="2000" placeholder="例如 200"></div>
      </div>
      <div class="dtideActions"><button class="primaryBtn" id="dtideSearch" type="button">搜索配队</button><button class="ghostBtn" id="dtideReset" type="button">清空筛选</button></div>
      <div class="dtideSection"><div class="dtideResults" id="dtideResults"></div><div class="dtidePager" id="dtidePager"></div></div>
      <div class="dtideReports" id="dtideReports" hidden></div>
    </section>
  `}

  async function waitMorimensData(){if(window.MorimensData?.db?.records&&window.MorimensData?.identityDb?.bySkeydbId)return;await new Promise(resolve=>{const t=setTimeout(resolve,5000);window.addEventListener('morimens-data-ready',()=>{clearTimeout(t);resolve()},{once:true})})}
  function displayCharacterName(...values){return values.find(value=>{const name=String(value||'').trim();return name&&!/^(awakener(?:-\d+)?|unknown|角色|唤醒体)$/i.test(name)})||(zh()?'未知':'Unknown')}
  function characterInfo(key,fallback={}){
    const data=window.MorimensData,liveRecords=data?.db?.records||[];
    const rec=liveRecords.find(x=>x.id===key||x.ingameId===key||x.id===fallback.skeydbId||x.ingameId===fallback.ingameId)||awakenerMap.get(key)||awakenerMap.get(fallback.skeydbId)||Array.from(awakenerMap.values()).find(x=>x.ingameId===key||x.id===fallback.skeydbId)||null;
    const id=rec?.id||fallback.skeydbId||(/^awakener-\d+$/i.test(String(key||''))?key:null),identity=data?.identityDb?.bySkeydbId?.[id]||data?.zhDb?.bySkeydbId?.[id],loc=rec&&data?.localizedProfile?.(rec);
    const portrait=rec&&data?.assetFor?.(rec,'portrait'),card=rec&&data?.assetFor?.(rec,'card');
    const displayName=zh()
      ?displayCharacterName(identity?.name,loc?.name,fallback.canonicalName,fallback.name,rec?.name)
      :displayCharacterName(rec?.name,loc?.name,fallback.canonicalName,fallback.name,identity?.englishName);
    return {name:displayName,image:portrait||localAsset(rec?.assets?.portrait||fallback.image||'','portrait'),art:card||portrait||localAsset(rec?.assets?.card||rec?.assets?.portrait||fallback.image||'','portrait'),id:id||key,ingameId:rec?.ingameId||fallback.ingameId};
  }
  function wheelName(item){return window.MorimensData?.localizedEntity?.('wheel',item)?.name||item?.name||item?.id||(zh()?'未知命轮':'Unknown Wheel')}
  const covenantZh={'Deus Ex Machina':'机械降神','Re-evolution':'再衍化','Scarlet Embrace':'猩红之拥','Crimson Pulse':'猩红之悸','Twisted Twins: Black':'扭曲双子·黑','Burial Ground\'s Sighs':'埋骨地絮语','Cursed Rabbit':'诅咒兔','Organic Form':'有机形态','Photosynthesis Ritual':'光合祭礼','Paradox':'二律背反','Returnal Line':'海归线','April Tribute':'四月礼赞','Life Drain':'生机榨取','Dream of Medicine':'入药之梦','Sweet Slug':'甜蜜蛞蝓','Ring of Chamber 36':'36室之环','Twisted Twins: White':'扭曲双子·白','Feast from Afar':'远方的欢宴','Steppenwolf':'荒原狼','Unstained Chronicle':'无垢启示录','Cocoon of the Maiden':'少女之蛹'};
  function covenantEnglishName(item){return String(item?.name||item?.canonicalName||item?.label||item?.id||item||'未识别').replace(/^"|"$/g,'').trim()}
  function covenantName(item){const en=covenantEnglishName(item);if(!zh())return en;return covenantZh[en]||window.MorimensData?.localizedEntity?.('covenant',item)?.name||en}
  const memberKey=m=>m.skeydbId||m.ingameId||m.id||m.name;
  function filterMemberKey(m){
    const raw=String(m?.skeydbId||m?.ingameId||m?.id||m?.canonicalName||m?.name||'').trim();
    const records=window.MorimensData?.db?.records||[];
    const normalizeName=value=>String(value||'').normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
    let rec=records.find(x=>
      (m?.skeydbId&&(x.id===m.skeydbId||x.ingameId===m.skeydbId))||
      (m?.ingameId&&(x.ingameId===m.ingameId||x.id===m.ingameId))||
      (m?.id&&(x.id===m.id||x.ingameId===m.id))
    );
    const canonical=normalizeName(m?.canonicalName||m?.name);
    if(!rec&&canonical&&!/^(awakener(?:-\d+)?|unknown|角色|唤醒体)$/i.test(canonical)){
      rec=records.find(x=>{
        const identity=window.MorimensData?.identityDb?.bySkeydbId?.[x.id];
        const localized=window.MorimensData?.localizedProfile?.(x);
        return [x.name,identity?.name,localized?.name].some(name=>normalizeName(name)===canonical);
      });
    }
    if(rec?.id)return String(rec.id);
    if(canonical&&!/^(awakener(?:-\d+)?|unknown|角色|唤醒体)$/i.test(canonical))return `name:${canonical}`;
    return raw?`raw:${raw.toLowerCase()}`:'';
  }
  function teamReplaySignature(wave,team){
    const members=(team?.members||[]).map(filterMemberKey).filter(Boolean).sort().join(',');
    return [String(wave?.wave??''),String(team?.stageName||''),String(team?.clearType||''),members].join('|');
  }
  function inheritReplayMetadata(baseRecord,nextRecord){
    if(!baseRecord||!nextRecord)return nextRecord;
    const replayBySignature=new Map();
    for(const wave of baseRecord.waves||[])for(const team of wave.teams||[]){
      const replay=String(team?.battleUuid||team?.battle_uuid||'').trim();
      if(replay)replayBySignature.set(teamReplaySignature(wave,team),team);
    }
    if(!replayBySignature.size)return nextRecord;
    let changed=false;
    const waves=(nextRecord.waves||[]).map(wave=>({...wave,teams:(wave.teams||[]).map(team=>{
      if(team?.battleUuid||team?.battle_uuid)return team;
      const previous=replayBySignature.get(teamReplaySignature(wave,team));
      const replay=String(previous?.battleUuid||previous?.battle_uuid||'').trim();
      if(!replay)return team;
      changed=true;
      return {...team,battleUuid:replay,wid:team.wid||previous?.wid||null};
    })}));
    return changed?{...nextRecord,waves}:nextRecord;
  }
  function difficultyOf(team,wave){const raw=String(team?.stageName||wave?.stageName||team?.difficulty||wave?.difficulty||'').trim();if(/(?:threat level\s*)?▼\s*$/i.test(raw))return 'threatDown';const match=raw.match(/threat level\s*(sss|ss|s|a|b|c)(?:$|[^a-z])/i);return match?`threat${match[1].toUpperCase()}`:'unknown'}
  function enlightClass(m){const pl=Number(m?.potencyLevel);if(m?.potencyLevel!=null&&Number.isFinite(pl))return pl<=2?'e0_2':pl<=6?'e3_plus3':pl<=14?'plus4_11':'plus12';const ms=String(m?.enlightenMilestone||m?.enlightTier||m?.progression||'').toUpperCase();if(['E0','E1','E2'].includes(ms))return 'e0_2';if(ms==='E3')return 'e3_plus3';if(ms==='OE'||ms==='OVERLIMIT')return 'plus4_11';if(ms==='AA'||ms==='LAW12')return 'plus12';return 'unknown'}
  function wheelStackClass(w){const level=Number(w?.level);if(!Number.isFinite(level)||level<=2)return 'stack0_2';if(level>=15)return 'stack12';return 'stack3_11'}
  function maxRankAvailable(){const rs=rankByUid.size?[...rankByUid.values()]:(season?.records||[]).map(rankOf).filter(Number.isFinite);return rs.length?Math.max(...rs):(season?.recordCount||season?.records?.length||0)}
  function aggregateActive(){return Boolean(activeSeasonEntry?.aggregatePath&&aggregateMeta?.characters?.length)}
  function aggregateRateValue(value){const text=String(value??'').trim();if(!text||text==='–'||text==='—')return 0;if(/^<\s*1%?$/.test(text))return .5;const n=Number(text.replace('%',''));return Number.isFinite(n)?n:0}
  function setAggregateControls(active){
    const rank=$('dtideRankScope');
    if(rank){for(const option of rank.options)option.disabled=active&&String(option.value)!=='2000';if(active&&[...rank.options].some(x=>x.value==='2000'))rank.value='2000'}
    for(const id of ['dtideDifficulty','dtideTotalScore','dtideClearType','dtideRateMode']){const el=$(id);if(!el)continue;el.disabled=active;if(active){const preferred=id==='dtideRateMode'?'team':'all';if([...el.options||[]].some(x=>x.value===preferred))el.value=preferred}}
    for(const id of ['dtideSearch','dtideReset']){const el=$(id);if(el)el.disabled=active}
  }
  function renderAggregateMatrix(){
    const host=$('dtideMatrix');if(!host||!aggregateActive())return false;
    const entity=$('dtideEntityType')?.value||'character';
    if(entity!=='character'){
      host.innerHTML='<div class="dtideNotice">'+ui('第69期 Bug后当前接入的是 Eremora 官方 Top 2000 角色汇总；命轮、造物和逐 UID 配装没有混用旧 Bug前数据。','Season 69 Post-bug currently uses Eremora’s official Top 2,000 Awakener summary. Wheels, Creations, and per-UID builds are not backfilled with the old pre-bug snapshot.')+'</div>';
      return true;
    }
    const rows=[...(aggregateMeta.characters||[])],spec=$('dtideSort')?.value||'total-desc',waveMatch=spec.match(/^wave(\d+)-(asc|desc)$/),asc=spec.endsWith('-asc');
    const value=row=>waveMatch?aggregateRateValue(row.waveRates?.[Number(waveMatch[1])-1]):Number(row.players||0);
    rows.sort((a,b)=>{const d=value(b)-value(a);return (asc?-d:d)||Number(a.rank||0)-Number(b.rank||0)});
    const totalMax=Math.max(0,...rows.map(x=>Number(x.ratePct)||0)),waveMax=[0,1,2,3,4].map(i=>Math.max(0,...rows.map(x=>aggregateRateValue(x.waveRates?.[i])))),assistMax=Math.max(0,...rows.map(x=>aggregateRateValue(x.borrowedRate)));
    const cell=(label,max)=>{const n=aggregateRateValue(label);return '<td class="dtideRate dtideHeat" style="'+dtideHeatStyle(n,max)+'">'+esc(label||'—')+'</td>'};
    host.innerHTML='<table class="dtideTable"><thead><tr><th>'+ui('角色','Awakener')+'</th><th>'+ui('总出场率','Overall Usage')+'</th>'+[1,2,3,4,5].map(w=>'<th>Wave '+w+'</th>').join('')+'<th>'+ui('助战率','Borrowed')+'</th></tr></thead><tbody>'+rows.map(row=>{const info=characterInfo(row.name,{name:row.name}),rate=Number(row.ratePct||0);return '<tr><td><div class="dtideChar">'+(info.image?'<img src="'+esc(info.image)+'" alt="" loading="lazy" onerror="this.hidden=true">':'')+'<span>'+esc(info.name||row.name)+'</span></div></td><td class="dtideHeat" style="'+dtideHeatStyle(rate,totalMax)+'"><strong class="dtideRate">'+rate.toFixed(1)+'%</strong><small style="display:block;color:#7f8da1">'+Number(row.players||0).toLocaleString()+' / '+Number(aggregateMeta.population||2000).toLocaleString()+'</small></td>'+[0,1,2,3,4].map(i=>cell(row.waveRates?.[i],waveMax[i])).join('')+cell(row.borrowedRate,assistMax)+'</tr>'}).join('')+'</tbody></table>';
    return true;
  }
  function renderAggregateUsage(){
    const host=$('dtideUsage');if(!host||!aggregateActive())return false;
    host.innerHTML=(aggregateMeta.characters||[]).slice(0,18).map(row=>{const info=characterInfo(row.name,{name:row.name});return '<div class="dtideUsage"><div class="dtideChar">'+(info.image?'<img src="'+esc(info.image)+'" alt="">':'')+'<span><b>'+esc(info.name||row.name)+'</b><small>'+Number(row.players||0).toLocaleString()+' / '+Number(aggregateMeta.population||2000).toLocaleString()+' '+ui('名玩家','players')+'</small></span></div><strong>'+Number(row.ratePct||0).toFixed(1)+'%</strong></div>'}).join('');
    return true;
  }
  function getSelectedValues(id){return Array.from($(id)?.querySelectorAll('.dtideCharacterChoice.isSelected')||[]).map(x=>x.dataset.characterKey).filter(Boolean)}
  function flattenTeams(){
    if(flatTeamsCache)return flatTeamsCache;
    const unique=new Map();
    const richness=t=>(t.token?8:0)+(t.creations?.length||0)*3+(t.members||[]).reduce((sum,m)=>sum+(m.wheels?.length||m.weapons?.length||0)*4+(m.covenants?.length||m.suits?.length||(m.covenant?1:0))*4+(m.covenantScore!=null?2:0)+(m.level!=null?1:0)+(m.enlightenment?.length||0),0);
    for(const record of season?.records||[]){const mappedRank=rankOf(record),normalized=mappedRank!=null&&record.rank!==mappedRank?{...record,rank:mappedRank}:record;for(const wave of normalized.waves||[])for(const team of wave.teams||[]){
      const difficulty=difficultyOf(team,wave),members=(team.members||[]).map(filterMemberKey).filter(Boolean).sort().join(',');
      const key=[normalized.uid||normalized.rank||'',wave.wave||'',team.clearType||'',difficulty,members].join('|'),row={record:normalized,wave,team,difficulty},old=unique.get(key);
      if(!old||richness(team)>richness(old.team))unique.set(key,row);
    }}
    flatTeamsCache=[...unique.values()];
    return flatTeamsCache;
  }
  function activeAwakenerMembers(team){
    const realms=[...document.querySelectorAll('#dtideRealmFilters .dtideFilterChip.isActive')].map(b=>String(b.dataset.realm));
    const roles=[...document.querySelectorAll('#dtideRoleFilters .dtideFilterChip.isActive')].map(b=>String(b.dataset.role));
    const members=team?.members||[];
    const same=(value,choices)=>{if(!choices.length)return true;const raw=String(value||'').toLowerCase();return choices.some(choice=>{const target=String(choice).toLowerCase();return raw===target||raw===({chaos:'chaos',aequor:'aequor',caro:'caro',ultra:'ultra',warden:'warden',chorus:'chorus',assault:'assault'}[target]||target)})};
    return members.filter(m=>same(m.realm,realms)&&same(m.role||m.type,roles));
  }
  function awakeningMatchesFilters(member){return activeAwakenerMembers({members:[member]}).length>0}
  function legacyAwakenerMeta(name){const mapped=season?.characterMap?.[name]||{},rec=Array.from(awakenerMap.values()).find(x=>x.id===mapped.skeydbId||x.ingameId===mapped.ingameId||x.name===name||x.canonicalName===name);return {...mapped,...rec,...characterInfo(name,{name,skeydbId:mapped.skeydbId,ingameId:mapped.ingameId,image:mapped.image})}}
  function scopedRows({wave='all',ct=$('dtideClearType')?.value||'all',difficulty=$('dtideDifficulty')?.value||'all',rankCap=selectedRankCap()}={}){return flattenTeams().map(x=>{
    const filteredMembers=activeAwakenerMembers(x.team);return filteredMembers.length===x.team.members?.length?x:{...x,team:{...x.team,members:filteredMembers}};
  }).filter(x=>{
    if(!rankMatches(x.record,rankCap))return false;
    if(wave!=='all'&&Number(wave)!==Number(x.wave.wave))return false;
    if(ct!=='all'&&ct!==x.team.clearType)return false;
    if(difficulty!=='all'&&difficulty!==x.difficulty)return false;
    if(!(x.team.members||[]).length)return false;
    if(!scoreMatches(x.record))return false;
    return true;
  })}
  function analysisKey(){
    const realms=[...document.querySelectorAll('#dtideRealmFilters .dtideFilterChip.isActive')].map(x=>x.dataset.realm).sort(),roles=[...document.querySelectorAll('#dtideRoleFilters .dtideFilterChip.isActive')].map(x=>x.dataset.role).sort();
    return [season?.seasonId,$('dtideRankScope')?.value,$('dtideDifficulty')?.value,$('dtideTotalScore')?.value,$('dtideClearType')?.value,realms.join(','),roles.join(',')].join('|');
  }
  function countRate(map,key,meta={}){if(key==null||key==='')return;const k=String(key),x=map.get(k)||{key:k,count:0,...meta};x.count++;map.set(k,x)}
  function computeGroup(rows){
    const chars=new Map(),wheels=new Map(),covs=new Map(),byChar=new Map(),enlight=new Map();let memberSlots=0,wheelSlots=0,covenantSlots=0;
    for(const {team} of rows){const seenC=new Set(),seenW=new Set(),seenS=new Set();for(const m of team.members||[]){memberSlots++;const ck=filterMemberKey(m),ec=enlightClass(m);if(!ck)continue;countRate(enlight,ec,{name:enlightZh[ec]});const firstAppearance=!seenC.has(ck);if(firstAppearance){seenC.add(ck);countRate(chars,ck,{id:m.skeydbId||null,ingameId:m.ingameId||null,name:characterInfo(m.skeydbId||m.ingameId||m.id||m.canonicalName||m.name,m).name,image:m.image||null,borrowedCount:0});const cv=chars.get(ck);if(!cv.image&&m.image)cv.image=m.image;if(m.borrowed)cv.borrowedCount=(cv.borrowedCount||0)+1}let bc=byChar.get(ck);if(!bc){bc={key:ck,id:m.skeydbId||null,ingameId:m.ingameId||null,name:characterInfo(m.skeydbId||m.ingameId||m.id||m.canonicalName||m.name,m).name,image:m.image||null,appearances:0,levels:[],enlight:new Map(),wheels:new Map(),covs:new Map()};byChar.set(ck,bc)}else{if(!bc.id&&m.skeydbId)bc.id=m.skeydbId;if(!bc.ingameId&&m.ingameId)bc.ingameId=m.ingameId;if(!bc.image&&m.image)bc.image=m.image}if(firstAppearance){bc.appearances++;if(m.level!=null)bc.levels.push(Number(m.level));countRate(bc.enlight,ec,{name:enlightZh[ec]})}for(const w of m.wheels||[]){wheelSlots++;const wk=w.id??w.name;if(wk==null)continue;const wheelKey=String(wk);if(!seenW.has(wheelKey)){seenW.add(wheelKey);countRate(wheels,wheelKey,{id:w.id??null,name:wheelName(w),image:w.image||null,stacks:new Map()});const wheel=wheels.get(wheelKey),stackKey=wheelStackClass(w);if(!wheel.image&&w.image)wheel.image=w.image;countRate(wheel.stacks,stackKey,{name:wheelStackZh[stackKey]})}countRate(bc.wheels,wk,{id:w.id??null,name:wheelName(w),image:w.image||null})}for(const c of m.covenants||((m.covenant)?[m.covenant]:[])){covenantSlots++;const sk=c.id??c.name;if(sk==null)continue;if(!seenS.has(String(sk))){seenS.add(String(sk));countRate(covs,sk,{id:c.id??null,name:covenantName(c),image:c.image||null})}countRate(bc.covs,sk,{id:c.id??null,name:covenantName(c),image:c.image||null})}}}
    const teamCount=rows.length,finish=map=>[...map.values()].map(x=>({...x,teamRatePct:teamCount?x.count/teamCount*100:0,assistRatePct:x.count?(Number(x.borrowedCount||0)/x.count*100):0})).sort((a,b)=>b.count-a.count);
    const teammateCounts=new Map();for(const {team} of rows){const keys=[...new Set((team.members||[]).map(filterMemberKey).filter(Boolean))];for(const a of keys)for(const b of keys)if(a!==b){const m=teammateCounts.get(a)||new Map();m.set(b,(m.get(b)||0)+1);teammateCounts.set(a,m)}}
    const byCharacter=byChar;
    const bc=[...byCharacter.values()].map(x=>({...x,level:{min:x.levels.length?Math.min(...x.levels):null,max:x.levels.length?Math.max(...x.levels):null,avg:x.levels.length?x.levels.reduce((a,b)=>a+b,0)/x.levels.length:null},teammates:[...(teammateCounts.get(x.key)||new Map())].map(([key,count])=>({key,count,ratePct:x.appearances?count/x.appearances*100:0,name:characterInfo(String(key).replace(/^(?:name|raw):/,''),{name:String(key).replace(/^(?:name|raw):/,'')}).name})).sort((a,b)=>b.count-a.count),enlight:[...x.enlight.values()].map(v=>({...v,ratePct:x.appearances?v.count/x.appearances*100:0})).sort((a,b)=>b.count-a.count),wheels:[...x.wheels.values()].map(v=>({...v,ratePct:x.appearances?v.count/x.appearances*100:0})).sort((a,b)=>b.count-a.count),covenants:[...x.covs.values()].map(v=>({...v,ratePct:x.appearances?v.count/x.appearances*100:0})).sort((a,b)=>b.count-a.count)})).sort((a,b)=>b.appearances-a.appearances);
    const wheelRows=finish(wheels).map(w=>({...w,stacks:[...(w.stacks||new Map()).values()].map(x=>({...x,ratePct:w.count?x.count/w.count*100:0}))}));
    return {teamCount,memberSlots,wheelSlots,covenantSlots,characters:finish(chars),wheels:wheelRows,covenants:finish(covs),enlight:finish(enlight),byCharacter:bc};
  }
  function currentAnalysis(){
    const key=analysisKey();if(analysisCache?.key===key)return analysisCache;
    const rows=scopedRows(),waves=[...new Set(rows.map(x=>Number(x.wave.wave)).filter(Number.isFinite))].sort((a,b)=>a-b),groups=new Map(waves.map(w=>[w,computeGroup(rows.filter(x=>Number(x.wave.wave)===w))])),group=computeGroup(rows);
    analysisCache={key,rows,waves,groups,group};return analysisCache;
  }
  function currentGroup(overrides={}){return Object.keys(overrides).length?computeGroup(scopedRows(overrides)):currentAnalysis().group}
  function fullSeasonAssistHeatMax(){
    const counts=new Map();
    for(const {team} of flattenTeams())for(const m of team.members||[]){const key=filterMemberKey(m);if(!key)continue;const x=counts.get(key)||{count:0,borrowed:0};x.count++;if(m.borrowed)x.borrowed++;counts.set(key,x)}
    return Math.max(0,...[...counts.values()].map(x=>x.count?x.borrowed/x.count*100:0));
  }

  function renderCoverage(){
    const cap=selectedRankCap(),max=maxRankAvailable(),box=$('dtideCoverageWarn');if(!box)return;
    if(aggregateActive()){
      box.innerHTML=zh()?'<div class="dtideNotice"><b>官方 Top 2000 最终汇总：</b>本期角色总使用人数为精确计数；逐 Wave 与助战率保留 Eremora 页面公开的显示百分比。此快照不把 Bug前 的逐 UID、命轮、造物或配装详情混入 Bug后 统计。</div>':'<div class="dtideNotice"><b>Official final Top 2,000 summary:</b> total Awakener player counts are exact; per-wave and borrowed rates preserve Eremora’s published display percentages. Pre-bug per-UID, Wheel, Creation, and build details are not mixed into the post-bug snapshot.</div>';
      for(const opt of $('dtideRankScope')?.options||[]){const n=Number(opt.value);opt.disabled=n!==2000;opt.textContent=n===2000?'Top 2000 · '+ui('官方最终','Official Final'):(opt.value==='all'?ui('全部范围 · 本快照固定 Top 2000','All Ranks · fixed to Top 2,000'):'Top '+n+' · '+ui('汇总未分层','not split in summary'))}
      return;
    }
    for(const opt of $('dtideRankScope')?.options||[])opt.disabled=false;
    const pending=activeSeasonEntry?.dataPending
      ?(zh()?'<div class="dtideNotice"><b>数据待填充：</b>第69期 Bug后正式数据尚未录入，当前暂沿用原第69期 Bug前数据作为占位，不代表 Bug后正式统计结果。</div>':'<div class="dtideNotice"><b>Data pending:</b> official post-bug Season 69 data has not been populated yet. The original pre-bug Season 69 dataset is temporarily reused as a placeholder and does not represent final post-bug statistics.</div>')
      :'';
    if(!cap)box.innerHTML=pending+(zh()?'<div class="dtideNotice">当前为 <b>全部范围</b>，统计所有已下载用户，并包含暂时无法匹配榜单名次的用户。</div>':'<div class="dtideNotice">Current scope is <b>All Ranks</b>. All downloaded users are included, including users whose leaderboard rank cannot currently be matched.</div>');
    else{
      const complete=max>=cap;
      const coverage=complete?'':(zh()
        ?`<div class="dtideNotice">当前快照实际抓取到的最高榜单名次为 <b>#${esc(max||'—')}</b>。Top ${cap} 统计目前属于不完整样本。</div>`
        :`<div class="dtideNotice">The current snapshot reaches rank <b>#${esc(max||'—')}</b>. Top ${cap} statistics are currently based on an incomplete sample.</div>`);
      box.innerHTML=pending+coverage;
    }
    for(const opt of $('dtideRankScope')?.options||[]){
      if(opt.value==='all'||opt.value==='0'){opt.textContent=ui('全部范围（含未知排名）','All Ranks (including unknown ranks)');continue}
      const n=Number(opt.value),ok=max>=n;
      opt.textContent=`Top ${n}${ok?'':ui(' · 当前样本不足',' · incomplete sample')}`;
    }
  }
  function identityNormalizationSummary(){
    const aliases=new Map();
    for(const {team} of flattenTeams())for(const m of team.members||[]){
      const canonical=filterMemberKey(m),raw=String(memberKey(m)||'');if(!canonical||!raw)continue;
      const set=aliases.get(canonical)||new Set();set.add(raw);aliases.set(canonical,set);
    }
    const merged=[...aliases.values()].filter(set=>set.size>1).length;
    return {characters:aliases.size,mergedAliases:merged};
  }
  function renderSummary(){
    if(aggregateActive()){
      const a=aggregateMeta,pop=Number(a.population||2000),total=Number(a.totalPlayers||0),name=zh()?(activeSeasonEntry?.labelZh||'第69期 · Bug后'):(activeSeasonEntry?.labelEn||'Season 69 · Post-bug');
      $('dtideSummary').innerHTML=[[ui('榜单样本','Leaderboard Sample'),'Top '+pop.toLocaleString()],[ui('赛季总人数','Season Population'),total?total.toLocaleString():'—'],[ui('统计角色','Awakeners Counted'),a.characters?.length||0],[ui('状态','Status'),ui('最终榜单','Final')]].map(([x,y])=>'<div class="dtideStat"><small>'+x+'</small><strong>'+esc(y)+'</strong></div>').join('');
      $('dtideStatus').textContent=name+' · Top '+pop.toLocaleString()+' · '+ui('官方最终汇总','Official Final Summary');
      $('dtideFilterCoverage').textContent=ui('角色 ✓ · 逐 Wave ✓ · 助战 ✓ · 逐 UID / 命轮 / 造物 —','Awakeners ✓ · Waves ✓ · Borrowed ✓ · per-UID / Wheels / Creations —');
      renderCoverage();return;
    }
    const g=currentGroup(),coverage=manifest.fieldCoverage||{},cap=selectedRankCap(),max=maxRankAvailable();
    const difficulty=$('dtideDifficulty').value,diff=zh()?(difficultyZh[difficulty]||difficultyZh.all):(difficultyEn[difficulty]||difficultyEn.all);
    $('dtideSummary').innerHTML=[
      [ui('榜单样本','Leaderboard Sample'),zh()?`${season.recordCount} 条 / 最深 #${max||'—'}`:`${season.recordCount} records / deepest #${max||'—'}`],
      [ui('当前范围','Current Scope'),rankScopeLabel(cap)],
      [ui('统计队伍','Teams Counted'),g.teamCount],
      [ui('角色槽位','Character Slots'),g.memberSlots]
    ].map(([a,b])=>`<div class="dtideStat"><small>${a}</small><strong>${esc(b)}</strong></div>`).join('');
    const activeSeasonName=zh()?(activeSeasonEntry?.labelZh||`第 ${season.seasonId} 期`):(activeSeasonEntry?.labelEn||`Season ${season.seasonId}`);
    $('dtideStatus').textContent=`${activeSeasonName} · ${diff} · ${rankScopeLabel(cap)}`;
    $('dtideFilterCoverage').textContent=zh()
      ?`等级 ✓ · 启灵 ${coverage.enlightenLevel?'✓':'—'} · 命轮 ${coverage.wheels?'✓':'—'} · 密契 ${coverage.covenants?'✓':'—'}`
      :`Level ✓ · Enlighten ${coverage.enlightenLevel?'✓':'—'} · Wheels ${coverage.wheels?'✓':'—'} · Covenants ${coverage.covenants?'✓':'—'}`;
    renderCoverage();
  }

  // 页签选中态只由这一个函数决定：谁在 window.__dtideExt.on 里、实体类型是什么、战斗榜是否打开。
  // 以前每个模块各自 forEach 一遍 aria-selected，但都写成「只有激活时我才写」，
  // 退场时不清自己的高亮 —— 于是出现「内容切过去了、高亮还留在上一个榜」
  // （2026-12-10 用户反馈：点角色榜单，玩家近期排名仍高亮）。
  function syncDtideTabs(){
    const entity=$('dtideEntityType')?.value||'character';
    const ext=window.__dtideExt?.on||new Set();
    const battleOpen=!!$('dtideBattle')&&!$('dtideBattle').hidden;
    const lowMode=window.__dtideLowspecMode||'low';
    const rateKind=window.__dtideRatesKind||'aw';
    const active=ext.has('recent')?'recent':ext.has('lowspec')?'lowspec':ext.has('rates')?'rates':(ext.has('battle')||battleOpen)?'battle':'entity';
    document.querySelectorAll('.dtideLeaderboardTab').forEach(x=>{
      if(x.hasAttribute('data-bview'))return;   // 战斗榜自己的子页签（在隐藏容器里）由它自己管
      let on=false;
      if(x.hasAttribute('data-dtide-entity'))on=active==='entity'&&x.getAttribute('data-dtide-entity')===entity;
      else if(x.hasAttribute('data-dtide-battle-tab'))on=active==='battle';
      else if(x.hasAttribute('data-dtide-lowspec-tab'))on=active==='lowspec'&&(x.getAttribute('data-dtide-lowspec-tab')||'low')===lowMode;
      else if(x.hasAttribute('data-dtide-recent-tab'))on=active==='recent';
      else if(x.getAttribute('data-dtide-rates-tab'))on=active==='rates'&&x.getAttribute('data-dtide-rates-tab')===rateKind;
      if(x.getAttribute('aria-selected')!==String(on))x.setAttribute('aria-selected',String(on));
    });
  }
  window.MorimensDtideTabsSync=syncDtideTabs;
const dtideHeatStyle=(rate,max=0)=>{const safeMax=Math.max(Number(max)||0,Number.EPSILON),t=Math.max(0,Math.min(1,Number(rate||0)/safeMax)),h=Math.round(215-215*t),a=(.52*t).toFixed(2);return `--dtide-heat:hsla(${h},78%,46%,${a})`};
function sortUsageRows(a,b,groups,waves){const spec=$('dtideSort')?.value||'total-desc';const m=spec.match(/^wave(\d+)-(asc|desc)$/);let av=a.total||a.count||0,bv=b.total||b.count||0;if(m){const w=Number(m[1]),g=groups?.get(w),find=x=>g?.characters?.find(y=>y.key===x.key)?.count||0;av=find(a);bv=find(b)}const d=bv-av;return spec.endsWith('-asc')?-d:d||String(a.name||a.key).localeCompare(String(b.name||b.key),'zh-CN')}
  // 通用表格导出：任何榜单（原生矩阵 / 低配 / 玩家近期排名 / 出场率 / 战斗）都能把「当前 DOM 里的那张表」画成 PNG。
  // 只读 DOM（文字、单元格背景色、首图、启灵条），不重算数据 —— 所见即所得，筛选与排序结果原样导出。
  async function exportTableImage(container,opts={}){
    if(!container)throw new Error(ui('当前榜单还没有生成表格','This leaderboard has no table yet'));
    const table=container.querySelector('table');
    const skip=new Set(['lsDetail','rtDetail','dtideLegacyDetailRow','dtideBattleDetail']);
    const rows=table?[...(table.tBodies[0]?.rows||[])].filter(tr=>!tr.hidden&&![...tr.classList].some(c=>skip.has(c))):[];
    const headRow=table?.querySelector('thead tr:first-child');
    const headers=table?[...(headRow?.cells||[])].map(th=>{
      const small=th.querySelector('small');
      const lines=th.innerText.split(/\n+/).map(x=>x.replace(/[↕↑↓]/g,'').trim()).filter(Boolean);
      return {lines:lines.length?lines:[''],color:getComputedStyle(small||th).color};
    }):[];
    const body=rows.map(tr=>[...tr.cells].map(td=>{
      const img=td.querySelector('img:not([hidden])'),bar=td.querySelector('.dtideRatioBar,.dtideEnlightBar'),name=td.querySelector('.dtideChar > span');
      const text=(name?name.innerText:[...td.childNodes].map(n=>n.nodeType===3?n.textContent:(n.innerText||'')).join(' ')).replace(/\s+/g,' ').trim()||(td.innerText||'').replace(/\s+/g,' ').trim();
      return {text,image:img?.getAttribute('src')||'',color:getComputedStyle(td).color,background:getComputedStyle(td).backgroundColor,bar:bar?[...bar.children].map(part=>({color:getComputedStyle(part).backgroundColor,width:parseFloat(getComputedStyle(part).width)||0})):null};
    }));
    if(!headers.length||!body.length)throw new Error(ui('当前筛选条件下没有可下载的表格','No downloadable table under the current filters'));
    const button=opts.button,before=button?.textContent;
    if(button){button.disabled=true;button.textContent=ui('正在生成图片…','Generating image…')}
    try{
      // 列宽按「表头字宽」与「单元格实测字宽」取大：只按表头算会让长单元格被 fillText 的 maxWidth 压扁；
      // 中文比数字宽得多，所以按字符类别估宽（CJK 16px / 其它 9.8px，对应 15px 粗体）。
      const textW=s=>[...String(s||'')].reduce((a,ch)=>a+(/[\u2e80-\u9fff\uff00-\uffef]/.test(ch)?16:9.8),0);
      const pad=36,colWidths=headers.map((h,i)=>{
        const headMax=Math.max(...h.lines.map(textW),0);
        const cellMax=Math.max(0,...body.map(r=>textW(r[i]?.text)));
        return Math.min(i===0?340:420,Math.max(96,headMax+34,cellMax+36));
      });
      const width=pad*2+colWidths.reduce((a,b)=>a+b,0),rowHeight=46,headerY=142,headerHeight=Math.max(56,Math.max(...headers.map(h=>h.lines.length))*23+34),footerHeight=108;
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=headerY+headerHeight+body.length*rowHeight+footerHeight;
      const ctx=canvas.getContext('2d');if(!ctx)throw new Error(ui('浏览器不支持图片导出','This browser does not support image export'));
      const title=opts.title||(season?.legacy?ui('旧版融灾425出场率（来源：@却尘）','Legacy D-Zone 425 Appearance Rate (source: @却尘)'):(zh()?`第 ${season?.seasonId||''} 期 · ${$('dtideMatrixTitle')?.textContent||'融灾榜单'}`:`Season ${season?.seasonId||''} · ${$('dtideMatrixTitle')?.textContent||'D-Zone Ranking'}`));
      ctx.fillStyle='#0e1624';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#f1d69f';ctx.font='bold 27px system-ui,sans-serif';ctx.fillText(title,pad,45,width-pad*2);
      ctx.fillStyle='#b8c5d6';ctx.font='16px system-ui,sans-serif';if(opts.status)ctx.fillText(opts.status,pad,86,width-pad*2);
      ctx.fillText(ui(`当前表格 · ${body.length} 条`,`Current table · ${body.length} rows`),pad,116);
      // 超宽文字改成「…」而不是横向压扁（fillText 的 maxWidth 会挤压字形，中文长名字会糊成一团）
      const fitText=(c,text,max)=>{
        if(c.measureText(text).width<=max)return text;
        // 「名字 UID 123456」这类单元格优先截名字，UID 必须留着（不然图上的玩家没法核对）
        const m=/^(.*?)\s+(UID\s+\S+)$/.exec(text);
        if(m){
          const tail=' '+m[2],room=max-c.measureText(tail).width;let t=m[1];
          while(t.length>1&&c.measureText(t+'…').width>room)t=t.slice(0,-1);
          return t+'…'+tail;
        }
        let t=text;while(t.length>1&&c.measureText(t+'…').width>max)t=t.slice(0,-1);return t+'…'};
      const xPositions=colWidths.map((_,i)=>pad+colWidths.slice(0,i).reduce((a,b)=>a+b,0));
      ctx.fillStyle='#192638';ctx.fillRect(pad,headerY,width-pad*2,headerHeight);
      headers.forEach((h,i)=>{ctx.textAlign=i?'center':'left';ctx.font='bold 16px system-ui,sans-serif';h.lines.forEach((line,j)=>{ctx.fillStyle=j&&h.lines.length>1?h.color:'#f0f4fa';ctx.fillText(line,xPositions[i]+(i?colWidths[i]/2:12),headerY+headerHeight/2+(j-(h.lines.length-1)/2)*23,colWidths[i]-18)})});
      const sources=[...new Set(body.flat().map(c=>c.image).filter(Boolean))];
      const images=new Map(await Promise.all(sources.map(async src=>{try{const url=new URL(src,document.baseURI);if(url.origin!==location.origin)return [src,null];const img=new Image();img.src=url.href;await img.decode();return [src,img]}catch{return [src,null]}})));
      body.forEach((cells,r)=>{const y=headerY+headerHeight+r*rowHeight;ctx.fillStyle=r%2?'#152031':'#111b2a';ctx.fillRect(pad,y,width-pad*2,rowHeight);
        cells.forEach((c,i)=>{const x=xPositions[i],w=colWidths[i];if(c.background&&c.background!=='rgba(0, 0, 0, 0)'&&c.background!=='transparent'){ctx.fillStyle=c.background;ctx.fillRect(x,y,w,rowHeight)}
          const img=images.get(c.image);if(img){ctx.save();ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x+8,y+7,32,32,6);else ctx.rect(x+8,y+7,32,32);ctx.clip();ctx.drawImage(img,x+8,y+7,32,32);ctx.restore()}
          if(c.bar?.length){const sum=c.bar.reduce((a,b)=>a+b.width,0)||1,bw=Math.min(74,w-24);let bx=x+(w-bw)/2;c.bar.forEach(part=>{ctx.fillStyle=part.color;ctx.fillRect(bx,y+rowHeight/2-4,bw*part.width/sum,8);bx+=bw*part.width/sum})}
          ctx.textAlign=i?'center':'left';ctx.font='bold 15px system-ui,sans-serif';ctx.fillStyle=c.color&&c.color!=='rgba(0, 0, 0, 0)'?c.color:'#edf2f7';const tx=x+(i?w/2:(img?47:12)),tw=w-(img?55:18);ctx.fillText(fitText(ctx,c.text,tw),tx,y+rowHeight/2,tw);
        });ctx.fillStyle='rgba(148,163,184,.13)';ctx.fillRect(pad,y+rowHeight-1,width-pad*2,1);
      });
      ctx.textAlign='right';ctx.fillStyle='#b8c5d6';ctx.font='15px system-ui,sans-serif';ctx.fillText('https://qingdengbuyi.top/morimens-tools.html#dtide',width-pad,canvas.height-58);
      ctx.fillStyle='#f1d69f';ctx.font='bold 16px system-ui,sans-serif';ctx.fillText('copyright@青灯不弈',width-pad,canvas.height-27);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error(ui('图片生成失败','Image generation failed'));
      const name=opts.filename||(zh()?`融灾榜单-${season?.legacy?'旧版':season?.seasonId||'当前'}-${$('dtideEntityType')?.value||'角色'}.png`:`dzone-ranking-${season?.legacy?'legacy':season?.seasonId||'current'}-${$('dtideEntityType')?.value||'character'}.png`);
      const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
      return canvas;   // 供离线核对/二次处理，调用方可以忽略
    }finally{if(button){button.disabled=false;button.textContent=before}}
  }
  window.MorimensDtideExport=exportTableImage;
  async function downloadRenderedTable(button){
    const selectedLabel=id=>$(id)?.selectedOptions?.[0]?.textContent?.trim()||'';
    const sortedTh=[...(document.querySelectorAll('#dtideMatrix thead th')||[])].find(th=>/↓/.test(th.textContent));
    const status=season?.legacy?(zh()?`排序：${(sortedTh?.innerText||'当前排序').replace(/[↕↑↓]/g,'').trim()}`:`Sort: ${sortedTh?(sortedTh.innerText||'').replace(/[↕↑↓]/g,'').trim():'current order'}`):[selectedLabel('dtideDifficulty'),selectedLabel('dtideRankScope'),selectedLabel('dtideTotalScore'),$('dtideRateMode')?.value==='slot'?ui('角色槽位率','Character Slot Rate'):ui('队伍出场率','Team Appearance Rate')].filter(Boolean).join(' · ');
    return exportTableImage($('dtideMatrix'),{button,status});
  }
  function legacyDetailExtras(name,periods){
    const data=legacyStructured?.characters?.[name]||{},assist=data.assistRates||{},teamTotal=Number(data.teamTotal||0),realmColor={混沌:'#e7b65c',超维:'#b98cff',深海:'#5cb8ff',血肉:'#ff7180'},teamMap=new Map();
    for(const team of data.topTeams||[]){
      if(!Array.isArray(team.characters)||team.characters.length!==4)continue;
      const characters=[...team.characters].sort((a,b)=>String(a).localeCompare(String(b),'zh-CN')),key=characters.join('|'),row=teamMap.get(key)||{characters,count:0,periods:new Set()};
      row.count+=Number(team.count||0);if(team.period)row.periods.add(String(team.period));teamMap.set(key,row);
    }
    const teams=[...teamMap.values()].sort((a,b)=>b.count-a.count||a.characters.join('/').localeCompare(b.characters.join('/'),'zh-CN')).slice(0,10);
    const squads=teams.map((team,index)=>{
      const members=(team.characters||[]).map(role=>{
        const meta=characterInfo(role,{name:role,skeydbId:season.characterMap?.[role]?.skeydbId,ingameId:season.characterMap?.[role]?.ingameId,image:season.characterMap?.[role]?.image});
        return {role,name:meta.name||role,image:meta.image||''};
      });
      const targetIndex=members.findIndex(member=>member.role===name);if(targetIndex>0)members.unshift(...members.splice(targetIndex,1));
      const denominator=teamTotal,rate=denominator?Number(team.count||0)/denominator*100:null;
      return '<div class="dtideSquadRow"><span class="dtideSquadRank">'+(index+1)+'</span><div class="dtideSquadMembers">'+members.map(member=>'<div class="dtideSquadMember">'+(member.image?'<img src="'+esc(member.image)+'" alt="" loading="lazy">':'')+'<span title="'+esc(member.name)+'">'+esc(member.name)+'</span></div>').join('')+'</div><div class="dtideSquadRate" title="'+esc(Number(team.count||0)+' / '+(denominator||0)+(zh()?' 支含该角色队伍':' teams containing this Awakener'))+'"><b>'+(rate!=null?rate.toFixed(1)+'%':'—')+'</b><small>'+Number(team.count||0)+' '+ui('次','times')+'</small></div></div>';
    }).join('')||'<div class="dtideEmpty">'+ui('暂无配队数据','No team-composition data')+'</div>';
    const assistPeriods=periods.filter(p=>Number(p.teamCount||0)>0),assistHtml=assistPeriods.map(p=>'<div style="display:flex;justify-content:space-between;gap:12px;padding:6px 8px;border-bottom:1px solid rgba(166,193,224,.1)"><span>'+esc(p.date)+' <b class="dtideAssistRealm" style="color:'+(realmColor[p.realm]||'#dbe8f7')+'">【'+esc(legacyRealmLabel(p.realm))+'】</b></span><strong>'+((Number(assist[p.label]||0)*100).toFixed(2))+'%</strong></div>').join('');
    return '<div class="dtideLegacyExtra" style="position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1.5fr) minmax(260px,1fr);gap:12px;margin:12px 12px 16px;text-align:left"><section class="dtideInsightPanel" style="min-width:0;background:rgba(12,20,33,.94)"><h4>'+ui('常用配队 Top 10','Top 10 Team Compositions')+' <small>'+ui('完整四人队','complete four-member teams')+'</small></h4><div class="dtideSquadList">'+squads+'</div></section><section class="dtideInsightPanel" style="min-width:0;background:rgba(12,20,33,.94)"><h4>'+ui('每期助战使用率','Assist Usage Rate by Period')+'</h4><div class="dtideAssistRows">'+assistHtml+'</div></section></div>';
  }
  function legacyWheelCell(name,wheel){
    const source=String(wheel?.image||''),image=localAsset(source,'wheel');
    return '<span class="dtideChar">'+(image?'<img class="dtideGearIcon" src="'+esc(image)+'" data-fallback="'+esc(source)+'" referrerpolicy="no-referrer" loading="lazy" onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=\'\'}else{this.hidden=true}" alt="">':'')+'<span>'+esc(name)+'</span></span>';
  }
  function renderLegacyWheelMatrix(){
    const host=$('dtideMatrix'),legacy=season?.legacyRates;if(!host||!legacy)return false;
    const periods=(legacyStructured?.periods||[]).filter(p=>Number(p.teamCount)>0).map((p,i)=>({wave:i+1,label:p.key,key:p.key,date:p.label,realm:p.realm,teamCount:Number(p.teamCount)||0,wheelRates:p.wheelRates||{}}));
    const wheels=legacyStructured?.wheels||{};
    const periodRate=(name,period)=>Number(period?.wheelRates?.[name]??wheels[name]?.rates?.[period?.key]??0)||0;
    const weightedAverage=name=>{let weighted=0,people=0;for(const period of periods){const population=period.teamCount/10;if(population<=0)continue;weighted+=periodRate(name,period)*population;people+=population}return people?weighted/people:0};
    const names=Object.keys(wheels).filter(name=>{const clean=String(name).trim();return clean&&!/^(?:[（(]?\s*(?:空|empty|null|undefined)\s*[）)]?)$/i.test(clean)&&Boolean(wheels[name]?.image)&&periods.some(period=>periodRate(name,period)>0)});
    const sortKey=window.__legacyMatrixSort||'avg',ascending=Boolean(window.__legacyMatrixAscending),value=(name,key)=>key==='avg'?weightedAverage(name):periodRate(name,periods[Number(key)-1]);
    names.sort((a,b)=>{const d=value(a,sortKey)-value(b,sortKey);return (ascending?d:-d)||a.localeCompare(b,'zh-CN')});
    const realmColor={混沌:'#e7b65c',超维:'#b98cff',深海:'#5cb8ff',血肉:'#ff7180'},rate=v=>Number.isFinite(Number(v))?((Number(v)*100).toFixed(2)+'%'):'—',arrow=key=>sortKey===key?(ascending?' ↑':' ↓'):' ↕',head=(label,key)=>'<button type="button" class="dtideSortHead" data-legacy-sort="'+key+'">'+label+arrow(key)+'</button>';
    const max=Math.max(...names.flatMap(n=>periods.map(p=>periodRate(n,p))),0);
    host.innerHTML='<table class="dtideTable"><thead><tr><th class="dtideLegacyRank">'+ui('排名','Rank')+'</th><th>'+ui('命轮','Wheel')+'</th>'+periods.map(x=>'<th>'+head('<strong>'+esc(x.date)+'</strong><br><small style="color:'+(realmColor[x.realm]||'#fff')+';font-weight:800">【'+esc(legacyRealmLabel(x.realm))+'】</small>',x.wave)+'</th>').join('')+'<th>'+head(ui('平均出场率','Average Appearance Rate'),'avg')+'</th></tr></thead><tbody>'+names.map((name,index)=>{const vals=periods.map(p=>periodRate(name,p)),avg=weightedAverage(name);return '<tr><td class="dtideLegacyRank">'+(index+1)+'</td><td><div class="dtideRankedItem">'+legacyWheelCell(name,wheels[name])+'</div></td>'+vals.map(v=>'<td class="dtideRate dtideHeat" style="'+dtideHeatStyle(v,max)+';color:#fff;font-weight:800">'+rate(v)+'</td>').join('')+'<td class="dtideRate" style="color:#fff;font-weight:800">'+rate(avg)+'</td></tr>'}).join('')+'</tbody></table>';
    host.onclick=e=>{const button=e.target.closest('[data-legacy-sort]');if(!button)return;const key=button.dataset.legacySort;if(window.__legacyMatrixSort===key)window.__legacyMatrixAscending=!window.__legacyMatrixAscending;else{window.__legacyMatrixSort=key;window.__legacyMatrixAscending=false}renderLegacyMatrix()};
    if($('dtideMatrixTitle'))$('dtideMatrixTitle').textContent=ui('命轮逐期高难出场率','Wheel High-Difficulty Appearance Rate by Period');
    if($('dtideStatus'))$('dtideStatus').textContent=ui('旧版融灾425出场率（来源：@却尘）','Legacy D-Zone 425 Appearance Rate (source: @却尘)');
    if($('dtideSummary'))$('dtideSummary').innerHTML=[[ui('数据来源','Source'),'却尘'],[ui('统计命轮','Wheels Counted'),names.length],[ui('统计期次','Periods Counted'),periods.length],[ui('指标','Metric'),ui('高难出场率','High-Difficulty Appearance Rate')]].map(([a,b])=>'<div class="dtideStat"><small>'+a+'</small><strong>'+esc(b)+'</strong></div>').join('');
    if($('dtideCoverageWarn'))$('dtideCoverageWarn').innerHTML=ui('<div class="dtideNotice">命轮出场率按“该期命轮总使用次数 ÷ 统计总人数”计算；统计总人数 = 队伍总数 ÷ 10。平均出场率按各期统计人数加权，首期无命轮数据，不参与统计。</div>','<div class="dtideNotice">Wheel appearance rate = total Wheel uses in the period ÷ counted players; counted players = total teams ÷ 10. Average appearance rate is weighted by the counted population of each period. The first period has no Wheel data and is excluded.</div>');
    return true;
  }
  function renderLegacyMatrix(){
    const host=$('dtideMatrix'),legacy=season?.legacyRates,entity=$('dtideEntityType')?.value||'character';if(!host||!legacy)return false;
    if(entity==='wheel')return renderLegacyWheelMatrix();
    if(entity==='creation'){
      host.innerHTML='<div class="dtideEmpty">'+ui('旧版融灾425出场率暂无造物榜单数据。','No Creation ranking data is available for the legacy D-Zone 425 dataset.')+'</div>';
      host.onclick=null;
      if(host.__legacyResizeHandler){window.removeEventListener('resize',host.__legacyResizeHandler);host.__legacyResizeHandler=null}
      if($('dtideStatus'))$('dtideStatus').textContent=ui('旧版融灾425出场率（来源：@却尘）','Legacy D-Zone 425 Appearance Rate (source: @却尘)');
      if($('dtideCoverageWarn'))$('dtideCoverageWarn').innerHTML='<div class="dtideNotice">'+ui('旧版融灾425出场率没有可用的造物榜单数据，因此该榜单保持为空。','The legacy D-Zone 425 dataset has no usable Creation ranking data, so this ranking remains empty.')+'</div>';
      return true;
    }
    const allLegacyNames=[...new Set(legacy.flatMap(period=>Object.keys(period.rates||{})))],names=allLegacyNames.filter(name=>awakeningMatchesFilters(legacyAwakenerMeta(name))).sort((a,b)=>a.localeCompare(b,'zh-CN'));
    const rows=legacy.flatMap((period,index)=>Object.entries(period.rates||{}).map(([name,rate])=>({name,rate:Number(rate)||0,wave:index+1,label:period.label}))),max=Math.max(...rows.map(x=>x.rate),0);
    const periodDisplay=[['4.13-4.26','混沌'],['4.27-5.10','超维'],['5.11-5.24','深海'],['5.25-6.7','血肉'],['6.7-6.21','超维'],['6.22-7.5','深海'],['7.6-7.19','血肉'],['7.20-8.2','混沌'],['8.3-8.16','深海']];
    const periods=legacy.map((x,i)=>({wave:i+1,label:legacyStructured?.periods?.[i]?.key||x.label,date:legacyStructured?.periods?.[i]?.label||periodDisplay[i]?.[0]||x.label,realm:legacyStructured?.periods?.[i]?.realm||periodDisplay[i]?.[1]||'',teamCount:Number(legacyStructured?.periods?.[i]?.teamCount||0)}));
    const cell=(name,w)=>rows.find(x=>x.name===name&&x.wave===w)?.rate||0;
    const sortKey=window.__legacyMatrixSort||'avg',ascending=Boolean(window.__legacyMatrixAscending),value=(name,key)=>key==='avg'?periods.reduce((sum,p)=>sum+cell(name,p.wave),0)/(periods.length||1):cell(name,Number(key));
    names.sort((a,b)=>{const d=value(a,sortKey)-value(b,sortKey);return (ascending?d:-d)||a.localeCompare(b,'zh-CN')});
    const realmColor={混沌:'#e7b65c',超维:'#b98cff',深海:'#5cb8ff',血肉:'#ff7180'},rate=v=>Number.isFinite(Number(v))?`${(Number(v)*100).toFixed(2)}%`:'—',arrow=key=>sortKey===key?(ascending?' ↑':' ↓'):' ↕',head=(label,key)=>`<button type="button" class="dtideSortHead" data-legacy-sort="${key}" title="${ui('点击切换升降序','Toggle ascending / descending')}">${label}${arrow(key)}</button>`;
    const ranks=new Map(periods.map((p,i)=>{const order=Object.entries(legacy[i]?.rates||{}).sort((a,b)=>Number(b[1])-Number(a[1]));return [p.wave,new Map(order.map((x,index)=>[x[0],index+1]))]}));
    const drawChart=(detail,name,table)=>{
      const svg=detail.querySelector('svg'),bounds=svg.getBoundingClientRect(),headers=[...table.querySelectorAll('thead th')].slice(2,periods.length+2);
      if(!bounds.width||headers.length!==periods.length)return;
      const width=bounds.width,height=270,top=28,bottom=222;
      const xs=headers.map(th=>{const rect=th.getBoundingClientRect();return rect.left+rect.width/2-bounds.left});
      const y=rank=>top+(rank-1)*(bottom-top)/59;
      const values=periods.map(period=>ranks.get(period.wave)?.get(name)??60);
      const axis=Math.max(25,xs[0]-headers[0].getBoundingClientRect().width/2+20);
      const grid=[1,10,20,30,40,50,60];
      svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
      svg.innerHTML=`${grid.map(rank=>`<line x1="${axis}" y1="${y(rank)}" x2="${xs.at(-1)}" y2="${y(rank)}" stroke="rgba(166,193,224,.19)" stroke-dasharray="4 5"/><text x="${axis-8}" y="${y(rank)+4}" fill="#b6c9df" font-size="11" text-anchor="end">${rank}</text>`).join('')}
        ${xs.map(x=>`<line x1="${x}" y1="${top}" x2="${x}" y2="${bottom}" stroke="rgba(166,193,224,.11)"/>`).join('')}
        <line x1="${axis}" y1="${top}" x2="${axis}" y2="${bottom}" stroke="#91aac8" stroke-width="1.5"/>
        <text x="${axis}" y="${top-10}" fill="#d2e4f8" font-size="12" font-weight="700" text-anchor="middle">${ui('排名','Rank')}</text>
        <polyline fill="none" stroke="#91d2fa" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${values.map((rank,i)=>`${xs[i]},${y(rank)}`).join(' ')}"/>
        ${values.map((rank,i)=>`<circle cx="${xs[i]}" cy="${y(rank)}" r="5" fill="${realmColor[periods[i].realm]||'#8fd3ff'}" stroke="#e8f5ff" stroke-width="1.5"><title>${esc(periods[i].date)}【${esc(legacyRealmLabel(periods[i].realm))}】：${zh()?`第 ${rank} 名`:`Rank ${rank}`} · ${rate(cell(name,periods[i].wave))}</title></circle><text x="${xs[i]}" y="${Math.max(17,y(rank)-11)}" fill="#f2f7ff" font-size="12" font-weight="700" text-anchor="middle">${rank}</text><text x="${xs[i]}" y="${height-16}" fill="${realmColor[periods[i].realm]||'#c8d8ec'}" font-size="11" font-weight="600" text-anchor="middle">${esc(periods[i].date)}</text>`).join('')}`;
    };
    host.innerHTML=`<table class="dtideTable"><thead><tr><th class="dtideLegacyRank">${ui('排名','Rank')}</th><th>${ui('角色','Awakener')}</th>${periods.map(x=>`<th>${head(`<strong>${esc(x.date)}</strong><br><small style="color:${realmColor[x.realm]||'#fff'};font-weight:800">【${esc(legacyRealmLabel(x.realm))}】</small>`,x.wave)}</th>`).join('')}<th>${head(ui('平均出场率','Average Appearance Rate'),'avg')}</th></tr></thead><tbody>${names.map((name,index)=>{const info=characterInfo(name,{name,skeydbId:season.characterMap?.[name]?.skeydbId,image:season.characterMap?.[name]?.image});const vals=periods.map(x=>cell(name,x.wave)),avg=vals.reduce((a,b)=>a+b,0)/(vals.length||1);return `<tr data-legacy-character="${esc(name)}"><td class="dtideLegacyRank">${index+1}</td><td><div class="dtideRankedItem"><span class="dtideChar">${info.image?`<img src="${esc(info.image)}" alt="" loading="lazy">`:''}<span>${esc(info.name||name)}</span></span></div></td>${vals.map(v=>`<td class="dtideRate dtideHeat" style="${dtideHeatStyle(v,max)};color:#fff;font-weight:800">${rate(v)}</td>`).join('')}<td class="dtideRate" style="color:#fff;font-weight:800">${rate(avg)}</td></tr>`}).join('')}</tbody></table>`;
    host.onclick=e=>{
      const button=e.target.closest('[data-legacy-sort]');
      if(button){const key=button.dataset.legacySort;if(window.__legacyMatrixSort===key)window.__legacyMatrixAscending=!window.__legacyMatrixAscending;else{window.__legacyMatrixSort=key;window.__legacyMatrixAscending=false}return renderLegacyMatrix()}
      const row=e.target.closest('[data-legacy-character]');if(!row)return;
      const old=row.nextElementSibling;if(old?.classList.contains('dtideLegacyDetailRow'))return old.remove();
      const name=row.dataset.legacyCharacter,detail=document.createElement('tr');
      detail.className='dtideLegacyDetailRow';
      detail.innerHTML=`<td colspan="${periods.length+3}"><div class="dtideLegacyDetail"><strong>${esc(name)} · ${ui('各期出场率排名变化','Appearance-rank changes by period')}</strong><svg role="img" aria-label="${esc(name)} ${ui('各期排名折线图','rank trend by period')}"></svg>`+legacyDetailExtras(name,periods)+`</div></td>`;
      row.after(detail);
      const mapped=season.characterMap?.[name]||{},character=characterInfo(name,{name,skeydbId:mapped.skeydbId,ingameId:mapped.ingameId,image:mapped.image}),cg=String(character.art||character.image||'').trim();
      if(cg){const card=cg.replace('/portraits/','/cards/');detail.querySelector('.dtideLegacyDetail').style.setProperty('--legacy-cg',`url("${card.replace(/"/g,'\\\"')}")`)}
      drawChart(detail,name,row.closest('table'));
    };
    if(host.__legacyResizeHandler)window.removeEventListener('resize',host.__legacyResizeHandler);
    host.__legacyResizeHandler=()=>{const table=host.querySelector('table');if(!table)return;for(const detail of table.querySelectorAll('.dtideLegacyDetailRow'))drawChart(detail,detail.previousElementSibling?.dataset.legacyCharacter,table)};
    window.addEventListener('resize',host.__legacyResizeHandler);
    if($('dtideMatrixTitle'))$('dtideMatrixTitle').textContent=ui('角色逐期高难出场率','Awakener High-Difficulty Appearance Rate by Period');
    if($('dtideStatus'))$('dtideStatus').textContent=ui('旧版融灾425出场率（来源：@却尘）','Legacy D-Zone 425 Appearance Rate (source: @却尘)');
    if($('dtideSummary'))$('dtideSummary').innerHTML=[[ui('数据来源','Source'),'却尘'],[ui('统计角色','Awakeners Counted'),names.length],[ui('统计期次','Periods Counted'),periods.length],[ui('指标','Metric'),ui('高难出场率','High-Difficulty Appearance Rate')]].map(([a,b])=>`<div class="dtideStat"><small>${a}</small><strong>${esc(b)}</strong></div>`).join('');
    if($('dtideCoverageWarn'))$('dtideCoverageWarn').innerHTML=zh()?`<div class="dtideNotice">旧版融灾425出场率数据来源：<a href="${esc(season.sourceUrl)}" target="_blank" rel="noopener noreferrer">在线文档</a>。<br><small>出场率计算：使用次数 ÷ 统计人数；命轮按每人 10 队折算，使用次数 ÷（总队伍数 ÷ 10）计算。</small></div>`:`<div class="dtideNotice">Legacy D-Zone 425 data source: <a href="${esc(season.sourceUrl)}" target="_blank" rel="noopener noreferrer">online document</a>.<br><small>Appearance rate = uses ÷ counted players. Wheel rate uses 10 teams per player: uses ÷ (total teams ÷ 10).</small></div>`;
    return true;
  }
  function renderMatrix(){
    if(aggregateActive()&&renderAggregateMatrix())return;
    if((season?.legacy||season?.legacyRates||legacyStructured)&&renderLegacyMatrix())return;
    const cap=selectedRankCap(),difficulty=$('dtideDifficulty')?.value||'all',ct=$('dtideClearType')?.value||'all',mode=$('dtideRateMode')?.value||'team',entity=$('dtideEntityType')?.value||'character';
    const analysis=currentAnalysis(),all=analysis.rows,waves=analysis.waves,groups=analysis.groups,host=$('dtideMatrix');if(!host)return;
    const legend=$('dtideRatioLegend');
    if(legend){if(entity==='creation'){legend.innerHTML='';legend.removeAttribute('aria-label')}else{const order=entity==='wheel'?wheelStackOrder:enlightOrder,labels=entity==='wheel'?(zh()?wheelStackZh:wheelStackEn):(zh()?enlightZh:enlightEn),colors=entity==='wheel'?wheelStackColors:enlightColors;legend.innerHTML=order.map(key=>`<span><i style="background:${colors[key]}"></i>${labels[key]}</span>`).join('');legend.setAttribute('aria-label',entity==='wheel'?ui('命轮叠位颜色图例','Wheel Stack Color Legend'):ui('启灵颜色图例','Enlighten Color Legend'))}}
    if(entity==='wheel'){
      const union=new Map();for(const [,g] of groups)for(const wheel of g.wheels||[]){const old=union.get(wheel.key);union.set(wheel.key,old?{...old,...wheel,image:wheel.image||old.image}:{...wheel})}
      const rows=[...union.values()].map(wheel=>{const stackCounts=new Map();for(const [,g] of groups){const hit=(g.wheels||[]).find(x=>x.key===wheel.key);for(const stack of hit?.stacks||[])stackCounts.set(stack.key,(stackCounts.get(stack.key)||0)+Number(stack.count||0))}return {...wheel,total:waves.reduce((sum,w)=>sum+((groups.get(w)?.wheels||[]).find(x=>x.key===wheel.key)?.count||0),0),stacks:wheelStackOrder.map(key=>({key,name:(zh()?wheelStackZh:wheelStackEn)[key],count:stackCounts.get(key)||0}))}});
      const sortKey=window.__dtideMatrixSort||'total',asc=window.__dtideMatrixAsc||false;rows.sort((a,b)=>{const av=sortKey==='total'?a.total:((groups.get(Number(sortKey))?.wheels||[]).find(x=>x.key===a.key)?.count||0),bv=sortKey==='total'?b.total:((groups.get(Number(sortKey))?.wheels||[]).find(x=>x.key===b.key)?.count||0),d=bv-av;return (asc?-d:d)||String(a.name||a.key).localeCompare(String(b.name||b.key),'zh-CN')});
      const waveHeatMax=new Map(waves.map(w=>[w,Math.max(0,...(groups.get(w)?.wheels||[]).map(x=>Number(x.teamRatePct)||0))]));
      const arrow=k=>k===sortKey?(asc?' ↑':' ↓'):' ↕',ratioBar=wheel=>{const total=wheel.stacks.reduce((sum,x)=>sum+x.count,0)||1;return `<div class="dtideRatioBar" title="${wheel.stacks.map(x=>`${(zh()?wheelStackZh:wheelStackEn)[x.key]} ${pct(x.count/total*100)}`).join(' · ')}">${wheel.stacks.filter(x=>x.count>0).map(x=>`<span style="width:${x.count/total*100}%;background:${wheelStackColors[x.key]}"></span>`).join('')}</div>`};if(!rows.length){host.innerHTML=`<div class="dtideEmpty">${ui('当前口径暂无命轮记录。','No Wheel records for the current scope.')}</div>`;return}
      host.innerHTML=`<table class="dtideTable"><thead><tr><th>${ui('命轮','Wheel')}</th><th>${ui('叠位比例','Stack Distribution')}</th>${waves.map(w=>`<th><button type="button" class="dtideSortHead" data-sort-key="${w}" title="${ui('点击切换升降序','Toggle ascending / descending')}">Wave ${w}${arrow(String(w))}</button></th>`).join('')}<th><button type="button" class="dtideSortHead" data-sort-key="total" title="${ui('点击切换升降序','Toggle ascending / descending')}">${ui('总出现','Total Appearances')}${arrow('total')}</button></th></tr></thead><tbody>${rows.map(wheel=>`<tr><td><div class="dtideChar">${wheel.image?`<img class="dtideGearIcon" src="${esc(localAsset(wheel.image,'wheel'))}" alt="" loading="lazy" onerror="this.hidden=true">`:''}<span>${esc(wheel.name||wheel.key)}</span></div></td><td>${ratioBar(wheel)}</td>${waves.map(w=>{const hit=(groups.get(w)?.wheels||[]).find(x=>x.key===wheel.key),rate=hit?.teamRatePct||0;return `<td class="dtideRate dtideHeat" style="${dtideHeatStyle(rate,waveHeatMax.get(w))}">${pct(rate)}</td>`}).join('')}<td>${wheel.total}</td></tr>`).join('')}</tbody></table>`;
      host.onclick=e=>{const btn=e.target.closest('[data-sort-key]');if(!btn)return;const key=String(btn.dataset.sortKey);if(window.__dtideMatrixSort===key)window.__dtideMatrixAsc=!window.__dtideMatrixAsc;else{window.__dtideMatrixSort=key;window.__dtideMatrixAsc=false}renderMatrix()};return;
    }
    if(entity==='creation'){
      const filterCreations=$('dtideCreationFilter')?.checked,creationGroup=(rows,waveNo)=>{const map=new Map();for(const {team} of rows){const seen=new Set();for(const item of team.creations||[]){const key=String(item.id??item.name??''),name=String(item.name||'').replace(/^"|"$/g,'').trim(),init=filterCreations?window.MorimensInitialRelics?.has(season?.seasonId,waveNo,name):false;if(!key||seen.has(key)||init===true||(filterCreations&&(/^(?:维度影像|Dimensional Image)(?:\s*[:：]|$)/i.test(name)||/^(?:Rusted Key|锈蚀钥匙)$/i.test(name))))continue;seen.add(key);const old=map.get(key)||{key,name:item.name||key,image:item.image||'',count:0};old.count++;if(!old.image&&item.image)old.image=item.image;map.set(key,old)}}const denom=rows.length||1;return [...map.values()].map(x=>({...x,teamRatePct:x.count/denom*100})).filter(x=>!filterCreations||(window.MorimensInitialRelics?.ready(season?.seasonId)?true:x.teamRatePct<100))},waveGroups=new Map(waves.map(w=>[w,creationGroup(all.filter(x=>Number(x.wave.wave)===w),w)])),union=new Map();
      for(const [,items]of waveGroups)for(const item of items){const old=union.get(item.key);union.set(item.key,old?{...old,...item,image:item.image||old.image}:{...item})}
      const rows=[...union.values()].map(item=>({...item,total:waves.reduce((sum,w)=>sum+(waveGroups.get(w)?.find(x=>x.key===item.key)?.count||0),0)})),sortKey=window.__dtideMatrixSort||'total',asc=window.__dtideMatrixAsc||false;
      rows.sort((a,b)=>{const av=sortKey==='total'?a.total:(waveGroups.get(Number(sortKey))?.find(x=>x.key===a.key)?.count||0),bv=sortKey==='total'?b.total:(waveGroups.get(Number(sortKey))?.find(x=>x.key===b.key)?.count||0),d=bv-av;return (asc?-d:d)||String(a.name||a.key).localeCompare(String(b.name||b.key),'zh-CN')});
      const waveHeatMax=new Map(waves.map(w=>[w,Math.max(0,...(waveGroups.get(w)||[]).map(x=>Number(x.teamRatePct)||0))])),arrow=k=>k===sortKey?(asc?' ↑':' ↓'):' ↕';
      if(!rows.length){host.innerHTML=`<div class="dtideEmpty">${ui('当前口径暂无造物记录。','No Creation records for the current scope.')}</div>`;return}
      host.innerHTML=`<table class="dtideTable"><thead><tr><th>${ui('造物','Creation')}</th>${waves.map(w=>`<th><button type="button" class="dtideSortHead" data-sort-key="${w}" title="${ui('点击切换升降序','Toggle ascending / descending')}">Wave ${w}${arrow(String(w))}</button></th>`).join('')}<th><button type="button" class="dtideSortHead" data-sort-key="total" title="${ui('点击切换升降序','Toggle ascending / descending')}">${ui('总出现','Total Appearances')}${arrow('total')}</button></th></tr></thead><tbody>${rows.map(item=>`<tr><td><div class="dtideChar">${item.image&&localAsset(item.image,'creation')?`<img class="dtideGearIcon" src="${esc(localAsset(item.image,'creation'))}" alt="" loading="lazy" onerror="this.hidden=true">`:''}<span>${esc(item.name)}</span></div></td>${waves.map(w=>{const hit=waveGroups.get(w)?.find(x=>x.key===item.key),rate=hit?.teamRatePct||0;return `<td class="dtideRate dtideHeat" style="${dtideHeatStyle(rate,waveHeatMax.get(w))}">${pct(rate)}</td>`}).join('')}<td>${item.total}</td></tr>`).join('')}</tbody></table>`;
      host.onclick=e=>{const btn=e.target.closest('[data-sort-key]');if(!btn)return;const key=String(btn.dataset.sortKey);if(window.__dtideMatrixSort===key)window.__dtideMatrixAsc=!window.__dtideMatrixAsc;else{window.__dtideMatrixSort=key;window.__dtideMatrixAsc=false}renderMatrix()};
      return;
    }
    const union=new Map();
    for(const [,g] of groups)for(const c of g.characters)union.set(c.key,c);
    for(const rec of currentSeasonRosterSupplements()){
      if(!awakeningMatchesFilters(rec))continue;
      const key=String(rec.id);
      if(union.has(key))continue;
      const info=characterInfo(rec.id,rec);
      union.set(key,{key,id:rec.id,ingameId:rec.ingameId,name:info.name||rec.name,image:info.image||'',count:0,borrowedCount:0,teamRatePct:0,assistRatePct:0,enlight:[]});
    }
    const sortKey=window.__dtideMatrixSort||'total',asc=window.__dtideMatrixAsc||false;
    const totals=new Map(analysis.group.characters.map(x=>[x.key,x]));const rows=[...union.values()].map(c=>{const t=totals.get(c.key);return {...c,borrowedCount:t?.borrowedCount||0,assistRatePct:t?.assistRatePct||0,total:waves.reduce((s,w)=>s+(groups.get(w)?.characters.find(x=>x.key===c.key)?.count||0),0)}});const assistHeatMax=seasonAssistHeatMax;
    rows.sort((a,b)=>{const av=sortKey==='total'?a.total:sortKey==='assist'?(a.assistRatePct||0):(groups.get(Number(sortKey))?.characters.find(x=>x.key===a.key)?.count||0),bv=sortKey==='total'?b.total:sortKey==='assist'?(b.assistRatePct||0):(groups.get(Number(sortKey))?.characters.find(x=>x.key===b.key)?.count||0),d=bv-av;return (asc?-d:d)||String(a.name||a.key).localeCompare(String(b.name||b.key),'zh-CN')});
    const arrow=k=>k===sortKey?(asc?' ↑':' ↓'):' ↕';if(!rows.length){host.innerHTML=`<div class="dtideEmpty">${ui('当前口径暂无记录。','No records for the current scope.')}</div>`;return}
    const enlightBar=c=>{if(Number(c.count||0)<=0)return `<div class="dtideEnlightBar" title="${ui('暂无出场记录','No appearance record')}"></div>`;let items=enlightOrder.map(key=>(Array.isArray(c.enlight)?c.enlight:[]).find(x=>(x.key||x.id)===key)).filter(x=>x&&Number(x.count)>0);if(!items.length)items=[{key:"unknown",name:ui('启灵数据缺失','Enlighten data unavailable'),count:c.count||1}];const total=items.reduce((s,x)=>s+Number(x.count||0),0)||1;return `<div class="dtideEnlightBar" title="${items.map(x=>`${(zh()?enlightZh:enlightEn)[x.key]||x.name||ui('未知','Unknown')} ${pct(Number(x.count||0)/total*100)}`).join(' · ')}">${items.map(x=>{const key=x.key||x.id||'unknown';return `<span style="width:${Number(x.count||0)/total*100}%;background:${enlightColors[key]||enlightColors.unknown}"></span>`}).join('')}</div>`};
    const characterEnlight=new Map();
    for(const [,g] of groups){for(const c of g.byCharacter||[]){const item=characterEnlight.get(c.key)||{count:0,enlight:new Map()};item.count+=c.appearances||0;for(const e of c.enlight||[]){const old=item.enlight.get(e.key)||{...e,count:0};old.count+=e.count||0;item.enlight.set(e.key,old)}characterEnlight.set(c.key,item)}}
    host.innerHTML=`<table class="dtideTable"><thead><tr><th>${ui('角色','Awakener')}</th>${waves.map(w=>`<th><button type="button" class="dtideSortHead" data-sort-key="${w}" title="${ui('点击切换升降序','Toggle ascending / descending')}">Wave ${w}${arrow(String(w))}</button></th>`).join('')}<th><button type="button" class="dtideSortHead" data-sort-key="assist" title="${ui('点击切换升降序','Toggle ascending / descending')}">${ui('助战使用率','Assist Usage Rate')}${arrow('assist')}</button></th><th><button type="button" class="dtideSortHead" data-sort-key="total" title="${ui('点击切换升降序','Toggle ascending / descending')}">${ui('总出现','Total Appearances')}${arrow('total')}</button></th></tr></thead><tbody>${rows.map(c=>{const ce=characterEnlight.get(c.key),info=characterInfo(c.id||c.ingameId||c.key,c);return `<tr><td><div class="dtideChar">${info.image?`<img src="${esc(info.image)}" alt="" onerror="this.hidden=true">`:''}<span>${esc(info.name||c.name)}</span>${enlightBar({...c,count:ce?.count||c.total,enlight:ce?[...ce.enlight.values()]:[]})}</div></td>${waves.map(w=>{const g=groups.get(w),hit=g?.characters.find(x=>x.key===c.key),rate=mode==='slot'?(hit?.slotRatePct||0):(hit?.teamRatePct||0);return `<td class="dtideRate">${pct(rate)}</td>`}).join('')}<td class="dtideRate dtideHeat" style="${dtideHeatStyle(c.assistRatePct||0,assistHeatMax)}">${pct(c.assistRatePct||0)}</td><td>${c.total}</td></tr>`}).join('')}</tbody></table>`;
    host.onclick=e=>{const btn=e.target.closest('[data-sort-key]');if(!btn)return;const key=String(btn.dataset.sortKey);if(window.__dtideMatrixSort===key)window.__dtideMatrixAsc=!window.__dtideMatrixAsc;else{window.__dtideMatrixSort=key;window.__dtideMatrixAsc=false}renderMatrix()};
  }
  function renderUsage(){
    if(aggregateActive()&&renderAggregateUsage())return;
    const host=$('dtideUsage');if(!host)return;
    const g=currentGroup(),mode=$('dtideRateMode')?.value||'team';
    host.innerHTML=g.characters.slice(0,18).map((c,i)=>{
      const info=characterInfo(c.id||c.ingameId||c.key),rate=mode==='slot'?(g.memberSlots?c.count/g.memberSlots*100:0):c.teamRatePct;
      return `<button class="dtideUsage" type="button" data-character-index="${i}" title="${ui('点击展开该角色的 Top5 队友、命轮和密契出场率','Open this Awakener’s Top 5 teammates, Wheels, and Covenants')}"><div class="dtideChar">${info.image?`<img src="${esc(info.image)}" alt="">`:''}<span><b>${esc(info.name||c.name)}</b><small>${zh()?`${c.count} 次 · 展开 Top5 队友 / 命轮 / 密契`:`${c.count} appearances · open Top 5 teammates / Wheels / Covenants`}</small></span></div><strong>${pct(rate)}</strong></button>`;
    }).join('')||`<div class="dtideEmpty">${ui('无角色统计。','No character statistics.')}</div>`;
  }
  function compareTable(columns,groups){
    const union=new Map();for(const g of groups)for(const c of g.characters)union.set(c.key,c);const rows=[...union.values()].map(c=>({...c,total:groups.reduce((s,g)=>s+(g.characters.find(x=>x.key===c.key)?.count||0),0)})).sort((a,b)=>b.total-a.total).slice(0,40);if(!rows.length)return `<div class="dtideEmpty">${ui('暂无记录。','No records.')}</div>`;return `<table class="dtideTable"><thead><tr><th>${ui('角色','Awakener')}</th>${columns.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(c=>{const info=characterInfo(c.id||c.ingameId||c.key);return `<tr><td>${esc(info.name||c.name)}</td>${groups.map(g=>{const hit=g.characters.find(x=>x.key===c.key);return `<td class="dtideRate">${pct(hit?.teamRatePct||0)}</td>`}).join('')}</tr>`}).join('')}</tbody></table>`}
  function renderComparisons(){return}
  function renderEquipment(){
    const g=currentGroup(),coverage=manifest.fieldCoverage||{},key=$('dtideEquipCharacter').value;
    if(!coverage.wheels&&!coverage.covenants){$('dtideEquipment').innerHTML=`<div class="dtideNotice">${ui('当前快照尚未由结构化 __data.json 重建；下一次同步后会自动启用命轮、密契与启灵统计。','This snapshot has not yet been rebuilt from structured __data.json. Wheel, Covenant, and Enlighten statistics will become available after the next synchronization.')}</div>`;return}
    const enlightLabels=zh()?enlightZh:enlightEn;
    const section=(title,arr,rateKey='teamRatePct',denom=ui('支队伍','teams'),isEnlight=false)=>{
      const items=isEnlight?[...(arr||[])].sort((a,b)=>enlightOrder.indexOf(b.key)-enlightOrder.indexOf(a.key)):(arr||[]);
      return `<h4 style="margin:10px 0 7px;font-size:12px">${title}</h4><div class="dtideUsageCards">${items.slice(0,24).map(x=>{const group=x.key||x.id||'unknown',color=enlightColors[group]||enlightColors.unknown;return `<div class="dtideUsage${isEnlight?' dtideEnlightItem':''}"${isEnlight?` style="--dtide-enlight-color:${color};--dtide-enlight-fill:${color}38"`:''}><div><b>${esc(isEnlight?(enlightLabels[group]||x.name||group):(x.name||x.key))}</b><small>${x.count} ${denom}</small></div><strong>${pct(x[rateKey])}</strong></div>`}).join('')||`<div class="dtideEmpty">${ui('暂无','None')}</div>`}</div>`;
    };
    if(!key){
      $('dtideEquipment').innerHTML=
        section(ui('启灵分组 · 角色槽位分布','Enlighten Group · Character Slot Distribution'),g.enlight,'teamRatePct',ui('次','times'),true)+
        section(ui('命轮 · 队伍采用率','Wheel · Team Adoption Rate'),g.wheels)+
        section(ui('密契套装 · 队伍采用率','Covenant Set · Team Adoption Rate'),g.covenants);
      return;
    }
    const row=g.byCharacter.find(x=>x.key===key);if(!row){$('dtideEquipment').innerHTML=`<div class="dtideEmpty">${ui('当前筛选下该角色没有记录。','No records for this Awakener under the current filters.')}</div>`;return}
    const info=characterInfo(row.id||row.ingameId||row.key),enlight=(row.enlight||[]).map(x=>`${enlightLabels[x.key]||x.name} ${x.count}`).join(' · ')||'—';
    $('dtideEquipment').innerHTML=`<div class="dtideGearSummary"><div><small>${ui('角色','Awakener')}</small><b>${esc(info.name||row.name)}</b></div><div><small>${ui('出现次数 / 等级','Appearances / Level')}</small><b>${row.appearances} · Lv.${row.level.min??'—'}–${row.level.max??'—'}</b></div><div><small>${ui('启灵分组','Enlighten Group')}</small><b>${esc(enlight)}</b></div></div>`
      +section(ui('最高出场率队友 Top 5','Top 5 Teammates by Appearance Rate'),row.teammates,'ratePct',ui('次同队','co-uses'))
      +section(ui('该角色启灵分组','Character Enlighten Groups'),row.enlight,'ratePct',ui('次','times'),true)
      +section(ui('该角色命轮采用率','Character Wheel Adoption Rate'),row.wheels,'ratePct',ui('次装备','equips'))
      +section(ui('该角色密契套装采用率','Character Covenant Adoption Rate'),row.covenants,'ratePct',ui('次采用','uses'));
  }
  function populateFilters(){
    const chars=new Map();for(const {team} of flattenTeams())for(const m of team.members||[]){
      const k=filterMemberKey(m);if(!k)continue;
      const sourceKey=String(memberKey(m)||''),info=characterInfo(m.skeydbId||m.ingameId||sourceKey,m),old=chars.get(k);
      if(!old)chars.set(k,{...info,fallback:m.canonicalName||m.name||sourceKey,sourceKey});else if(!old.image&&info.image)old.image=info.image;
    }
    for(const rec of currentSeasonRosterSupplements()){const k=filterMemberKey({skeydbId:rec.id,ingameId:rec.ingameId,name:rec.name});if(!k||chars.has(k))continue;const info=characterInfo(rec.id,rec);chars.set(k,{...info,fallback:rec.name||rec.id,sourceKey:rec.id})}
    const choices=[...chars.entries()].sort((a,b)=>(a[1].name||a[1].fallback).localeCompare(b[1].name||b[1].fallback,zh()?'zh-CN':'en')).map(([k,v])=>`<button type="button" class="dtideCharacterChoice" data-character-key="${esc(k)}" data-character-source="${esc(v.sourceKey||'')}" aria-pressed="false" title="${esc(v.name||v.fallback)}">${v.image?`<img src="${esc(v.image)}" alt="" loading="lazy" onerror="this.hidden=true">`:''}<span class="dtideCharacterChoiceName">${esc(v.name||v.fallback)}</span></button>`).join('');
    $('dtideCharacters').innerHTML=choices;$('dtideExcludeCharacters').innerHTML=choices;
    const scoreValues=[...new Set([...flattenTeams().map(({record})=>scoreOf(record)),...rankScoreByUid.values()].filter(Number.isFinite))].sort((a,b)=>b-a);
    const scoreRanges=zh()?[['500:525','500–525 分'],['450:495','450–495 分'],['400:445','400–445 分'],[':399','400（不含）以下']]:[['500:525','500–525 pts'],['450:495','450–495 pts'],['400:445','400–445 pts'],[':399','Below 400']];
    $('dtideTotalScore').innerHTML=`<option value="all">${ui('全部分数','All Scores')}</option>`+scoreRanges.map(([value,label])=>`<option value="${value}">${label}</option>`).join('')+scoreValues.map(score=>`<option value="${score}">${score} ${ui('分','pts')}</option>`).join('');
    const coverage=manifest.fieldCoverage||{};$('dtideProgression').disabled=!coverage.enlightenLevel;$('dtideWheel').disabled=!coverage.wheels;$('dtideCovenant').disabled=!coverage.covenants;
    const wheelNames=new Map(),covNames=new Map();for(const {team} of flattenTeams())for(const m of team.members||[]){for(const item of m.wheels||[])wheelNames.set(String(item.id??item.name),wheelName(item));for(const item of m.covenants||((m.covenant)?[m.covenant]:[]))covNames.set(String(item.id??item.name),covenantName(item))}
    $('dtideWheel').innerHTML=`<option value="">${ui('不限','Any')}</option>`+[...wheelNames].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),zh()?'zh-CN':'en')).map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('');
    $('dtideCovenant').innerHTML=`<option value="">${ui('不限','Any')}</option>`+[...covNames].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),zh()?'zh-CN':'en')).map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('');
    filtersReady=true;
  }

  function matchesFilters(row){
    const rankCap=selectedRankCap();if(!rankMatches(row.record,rankCap))return false;
    const difficulty=$('dtideDifficulty').value;if(difficulty!=='all'&&row.difficulty!==difficulty)return false;
    const wave=$('dtideSearchWave')?.value||'all';if(wave!=='all'&&Number(row.wave.wave)!==Number(wave))return false;
    if(!scoreMatches(row.record))return false;
    const ct=$('dtideClearType').value;if(ct!=='all'&&ct!==row.team.clearType)return false;
    const include=getSelectedValues('dtideCharacters'),exclude=getSelectedValues('dtideExcludeCharacters'),keys=row.team.members.map(filterMemberKey),mode=$('dtideCharacterMode').value;if(include.length&&!(mode==='all'?include.every(x=>keys.includes(x)):include.some(x=>keys.includes(x))))return false;if(exclude.some(x=>keys.includes(x)))return false;
    const realmRoleTargets=activeAwakenerMembers(row.team),targets=include.length?realmRoleTargets.filter(m=>include.includes(filterMemberKey(m))):realmRoleTargets;if(!targets.length)return false;
    const minLv=Number($('dtideLevelMin').value||0),maxLv=Number($('dtideLevelMax').value||0);if(minLv&&targets.some(m=>m.level==null||Number(m.level)<minLv))return false;if(maxLv&&targets.some(m=>m.level==null||Number(m.level)>maxLv))return false;
    const prog=$('dtideProgression').value;if(prog&&!targets.some(m=>enlightClass(m)===prog))return false;
    const borrowed=$('dtideBorrowed').value,hasBorrow=row.team.members.some(m=>m.borrowed);if(borrowed==='yes'&&!hasBorrow)return false;if(borrowed==='no'&&hasBorrow)return false;
    const wheel=$('dtideWheel').value,cov=$('dtideCovenant').value;if(wheel&&!targets.some(m=>(m.wheels||[]).some(x=>String(x.id??x.name)===wheel)))return false;if(cov&&!targets.some(m=>(m.covenants||((m.covenant)?[m.covenant]:[])).some(x=>String(x.id??x.name)===cov)))return false;
    const csmin=$('dtideCovenantScoreMin').value===''?null:Number($('dtideCovenantScoreMin').value),csmax=$('dtideCovenantScoreMax').value===''?null:Number($('dtideCovenantScoreMax').value);if(csmin!=null&&targets.some(m=>m.covenantScore==null||Number(m.covenantScore)<csmin))return false;if(csmax!=null&&targets.some(m=>m.covenantScore==null||Number(m.covenantScore)>csmax))return false;
    const smin=Number($('dtideScoreMin').value||0),rmax=Number($('dtideRankMax').value||0);if(smin&&(scoreOf(row.record)||0)<smin)return false;if(rmax&&!rankMatches(row.record,rmax))return false;return true;
  }
  function replayCodeOf(team){return String(team?.battleUuid||team?.battle_uuid||'').trim()}
  // lets the replay review show the recorded team detail (wheel stack, covenant set, enlightenment) for a leaderboard replay
  window.MorimensDtideTeamLookup=uuid=>{try{const id=String(uuid||'').toLowerCase(),hit=flattenTeams().find(x=>replayCodeOf(x.team).toLowerCase()===id);if(!hit)return null;
    return {record:hit.record,wave:hit.wave,team:hit.team,names:{wheel:wheelName,covenant:covenantName,character:m=>characterInfo(m.skeydbId||m.ingameId||memberKey(m),m)}}}catch{return null}};
  async function copyReplayCode(button){
    const code=String(button?.dataset?.replayCode||'').trim();if(!code)return;
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(code);
      else throw new Error('Clipboard API unavailable');
    }catch{
      const area=document.createElement('textarea');area.value=code;area.setAttribute('readonly','');area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();document.execCommand('copy');area.remove();
    }
    const before=button.textContent;button.textContent=ui('已复制录像回放','Replay Copied');button.classList.add('isCopied');
    setTimeout(()=>{if(button.isConnected){button.textContent=before;button.classList.remove('isCopied')}},1600);
  }
  function renderResults(){
    if(!$('dtideResults')||!$('dtidePager'))return;
    searchPerformed=true;
    const all=flattenTeams().filter(matchesFilters),limit=200,rows=all.slice(0,limit),enlightLabels=zh()?enlightZh:enlightEn;
    $('dtideResults').innerHTML=rows.map(({record,wave,team,difficulty})=>{
      const replay=replayCodeOf(team),diff=zh()?(difficultyZh[difficulty]||difficultyZh.unknown):(difficultyEn[difficulty]||difficultyEn.unknown);
      return `<article class="dtideResult"><div class="dtideResultHead"><b>#${esc(record.rank??'—')} ${esc(String(record.player??'').replace(/<\/?(?:#[^<>]{1,12}|color[^<>]{0,16})>/g,'').trim()||record.player)} · Wave ${wave.wave} · ${esc(diff)} · ${team.clearType==='extra'?'Extra Clear':'Clear'} · ${esc(scoreOf(record)??'—')} ${ui('分','pts')}</b><div class="dtideResultLinks"><a href="${esc(record.url)}" target="_blank" rel="noopener noreferrer">${ui('查看 Eremora 原记录','View original Eremora record')}</a>${replay?`<button type="button" class="dtideReplayCopy" data-replay-code="${esc(replay)}" title="${ui('复制 battleUuid，用于游戏内录像回放','Copy battleUuid for in-game replay')}">${ui('复制录像回放','Copy Replay')}</button>`:''}</div></div><div class="dtideMembers">${team.members.map(m=>{
        const info=characterInfo(m.skeydbId||m.ingameId||memberKey(m),m),wn=(m.wheels||[]).map(wheelName).filter(Boolean).join(' / '),cn=(m.covenants||((m.covenant)?[m.covenant]:[])).map(covenantName).filter(Boolean).join(' / '),ec=enlightClass(m);
        return `<div class="dtideMember">${info.image?`<img class="dtideMemberAvatar" src="${esc(info.image)}" alt="" loading="lazy">`:''}<b>${esc(info.name||m.canonicalName||m.name)}</b><small>Lv.${esc(m.level??'—')} · ${esc(enlightLabels[ec]||ec)}${m.covenantScore!=null?` · ${ui('密契评分','Covenant Rating')} ${esc(m.covenantScore)}`:''}</small>${wn?`<small class="dtideGear">${ui('命轮：','Wheels: ')}${esc(wn)}</small>`:''}${cn?`<small class="dtideGear">${ui('密契：','Covenants: ')}${esc(cn)}</small>`:''}${m.borrowed?`<small class="dtideBorrow">${ui('借用助战','Borrowed Assist')}</small>`:''}</div>`;
      }).join('')}</div></article>`;
    }).join('')||`<div class="dtideEmpty">${ui('没有符合这些条件的配队。','No teams match these filters.')}</div>`;
    $('dtidePager').textContent=zh()
      ?`匹配 ${all.length} 支队伍${all.length>limit?` · 当前显示前 ${limit} 支`:''}`
      :`${all.length} teams matched${all.length>limit?` · Showing first ${limit}`:''}`;
  }
  function renderSearchPrompt(){if(!$('dtideResults')||!$('dtidePager'))return;$('dtideResults').innerHTML='<div class="dtideEmpty">'+ui('设置筛选条件后点击“搜索配队”查看结果。','Set filters, then click “Search Teams” to view results.')+'</div>';$('dtidePager').textContent=''}
  function resetFilters(){for(const id of ['dtideLevelMin','dtideLevelMax','dtideCovenantScoreMin','dtideCovenantScoreMax','dtideScoreMin','dtideRankMax'])$(id).value='';for(const id of ['dtideProgression','dtideBorrowed','dtideWheel','dtideCovenant'])$(id).value='';document.querySelectorAll('.dtideCharacterChoice.isSelected').forEach(x=>{x.classList.remove('isSelected');x.setAttribute('aria-pressed','false')});document.querySelectorAll('.dtideFilterChip.isActive').forEach(x=>x.classList.remove('isActive'));$('dtideCharacterMode').value='all';$('dtideSearchWave').value='all';analysisCache=null;searchPerformed=false;renderSearchPrompt();scheduleRender()}
  function enlightenmentDetailBlock(arr){
    const items=[...(arr||[])].sort((a,b)=>enlightOrder.indexOf(a.key)-enlightOrder.indexOf(b.key)),labels=zh()?enlightZh:enlightEn;
    return '<h4>'+ui('详细启灵比例','Detailed Enlighten Distribution')+'</h4><div class="dtideUsageCards">'+
      (items.map(x=>{const key=x.key||'unknown',color=enlightColors[key]||enlightColors.unknown;return `<div class="dtideUsage dtideEnlightItem" style="--dtide-enlight-color:${color};--dtide-enlight-fill:${color}55"><div><b>${esc(labels[key]||x.name||ui('未知','Unknown'))}</b><small>${x.count} ${ui('次','times')}</small></div><strong>${pct(x.ratePct)}</strong></div>`}).join('')||'<div class="dtideEmpty">'+ui('暂无启灵数据','No Enlighten data')+'</div>')+
      '</div>';
  }
  function renderSeasonDate(){const el=$('dtideSeasonDate');if(!el)return;const id=String(season?.seasonId??$('dtideSeason')?.value??''),date=activeSeasonEntry?.periodShort||(id==='68'?'8.31–9.13':id==='69'?'9.14–9.28':'');const name=zh()?(activeSeasonEntry?.labelZh||`第 ${id} 期融灾`):(activeSeasonEntry?.labelEn||`Season ${id} D-Zone`);el.hidden=!date;el.textContent=date?`${name} · ${date}`:''}
  function renderSeasonResources(){const host=$('dtideSeasonResources');if(host){host.hidden=true;host.innerHTML=''}}
  function renderAll(){renderSeasonDate();renderSeasonResources();if(window.MorimensDtideRenderer==='legacy')return;renderSummary();renderMatrix();renderUsage();renderComparisons();if(aggregateActive()){if($('dtideResults'))$('dtideResults').innerHTML='<div class="dtideNotice">'+ui('该快照为官方 Top 2000 汇总，不提供逐 UID 配队搜索；不会回退使用 Bug前 记录。','This snapshot is the official Top 2,000 summary and does not expose per-UID team search; pre-bug records are not used as a fallback.')+'</div>';if($('dtidePager'))$('dtidePager').innerHTML=''}else if(filtersReady&&searchPerformed)renderResults();else if(filtersReady)renderSearchPrompt();$('dtideMatrix')?.removeAttribute('aria-busy')}
  window.addEventListener('morimens-initial-relics-ready',()=>{if(typeof scheduleRender==='function')scheduleRender()});
  function scheduleRender(){if(window.MorimensDtideRenderer==='legacy')return;cancelAnimationFrame(renderFrame);renderFrame=requestAnimationFrame(()=>{renderFrame=0;if(season&&filtersReady)renderAll()})}
  function relocalizeControls(){
    {const ranges={'500:525':['500–525 分','500–525 pts'],'450:495':['450–495 分','450–495 pts'],'400:445':['400–445 分','400–445 pts'],':399':['400（不含）以下','Below 400']};
      for(const o of $('dtideTotalScore')?.options||[]){const r=ranges[o.value];if(r)o.textContent=ui(r[0],r[1]);else if(/^\d+$/.test(o.value))o.textContent=o.value+' '+ui('分','pts')}}
    for(const option of $('dtideEquipCharacter')?.options||[]){if(!option.value)continue;option.textContent=characterInfo(option.value).name}
    for(const choice of document.querySelectorAll('.dtideCharacterChoice')){const info=characterInfo(choice.dataset.characterSource||choice.dataset.characterKey),label=choice.querySelector('.dtideCharacterChoiceName');if(label&&info.name&&info.name!=='未知')label.textContent=info.name;if(info.name&&info.name!=='未知')choice.title=info.name}
    const wheels=new Map(),covenants=new Map();for(const {team} of flattenTeams())for(const member of team.members||[]){for(const item of member.wheels||[])wheels.set(String(item.id??item.name),item);for(const item of member.covenants||((member.covenant)?[member.covenant]:[]))covenants.set(String(item.id??item.name),item)}
    for(const option of $('dtideWheel')?.options||[]){if(!option.value)continue;const item=wheels.get(option.value);if(item)option.textContent=wheelName(item)}
    for(const option of $('dtideCovenant')?.options||[]){if(!option.value)continue;const item=covenants.get(option.value);if(item)option.textContent=covenantName(item)}
    analysisCache=null;if(season)renderAll();
  }


  const communityDzoneMetaByUid=new Map();
  function communityDzoneContext(){
    const selectedSeasonId=Number(season?.seasonId??activeSeasonEntry?.sourceSeasonId??activeSeasonEntry?.seasonId??0)||0;
    const currentSeason=Number(manifest?.currentSeason||0)||0;
    const legacy=!!(activeSeasonEntry?.legacy||activeSeasonEntry?.coverageMode==='legacy-spreadsheet'||String(activeSeasonEntry?.seasonId)==='legacy-high-difficulty');
    const isCurrent=!activeSeasonEntry?.snapshotId&&!legacy&&selectedSeasonId===currentSeason;
    const communityVariant=String(activeSeasonEntry?.communityVariant||(selectedSeasonId===69?'prebug':'default'));
    const selectedTargetKey=String(activeSeasonEntry?.communityTargetKey??activeSeasonEntry?.snapshotId??selectedSeasonId);
    const officialUpdatedAt=season?.dataUpdatedAt||activeSeasonEntry?.dataUpdatedAt||(isCurrent?manifest?.usageIndex?.syncedAt:null)||null;
    const availableSeasons=(manifest?.availableSeasons||[]).filter(entry=>!(entry?.legacy||entry?.coverageMode==='legacy-spreadsheet'||String(entry?.seasonId)==='legacy-high-difficulty')).map(entry=>({
      seasonId:Number(entry.sourceSeasonId??entry.seasonId)||0,
      sourceSeasonId:Number(entry.sourceSeasonId??entry.seasonId)||0,
      targetKey:String(entry.communityTargetKey??entry.snapshotId??entry.seasonId),
      communityVariant:String(entry.communityVariant||((Number(entry.sourceSeasonId??entry.seasonId)===69&&!entry.snapshotId)?'prebug':'default')),
      labelZh:entry.labelZh||('第 '+entry.seasonId+' 期融灾'),
      labelEn:entry.labelEn||('Season '+entry.seasonId+' D-Zone'),
      periodShort:entry.periodShort||entry.period||'',
      dataPending:!!entry.dataPending
    })).filter(entry=>entry.seasonId>0);
    return {selectedSeasonId,currentSeason,legacy,isCurrent,communityVariant,selectedTargetKey,recordCount:Number(season?.recordCount||0),officialUpdatedAt,availableSeasons};
  }
  function communityTeamCount(record){return (record?.waves||[]).reduce((sum,w)=>sum+(w?.teams?.length||0),0)}
  function communityRecordScore(record){
    const score=Number(record?.score??record?.currentScore);
    return Number.isFinite(score)?score:null;
  }
  function communityRecordQuality(record){
    const waves=Array.isArray(record?.waves)?record.waves:[],byWave=new Map(),teams=[];
    for(const wave of waves){
      const id=Number(wave?.wave),rows=Array.isArray(wave?.teams)?wave.teams:[];
      if(id>=1&&id<=5&&rows.length){byWave.set(id,rows.length);for(const team of rows)teams.push({wave:id,team})}
    }
    const teamCount=teams.length,extraCount=teams.filter(x=>String(x.team?.clearType||'')==='extra').length;
    const baseCount=teams.filter(x=>String(x.team?.clearType||'')!=='extra').length;
    const score=communityRecordScore(record);
    const sourceCount=Number(record?.sourceTeamCount)||0;
    const sourceDist=Array.isArray(record?.sourceTeamDistribution)?record.sourceTeamDistribution.map(Number):[];
    const actualDist=[1,2,3,4,5].map(id=>byWave.get(id)||0);
    let reason='';
    if(byWave.size!==5||actualDist.some(n=>n<1))reason=ui('必须包含完整的 5 个 Zone。','All 5 Zones must be present.');
    else if(teams.some(x=>!Array.isArray(x.team?.members)||x.team.members.length!==4))reason=ui('每支队伍必须包含完整的 4 名角色。','Every team must contain all 4 members.');
    else if(sourceCount>0&&teamCount!==sourceCount)reason=ui(`标准化队伍数 ${teamCount} 与源数据 ${sourceCount} 不一致。`,`Normalized team count ${teamCount} does not match source count ${sourceCount}.`);
    else if(sourceDist.length===5&&sourceDist.some((n,i)=>n>0&&actualDist[i]!==n))reason=ui(`各 Zone 队伍分布与源数据不一致（${actualDist.join('/')}）。`,`Per-Zone team distribution does not match source data (${actualDist.join('/')}).`);

    return {ok:!reason,reason,score,teamCount,baseCount,extraCount,distribution:actualDist};
  }
  function communityZoneComplete(record){return communityRecordQuality(record).ok}
  function latestTimestamp(...values){
    const valid=values.map(value=>({value,ms:value?Date.parse(value):NaN})).filter(x=>Number.isFinite(x.ms)).sort((a,b)=>b.ms-a.ms);
    return valid[0]?.value||null;
  }
  function communityCandidateDecision(previous,record,submittedAt,officialUpdatedAt){
    const quality=communityRecordQuality(record);
    if(!quality.ok)return {ok:false,message:ui('更新失败：队伍数据不完整或与源数据不一致：','Update failed: team data is incomplete or inconsistent with the source payload: ')+quality.reason,quality};
    const previousCommunityAt=previous?.communityUpdate?.submittedAt||null;
    const currentUpdatedAt=latestTimestamp(previousCommunityAt,officialUpdatedAt);
    const submittedMs=submittedAt?Date.parse(submittedAt):NaN,currentMs=currentUpdatedAt?Date.parse(currentUpdatedAt):NaN;
    if(!Number.isFinite(submittedMs))return {ok:false,message:ui('更新失败：提交时间无效。','Update failed: submission timestamp is invalid.'),quality};
    if(Number.isFinite(currentMs)&&submittedMs<=currentMs)return {ok:false,message:ui(`更新失败：提交时间 ${submittedAt} 不晚于当前数据时间 ${currentUpdatedAt}。`,`Update failed: submission time ${submittedAt} is not newer than current data time ${currentUpdatedAt}.`),quality,currentUpdatedAt};
    const currentScore=communityRecordScore(previous);
    if(currentScore!=null&&quality.score!=null&&quality.score<currentScore)return {ok:false,message:ui(`更新失败：新分数 ${quality.score} 低于当前分数 ${currentScore}。`,`Update failed: new score ${quality.score} is lower than current score ${currentScore}.`),quality,currentScore,currentUpdatedAt};
    return {ok:true,quality,currentScore,currentUpdatedAt};
  }
  async function communityCurrentRecordState(uid,seasonId,communityVariant='default'){
    const wantedUid=String(uid??'').trim(),wantedSeason=Number(seasonId),wantedVariant=String(communityVariant||(wantedSeason===69?'prebug':'default'));
    const active=communityDzoneContext();
    if(wantedUid&&Number(active.selectedSeasonId)===wantedSeason&&String(active.communityVariant)===wantedVariant){
      const record=(season?.records||[]).find(row=>String(row?.uid??'').trim()===wantedUid)||null;
      return {record,officialUpdatedAt:active.officialUpdatedAt||null};
    }
    const entry=(manifest?.availableSeasons||[]).find(row=>{
      const sid=Number(row?.sourceSeasonId??row?.seasonId),variant=String(row?.communityVariant||((sid===69&&!row?.snapshotId)?'prebug':'default'));
      return sid===wantedSeason&&variant===wantedVariant&&!(row?.legacy||row?.coverageMode==='legacy-spreadsheet');
    });
    if(!entry)return {record:null,officialUpdatedAt:null};
    const loader=window.MorimensDtideDataLoader;if(!loader?.loadDataset)return {record:null,officialUpdatedAt:entry?.dataUpdatedAt||null};
    const isCurrent=!entry.snapshotId&&wantedSeason===Number(manifest?.currentSeason);
    const baseMeta=isCurrent&&manifest?.usageIndex?.path?manifest.usageIndex:entry;
    let base=null,overlay=null;
    try{base=await loader.loadDataset(baseMeta.path)}catch(error){console.warn('community validation base unavailable',error)}
    const overlayMeta=isCurrent&&manifest?.currentOverlay?.path&&Number(manifest.currentOverlay.seasonId)===wantedSeason
      ?manifest.currentOverlay
      :(entry.overlayPath?{path:entry.overlayPath,updatedAt:entry.overlayUpdatedAt||entry.dataUpdatedAt||null}:null);
    if(overlayMeta?.path)overlay=await loader.loadDataset(overlayMeta.path).catch(error=>{console.warn('community validation overlay unavailable',error);return null});
    const baseRecord=(base?.records||[]).find(row=>String(row?.uid??'').trim()===wantedUid)||null;
    const overlayRecord=(overlay?.records||[]).find(row=>String(row?.uid??'').trim()===wantedUid)||null;
    return {
      record:overlayRecord?inheritReplayMetadata(baseRecord,overlayRecord):baseRecord,
      officialUpdatedAt:overlayMeta?.updatedAt||overlay?.updatedAt||base?.dataUpdatedAt||entry?.dataUpdatedAt||(isCurrent?manifest?.usageIndex?.syncedAt:null)||null
    };
  }
  async function validateCommunityCandidate({record,submittedAt,seasonId,communityVariant,priorCommunity}={}){
    const state=await communityCurrentRecordState(record?.uid,seasonId??record?.seasonId,communityVariant);
    let previous=state.record;
    const priorRecord=priorCommunity?.record||null;
    if(priorRecord&&communityRecordQuality(priorRecord).ok){
      const priorAt=priorCommunity?.submittedAt||priorRecord?.communityUpdate?.submittedAt||null;
      const officialAt=state.officialUpdatedAt||null;
      if(!officialAt||!priorAt||Date.parse(priorAt)>Date.parse(officialAt)){
        previous={...priorRecord,communityUpdate:{...(priorRecord.communityUpdate||{}),submittedAt:priorAt}};
      }
    }
    return communityCandidateDecision(previous,record,submittedAt,state.officialUpdatedAt);
  }
  function communityVariantOf(item,record){
    const explicit=String(item?.communityVariant||item?.variant||record?.communityUpdate?.communityVariant||'').trim();
    if(explicit)return explicit;
    return Number(record?.seasonId||item?.seasonId)===69?'prebug':'default';
  }
  function mergeCommunityDzoneRecords(items){
    const ctx=communityDzoneContext();
    if(ctx.legacy||!ctx.selectedSeasonId||!season||!Array.isArray(items))return {applied:0,skipped:items?.length||0};
    const byUid=new Map(),anonymous=[];
    for(const record of season.records||[]){const uid=String(record?.uid??'').trim();if(uid)byUid.set(uid,record);else anonymous.push(record)}
    let applied=0,skipped=0;
    const officialMs=ctx.officialUpdatedAt?Date.parse(ctx.officialUpdatedAt):NaN;
    for(const item of items){
      const record=item?.record||item,uid=String(record?.uid??'').trim(),submittedAt=item?.submittedAt||record?.communityUpdate?.submittedAt||'';
      const itemVariant=communityVariantOf(item,record);
      if(!uid||Number(record?.seasonId)!==Number(ctx.selectedSeasonId)||itemVariant!==ctx.communityVariant){skipped++;continue}
      const previous=byUid.get(uid);
      const decision=communityCandidateDecision(previous,record,submittedAt,ctx.officialUpdatedAt);
      if(!decision.ok){console.warn('Skip D-Zone community update',uid,decision.message);skipped++;continue}
      const next=inheritReplayMetadata(previous,{...record,
        rank:previous?.rank??record?.rank??null,
        leaderboardScore:previous?.leaderboardScore??record?.leaderboardScore??null,
        communityUpdate:{submittedAt:submittedAt||null,submittedBy:String(item?.submittedBy||record?.communityUpdate?.submittedBy||'匿名'),source:'community-eremora-dzone',communityVariant:itemVariant,targetKey:String(item?.targetKey||ctx.selectedTargetKey)}
      });
      byUid.set(uid,next);communityDzoneMetaByUid.set(uid,next.communityUpdate);
      const effectiveScore=Number(next?.score??next?.currentScore);
      if(Number.isFinite(effectiveScore))rankScoreByUid.set(uid,effectiveScore);
      applied++;
    }
    if(!applied)return {applied:0,skipped};
    const effectiveRank=record=>{const mapped=rankByUid.get(String(record?.uid??'')),raw=Number(record?.rank);return Number.isFinite(mapped)?mapped:(Number.isFinite(raw)?raw:999999)};
    const records=[...byUid.values(),...anonymous].sort((a,b)=>effectiveRank(a)-effectiveRank(b)||Number(b?.score||0)-Number(a?.score||0));
    season={...season,records,recordCount:records.length,communityRecordCount:communityDzoneMetaByUid.size,communityUpdatedAt:[...communityDzoneMetaByUid.values()].map(x=>x?.submittedAt).filter(Boolean).sort().at(-1)||null};
    flatTeamsCache=null;analysisCache=null;seasonAssistHeatMax=fullSeasonAssistHeatMax();
    populateFilters();renderAll();
    const option=[...($('dtideSeason')?.options||[])].find(x=>String(x.value)===String(activeSeasonEntry?.snapshotId??ctx.selectedSeasonId));
    if(option){
      const name=zh()?(activeSeasonEntry?.labelZh||('第 '+ctx.selectedSeasonId+' 期融灾')):(activeSeasonEntry?.labelEn||('Season '+ctx.selectedSeasonId+' D-Zone'));
      option.textContent=zh()?(name+' · '+records.length+' 条 · 社区补充 '+communityDzoneMetaByUid.size+' UID'):(name+' · '+records.length+' records · '+communityDzoneMetaByUid.size+' community UID(s)');
    }
    return {applied,skipped,recordCount:records.length,communityRecordCount:communityDzoneMetaByUid.size};
  }
  function ensureCommunityDzoneImportScript(){
    if(window.MorimensDzoneImport||document.querySelector('script[data-morimens-dzone-import]'))return;
    window.MorimensDzoneImportEmbedded=true;
    const script=document.createElement('script');script.src='morimens-dzone-import.js?v=20261001.14';script.defer=true;script.dataset.morimensDzoneImport='true';document.head.appendChild(script);
  }
  window.MorimensDtideCommunity={getContext:communityDzoneContext,mergeRecords:mergeCommunityDzoneRecords,validateCandidate:validateCommunityCandidate,getRecordState:communityCurrentRecordState};

  // report images (newspaper-style special issue) linked under the Season 70 leaderboard
  const REPORTS={70:{title:['融灾第70期终榜特刊','Season 70 final report'],pages:[['第1版 · 总览','Page 1 · Overview'],['第2版 · 各禁区配队榜','Page 2 · Top teams by zone'],['第3版 · 数据之最与出场榜','Page 3 · Records & usage'],['第4版 · 小众数据','Page 4 · Niche data'],['第5版 · 启灵榜','Page 5 · Enlightenment'],['增刊 · 最终战','Extra · Final battle']],path:n=>`assets/morimens/reports/s70-page${n}.webp?v=20261026b`},71:{title:['融灾第71期终榜特刊','Season 71 final report'],pages:[['第1版 · 总览','Page 1 · Overview'],['第2版 · 各禁区配队榜','Page 2 · Top teams by zone'],['第3版 · 数据之最与出场榜','Page 3 · Records & usage'],['第4版 · 小众数据','Page 4 · Niche data'],['第5版 · 启灵榜','Page 5 · Enlightenment'],['第6版 · 与70期对比','Page 6 · vs Season 70'],['增刊 · 最终战','Extra · Final battle']],path:n=>`assets/morimens/reports/s71-page${n}.webp?v=20261026b`},73:{title:['融灾第73期终榜特刊','Season 73 final report'],pages:[['第1版 · 总览','Page 1 · Overview'],['第2版 · 各禁区配队榜','Page 2 · Top teams by zone'],['第3版 · 数据之最与出场榜','Page 3 · Records & usage'],['第4版 · 小众数据','Page 4 · Niche data'],['第5版 · 启灵榜','Page 5 · Enlightenment'],['第6版 · 与72期对比','Page 6 · vs Season 72'],['第7版 · 低配榜','Page 7 · Cheapest lineups']],path:n=>`assets/morimens/reports/s73-page${n}.webp?v=20261208a`},74:{title:['融灾第74期终榜特刊','Season 74 final report'],pages:[['第1版 · 总览','Page 1 · Overview'],['第2版 · 各禁区配队榜','Page 2 · Top teams by zone'],['第3版 · 数据之最与出场榜','Page 3 · Records & usage'],['第4版 · 小众数据','Page 4 · Niche data'],['第5版 · 启灵榜','Page 5 · Enlightenment'],['第6版 · 与73期对比','Page 6 · vs Season 73'],['第7版 · 低配榜','Page 7 · Cheapest lineups']],path:n=>`assets/morimens/reports/s74-page${n}.webp?v=20261208a`},75:{title:['融灾第75期终榜特刊','Season 75 final report'],pages:[['第1版 · 总览','Page 1 · Overview'],['第2版 · 各禁区配队榜','Page 2 · Top teams by zone'],['第3版 · 数据之最与出场榜','Page 3 · Records & usage'],['第4版 · 小众数据','Page 4 · Niche data'],['第5版 · 启灵榜','Page 5 · Enlightenment'],['第6版 · 与74期对比','Page 6 · vs Season 74'],['第7版 · 低配榜','Page 7 · Cheapest lineups']],path:n=>`assets/morimens/reports/s75-page${n}.webp?v=20261221a`},72:{title:['融灾第72期终榜特刊','Season 72 final report'],pages:[['第1版 · 总览','Page 1 · Overview'],['第2版 · 各禁区配队榜','Page 2 · Top teams by zone'],['第3版 · 数据之最与出场榜','Page 3 · Records & usage'],['第4版 · 小众数据','Page 4 · Niche data'],['第5版 · 启灵榜','Page 5 · Enlightenment'],['第6版 · 与71期对比','Page 6 · vs Season 71'],['增刊 · 最终战','Extra · Final battle']],path:n=>`assets/morimens/reports/s72-page${n}.webp?v=20261109a`}};
  function renderReports(){
    const host=$('dtideReports');if(!host)return;
    const id=Number(activeSeasonEntry?.snapshotId?null:activeSeasonEntry?.seasonId),cfg=REPORTS[id];
    if(!cfg){host.hidden=true;host.innerHTML='';return}
    host.hidden=false;
    host.innerHTML=`<h3>${ui(cfg.title[0],cfg.title[1])}</h3><div class="dtideReportLinks">${cfg.pages.map((pg,i)=>`<a class="dtideReportBtn" href="${cfg.path(i+1)}" target="_blank" rel="noopener noreferrer">📰 ${ui(pg[0],pg[1])} ↗</a>`).join('')}</div>`;
  }
  // “更新时间节点” follows the selected season's data update time (shown in UTC+8, the site's reference time)
  function renderUpdatedAt(){
    const el=$('dtideUpdatedAt');if(!el)return;
    const t=Date.parse(activeSeasonEntry?.dataUpdatedAt||'');
    if(!Number.isFinite(t)){el.hidden=true;return}
    const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).reduce((o,x)=>(o[x.type]=x.value,o),{});
    const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    el.hidden=false;
    el.textContent=zh()?`更新时间节点：${p.month}月${p.day}日 ${p.hour}:${p.minute}`:`Data updated: ${months[Number(p.month)-1]} ${p.day}, ${p.hour}:${p.minute}`;
  }
  async function loadSeason(id){
    const loadToken=++seasonLoadToken;
    cancelAnimationFrame(renderFrame);renderFrame=0;
    searchPerformed=false;
    filtersReady=false;
    communityDzoneMetaByUid.clear();
    $('dtideStatus').textContent=ui('正在载入期次…','Loading season…');
    const matrix=$('dtideMatrix');if(matrix){matrix.setAttribute('aria-busy','true');matrix.innerHTML='<div class="dtideEmpty">'+ui('正在载入并整理角色榜单…','Loading and organizing the character ranking…')+'</div>'}
    const entry=manifest.availableSeasons.find(x=>String(x.snapshotId??x.seasonId)===String(id));
    if(!entry)throw new Error(`Season ${id} snapshot unavailable`);
    activeSeasonEntry=entry;
    renderUpdatedAt();renderReports();
    const sourceSeasonId=Number(entry.sourceSeasonId??entry.seasonId);
    const isCurrent=!entry.snapshotId&&sourceSeasonId===Number(manifest.currentSeason);
    const current=isCurrent&&manifest.usageIndex?.path
      ?{path:manifest.usageIndex.path,statsPath:manifest.usageIndex.statsPath}
      :entry;
    const loader=window.MorimensDtideDataLoader;
    if(!loader?.loadDataset)throw new Error('D-Zone shared data loader unavailable');
    if(entry.aggregatePath){
      aggregateMeta=await loader.loadJson(entry.aggregatePath,{revision:entry.revision||entry.dataUpdatedAt||'69-postbug-top2000',fresh:true});
      if(loadToken!==seasonLoadToken)return;
      if(!aggregateMeta?.characters?.length)throw new Error('Season 69 post-bug aggregate summary is empty');
      rankByUid=new Map();rankScoreByUid=new Map();rankOverrideByUid=new Map();rankOverrideScope=0;
      season={seasonId:sourceSeasonId,snapshotId:entry.snapshotId,recordCount:Number(aggregateMeta.population||2000),records:[],aggregateOnly:true,dataUpdatedAt:entry.dataUpdatedAt||aggregateMeta?.source?.capturedAt||null};
      stats={seasonId:sourceSeasonId,recordCount:season.recordCount,maxRankAvailable:Number(aggregateMeta.population||2000),aggregateOnly:true};legacyStructured=null;flatTeamsCache=[];analysisCache=null;seasonAssistHeatMax=0;
      setAggregateControls(true);
      if($('dtideSearchWave'))$('dtideSearchWave').innerHTML='<option value="all">'+ui('官方 Top 2000 汇总','Official Top 2,000 Summary')+'</option>';
      if($('dtideCharacters'))$('dtideCharacters').innerHTML='';if($('dtideExcludeCharacters'))$('dtideExcludeCharacters').innerHTML='';
      if($('dtideTotalScore'))$('dtideTotalScore').innerHTML='<option value="all">'+ui('汇总未公开分数分层','Score split not published in summary')+'</option>';
      filtersReady=true;renderAll();if(matrix)matrix.removeAttribute('aria-busy');
      const seasonOption=[...($('dtideSeason')?.options||[])].find(option=>String(option.value)===String(id));if(seasonOption){const seasonName=zh()?(entry.labelZh||'第69期 · Bug后'):(entry.labelEn||'Season 69 · Post-bug');seasonOption.textContent=seasonName+' · Top '+Number(aggregateMeta.population||2000).toLocaleString()+' · '+ui('官方最终','Official Final')}
      window.dispatchEvent(new CustomEvent('morimens:dtide-season-loaded',{detail:communityDzoneContext()}));return;
    }
    aggregateMeta=null;setAggregateControls(false);
    const revision=current.revision||manifest.usageIndex?.revision||manifest.usageIndex?.syncedAt||manifest.analytics?.generatedAt||manifest.source?.syncedAt||'1';
    const archivedOverlay=entry.overlayPath?{
      seasonId:sourceSeasonId,
      scope:Number(entry.overlayScope)||0,
      path:entry.overlayPath,
      rankPath:entry.overlayRankPath||null,
      updatedAt:entry.overlayUpdatedAt||entry.dataUpdatedAt||null,
      revision:entry.overlayRevision||entry.overlayUpdatedAt||entry.dataUpdatedAt||revision
    }:null;
    const overlay=isCurrent&&manifest.currentOverlay?.path&&Number(manifest.currentOverlay.seasonId)===sourceSeasonId?manifest.currentOverlay:archivedOverlay;
    const overlayRevision=overlay?.revision||overlay?.updatedAt||revision;
    const rankPath=entry.legacy||entry.coverageMode==='legacy-spreadsheet'?null:(entry.rankPath||(isCurrent?(manifest.rankIndex?.path||`data/morimens/eremora/rank-index/${sourceSeasonId}.json`):`data/morimens/eremora/rank-index/${entry.snapshotId??entry.seasonId}.json`));
    const [loadedSeason,loadedStats,loadedRanks,loadedRankDoc,loadedLegacyStructured,loadedOverlay,loadedOverlayRanks,loadedOverlayRankDoc]=await Promise.all([
      loader.loadDataset(current.path),
      loader.loadJson(current.statsPath,{revision,fresh:true}),
      rankPath&&loader.loadRankMap?loader.loadRankMap(rankPath,{revision,fresh:true}).catch(error=>{console.warn('rank index unavailable',id,error);return new Map()}):Promise.resolve(new Map()),
      rankPath?loader.loadJson(rankPath,{revision,fresh:true}).catch(error=>{console.warn('rank score index unavailable',id,error);return null}):Promise.resolve(null),
      entry.legacy||entry.coverageMode==='legacy-spreadsheet'?loader.loadJson('data/morimens/eremora/legacy-structured.json',{revision:'legacy-structured-v7',fresh:true}).catch(error=>{console.warn('legacy structured data unavailable',error);return null}):Promise.resolve(null),
      overlay?.path?loader.loadDataset(overlay.path).catch(error=>{console.warn('current season Top500 delta unavailable',error);return null}):Promise.resolve(null),
      overlay?.rankPath&&loader.loadRankMap?loader.loadRankMap(overlay.rankPath,{revision:overlayRevision,fresh:true}).catch(error=>{console.warn('current season Top500 rank override unavailable',error);return new Map()}):Promise.resolve(new Map()),
      overlay?.rankPath?loader.loadJson(overlay.rankPath,{revision:overlayRevision,fresh:true}).catch(error=>{console.warn('current season Top500 score override unavailable',error);return null}):Promise.resolve(null)
    ]);
    if(loadToken!==seasonLoadToken)return;
    rankOverrideByUid=new Map(loadedOverlayRanks||[]);
    rankOverrideScope=Number(overlay?.scope)||0;
    const mergedRanks=new Map(loadedRanks||[]);
    for(const [uid,rank] of rankOverrideByUid)mergedRanks.set(String(uid),rank);
    rankByUid=mergedRanks;
    rankScoreByUid=new Map();
    for(const row of loadedRankDoc?.rows||[]){
      const uid=String(row?.uid??''),score=Number(row?.score);
      if(uid&&Number.isFinite(score))rankScoreByUid.set(uid,score);
    }
    for(const row of loadedOverlayRankDoc?.rows||[]){
      const uid=String(row?.uid??''),score=Number(row?.score);
      if(uid&&Number.isFinite(score))rankScoreByUid.set(uid,score);
    }
    if(loadedOverlay?.records?.length){
      const mergedRecords=new Map();let anonymousRecord=0;
      for(const record of loadedSeason?.records||[]){const uid=String(record?.uid??'');mergedRecords.set(uid||`__base_${anonymousRecord++}`,record)}
      for(const record of loadedOverlay.records){const uid=String(record?.uid??'');if(uid)mergedRecords.set(uid,inheritReplayMetadata(mergedRecords.get(uid),record))}
      const effectiveRank=record=>{const mapped=rankByUid.get(String(record?.uid??'')),raw=Number(record?.rank);return Number.isFinite(mapped)?mapped:(Number.isFinite(raw)?raw:999999)};
      const records=[...mergedRecords.values()].sort((a,b)=>effectiveRank(a)-effectiveRank(b));
      season={...loadedSeason,records,recordCount:records.length,deltaRecordCount:loadedOverlay.records.length,dataUpdatedAt:overlay?.updatedAt||loadedOverlay.updatedAt||null};
    }else season=loadedSeason;
if(isCurrent&&loadedRankDoc?.rows?.length){
  const currentRankRows=loadedRankDoc.rows;
  const currentRankUids=new Set(currentRankRows.map(row=>String(row?.uid??"")).filter(Boolean));
  const currentRecords=new Map();
  for(const record of season?.records||[]){
    const uid=String(record?.uid??record?.playerUid??record?.userId??"");
    if(uid&&currentRankUids.has(uid))currentRecords.set(uid,record);
  }
  let rankOnlyRecordCount=0;
  for(const row of currentRankRows){
    const uid=String(row?.uid??"");
    if(!uid||currentRecords.has(uid))continue;
    rankOnlyRecordCount++;
    const score=Number(row?.score)||0;
    currentRecords.set(uid,{rank:Number(row?.rank)||999999,player:String(row?.name||uid),uid,score,currentScore:score,url:String(row?.url||`https://eremora.com/u/${uid}/challenges/dzone/${sourceSeasonId}`),seasonId:Number(sourceSeasonId),waves:[],rankOnly:true,sourceTransport:"official rank index; team detail pending"});
  }
  const mergedCurrent=[...currentRecords.values()].sort((a,b)=>{
    const ua=String(a?.uid??a?.playerUid??a?.userId??"");
    const ub=String(b?.uid??b?.playerUid??b?.userId??"");
    return (rankByUid.get(ua)||Number(a?.rank)||999999)-(rankByUid.get(ub)||Number(b?.rank)||999999);
  });
  season={...season,records:mergedCurrent,recordCount:mergedCurrent.length,complete:rankOnlyRecordCount===0,rankOnlyRecordCount,detailCoverage:currentRankRows.length-rankOnlyRecordCount,expectedRankCount:currentRankRows.length,rankDetailsComplete:rankOnlyRecordCount===0};
  const noteId="morimensSeason71DetailCoverageNotice";
  let note=document.getElementById(noteId);
  // the panel is #morimensDtidePanel (there is no #dtide element); create the
  // banner lazily so the coverage note never silently disappears again
  const host=document.getElementById("morimensDtidePanel")||document.getElementById("dtide");
  if(!note&&host){note=document.createElement("div");note.id=noteId;note.className="calcBetaNotice";host.insertBefore(note,host.firstChild)}
  if(note){
    const en=localStorage.getItem("morimens.language")==="en";
    const sid=Number(sourceSeasonId)||71,rt=String(currentRankRows.length||2000),when=String(season?.dataUpdatedAt||"").match(/-(\d\d)-(\d\d)T/),dayZh=when?`${+when[1]}月${+when[2]}日`:"",dayEn=when?`${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+when[1]-1]} ${+when[2]}`:"";
    note.textContent=rankOnlyRecordCount>0?(en?`Season ${sid} ranking refreshed to ${dayEn}; detailed teams are available for ${season.detailCoverage}/${rt} ranked players. ${rankOnlyRecordCount} players are awaiting team-detail import.`:`第${sid}期排名已更新至${dayZh}；当前有 ${season.detailCoverage}/${rt} 名上榜玩家具备队伍详情，另有 ${rankOnlyRecordCount} 名玩家的队伍数据待导入。`):(en?`Season ${sid} ranking and team details are complete.`:`第${sid}期排名与队伍详情已完整同步。`);
  }
}
    const seasonOption=[...($('dtideSeason')?.options||[])].find(option=>String(option.value)===String(id));
    if(seasonOption&&Number.isFinite(Number(season?.recordCount))&&!(entry.legacy||entry.coverageMode==='legacy-spreadsheet'||String(entry.seasonId)==='legacy-high-difficulty')){
      const loadedRecordCount=Number(season.recordCount);
      entry.recordCount=loadedRecordCount;
      const seasonName=zh()?(entry.labelZh||`第 ${entry.seasonId} 期`):(entry.labelEn||`Season ${entry.seasonId}`);
      seasonOption.textContent=zh()?`${seasonName} · ${loadedRecordCount} 条${entry.complete?' · 完整':' · 部分'}`:`${seasonName} · ${loadedRecordCount} records${entry.complete?' · Complete':' · Partial'}`;
    }
    stats=loadedStats;
    legacyStructured=loadedLegacyStructured;
    flatTeamsCache=null;
    analysisCache=null;
    seasonAssistHeatMax=fullSeasonAssistHeatMax();
    const waves=[...new Set(flattenTeams().map(x=>Number(x.wave.wave)))].sort((a,b)=>a-b);
    $('dtideSearchWave').innerHTML='<option value="all">'+ui('全部波次','All Waves')+'</option>'+waves.map(w=>`<option value="${w}">Wave ${w}</option>`).join('');
    populateFilters();
    const identitySummary=identityNormalizationSummary();
    if(identitySummary.mergedAliases>0)console.info('D-Zone character identity aliases merged',identitySummary);
    renderAll();
    if(matrix)matrix.removeAttribute('aria-busy');
    window.dispatchEvent(new CustomEvent('morimens:dtide-season-loaded',{detail:communityDzoneContext()}));
  }
  function ensureDtidePanel(){
    const panel=document.getElementById('morimensDtidePanel');
    if(!panel||document.getElementById('dtideSeason'))return;
    panel.innerHTML=panelHtml();
    panel.querySelector('.dtideLeaderboardTabs')?.addEventListener('click',e=>{const tab=e.target.closest('[data-dtide-entity]');if(!tab)return;const field=$('dtideEntityType'),entity=tab.dataset.dtideEntity;if(!field)return;if(field.value!==entity){field.value=entity;window.__dtideMatrixSort='total';window.__dtideMatrixAsc=false;/* legacy 渲染器（morimens-dtide-usage.js）自己也监听 dtideEntityType 的 change。以前这里直接调本文件的老 renderMatrix，会把新版矩阵（排名升降箭头、助战使用率、命轮详情展开）整个覆盖掉，而且它每次都要重算 computeGroup（第75期实测卡 1.9 秒）。现在只发 change，让真正在用的渲染器去画。 */if(window.MorimensDtideRenderer==='legacy'){field.dispatchEvent(new Event('change',{bubbles:true}))}else{const title=$('dtideMatrixTitle'),host=$('dtideMatrix'),label=entity==='wheel'?ui('命轮','Wheel'):entity==='creation'?ui('造物','Creation'):ui('角色','Awakener');if(title)title.textContent=zh()?label+'逐波出场率':label+' Appearance Rate by Wave';if(host)host.setAttribute('aria-busy','true');renderMatrix();if(host)host.removeAttribute('aria-busy')}}window.MorimensDtideTabsSync?.();/* 扩展榜单（低配 / 近期排名 / 出场率 / 战斗）在 document 上的监听器比这个容器监听器晚执行，等它们退场完再对齐一次高亮 */setTimeout(()=>window.MorimensDtideTabsSync?.(),0);});
      }
  async function loadOnce(){
    ensureDtidePanel();
    ensureCommunityDzoneImportScript();
    if(manifest)return;
    try{
      if(window.MorimensEnsureTab)await window.MorimensEnsureTab('dtide');
      await waitMorimensData();
      for(const r of window.MorimensData?.db?.records||[]){awakenerMap.set(r.id,r);if(r.ingameId)awakenerMap.set(r.ingameId,r)}
      const response=await fetch('data/morimens/eremora/manifest.json',{cache:'no-store'});
      if(!response.ok)throw new Error(`manifest HTTP ${response.status}`);
      manifest=await response.json();
      const sel=$('dtideSeason');
      if(!sel)throw new Error(ui('期次选择器尚未挂载','Season selector is not mounted'));
      sel.innerHTML=(manifest.availableSeasons||[]).map(s=>{
        const legacy=s.legacy||s.coverageMode==='legacy-spreadsheet'||String(s.seasonId)==='legacy-high-difficulty';
        const custom=zh()?s.labelZh:s.labelEn;
        const label=legacy
          ?ui('旧版融灾425出场率（来源：@却尘）','Legacy D-Zone 425 Appearance Rate (source: @却尘)')
          :(custom?`${custom} · ${s.recordCount??0} ${zh()?'条':'records'}${s.complete?(zh()?' · 完整':' · Complete'):(zh()?' · 部分':' · Partial')}`:(zh()?`第 ${s.seasonId} 期 · ${s.recordCount??0} 条${s.complete?' · 完整':' · 部分'}`:`Season ${s.seasonId} · ${s.recordCount??0} records${s.complete?' · Complete':' · Partial'}`));
        return `<option value="${esc(String(s.snapshotId??s.seasonId))}">${label}</option>`;
      }).join('');
      if(!sel.options.length)throw new Error(ui('暂无融灾快照','No D-Zone snapshot is available'));
      sel.value=String(manifest.currentSeason&&manifest.availableSeasons.some(x=>!x.snapshotId&&x.seasonId===manifest.currentSeason)?manifest.currentSeason:(manifest.availableSeasons[0].snapshotId??manifest.availableSeasons[0].seasonId));
      await loadSeason(sel.value);
      sel.addEventListener('change',()=>{const requested=sel.value;loadSeason(requested).catch(error=>{if(sel.value===requested)showError(error)})});
      for(const id of ['dtideRankScope','dtideDifficulty','dtideTotalScore','dtideWave','dtideClearType','dtideRateMode','dtideSort','dtideCreationFilter'])$(id)?.addEventListener('change',scheduleRender);$('dtideEntityType')?.addEventListener('change',()=>{if(window.MorimensDtideRenderer==='legacy')return;cancelAnimationFrame(renderFrame);renderFrame=requestAnimationFrame(()=>{renderFrame=0;if(season&&filtersReady)renderMatrix()})});
      $('dtideEquipCharacter')?.addEventListener('change',renderEquipment);
      $('dtideSearch')?.addEventListener('click',renderResults);
      $('dtideReset')?.addEventListener('click',resetFilters);
      $('dtideUsage')?.addEventListener('click',e=>{
        const card=e.target.closest('[data-character-index]');if(!card)return;
        const row=currentGroup().characters[Number(card.dataset.characterIndex)];if(!row)return;
        document.querySelectorAll('.dtideInlineDetail').forEach(x=>x.remove());
        const block=(title,arr)=>'<h4>'+title+'</h4><div class="dtideUsageCards">'+((arr||[]).slice(0,5).map(x=>'<div class="dtideUsage"><div><b>'+esc(x.name||x.key)+'</b><small>'+x.count+' '+ui('次','times')+'</small></div><strong>'+pct(x.ratePct||x.teamRatePct)+'</strong></div>').join('')||'<div class="dtideEmpty">'+ui('暂无数据','No data')+'</div>')+'</div>';
        const detail=document.createElement('div');detail.className='dtideInlineDetail';
        detail.innerHTML=block(ui('Top5 队友出场率','Top 5 Teammate Appearance Rate'),row.teammates)+enlightenmentDetailBlock(row.enlight)+block(ui('命轮出场率','Wheel Appearance Rate'),row.wheels)+block(ui('密契出场率','Covenant Appearance Rate'),row.covenants);
        card.insertAdjacentElement('afterend',detail);card.setAttribute('aria-expanded','true');
      });
    }catch(e){showError(e)}
  }
  function showError(e){console.warn('D-Zone analytics failed',e);if($('dtideStatus'))$('dtideStatus').textContent=ui('融灾数据加载失败','Failed to load D-Zone data');if($('dtideResults'))$('dtideResults').innerHTML=`<div class="dtideNotice">${esc(e?.message||e)}</div>`}
  function boot(){
    injectStyle();setupTabs();
    document.addEventListener('click',e=>{
      const download=e.target.closest('#dtideTableDownload');
      if(download){
        downloadRenderedTable(download).catch(error=>{
          console.error('D-Zone table image export failed',error);
          alert((zh()?'图片生成失败：':'Image generation failed: ')+error.message);
        });
        return;
      }
      const replay=e.target.closest('.dtideReplayCopy');if(replay){copyReplayCode(replay);return}
      const choice=e.target.closest('.dtideCharacterChoice');if(choice){const selected=choice.classList.toggle('isSelected');choice.setAttribute('aria-pressed',String(selected));return}
      const chip=e.target.closest('.dtideFilterChip');if(!chip)return;
      chip.classList.toggle('isActive');analysisCache=null;if(filtersReady)scheduleRender();
    });
    // the roster buttons are built from the loaded season; if the name tables (SKeyDB / identity) arrive afterwards they would keep the English fallback names
    window.addEventListener('morimens-data-ready',()=>{try{if(!$('dtideCharacters')?.children.length)return;const inc=getSelectedValues('dtideCharacters'),exc=getSelectedValues('dtideExcludeCharacters');populateFilters();for(const [id,keys] of [['dtideCharacters',inc],['dtideExcludeCharacters',exc]])for(const b of $(id).querySelectorAll('.dtideCharacterChoice'))if(keys.includes(b.dataset.characterKey)){b.classList.add('isSelected');b.setAttribute('aria-pressed','true')}}catch(e){console.warn('roster refresh failed',e)}});
    window.addEventListener('morimens-language-change',()=>{
      commentsApp?.update?.({lang:zh()?'zh-CN':'en-US'});
      if($('morimensDtideTab')){
        $('morimensDtideTab').textContent=zh()?'融灾榜单':'D-Zone Leaderboard';if($('morimensZonesTab'))$('morimensZonesTab').textContent=zh()?'地图怪物总览':'Map & Monster Overview';if($('morimensTierTab'))$('morimensTierTab').textContent=zh()?'自定义T表':'Custom Tier List';
        if($('morimensAssistTab'))$('morimensAssistTab').textContent=ui('互助助战列表','Assist List');
        if($('morimensSummonTab'))$('morimensSummonTab').textContent=ui('卡池活动复刻日历','Banner & Rerun Calendar');
        renderNotice();
        if($('morimensChangelogPanel'))$('morimensChangelogPanel').innerHTML=changelogHtml();
        if($('morimensAboutPanel'))$('morimensAboutPanel').innerHTML=aboutHtml();
        if($('morimensLoveTab'))$('morimensLoveTab').textContent=zh()?'爱的节奏榜':'Love Rhythm';
        if($('morimensCommentsTab'))$('morimensCommentsTab').textContent=zh()?'留言板':'Guestbook';
        if($('morimensMainHardTab'))$('morimensMainHardTab').textContent=ui('主线困难榜单','Hard Main-story');
        if($('morimensCatlogTab'))$('morimensCatlogTab').textContent=ui('校猫日志',"Schoolcat's Notes");
        if($('morimensTab-xp')){const b=$('morimensTab-xp');if(b.firstChild&&b.firstChild.nodeType===3)b.firstChild.textContent=ui('XP排名鉴定','XP Rank Test');else b.textContent=ui('XP排名鉴定','XP Rank Test')}
        if($('morimensTab-growcalc'))$('morimensTab-growcalc').textContent=ui('培养计算器','Growth Calc');
      }
      relocalizeControls();renderUpdatedAt();renderReports();if(document.querySelector('#morimensModal:not([hidden]) #morimensAboutPanel:not([hidden])'))loadAboutSubmissionRecords();refreshTopActions();
      if(manifest){
        const sel=$('dtideSeason');
        if(sel)for(const option of sel.options){
          const entry=(manifest.availableSeasons||[]).find(x=>String(x.snapshotId??x.seasonId)===String(option.value));if(!entry)continue;
          const legacy=entry.legacy||entry.coverageMode==='legacy-spreadsheet'||String(entry.seasonId)==='legacy-high-difficulty';
          if(legacy)option.textContent=ui('旧版融灾425出场率（来源：@却尘）','Legacy D-Zone 425 Appearance Rate (source: @却尘)');
          else option.textContent=zh()?((entry.labelZh||entry.label||('第 '+entry.seasonId+' 期'))+' · '+(entry.recordCount??0)+' 条'+(entry.complete?' · 完整':' · 部分')):((entry.labelEn||('Season '+entry.seasonId))+' · '+(entry.recordCount??0)+' records'+(entry.complete?' · Complete':' · Partial'));
        }
        renderAll();
      }
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
