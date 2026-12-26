// Build data/morimens/game/tier-pool.json: the image pool of the custom tier list
// (awakeners, wheels, creations, key tokens, covenants, avatars, monsters) with zh / en names and local image paths.
import {readFile, readdir, stat, writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';

const D='data/morimens';
const exists=async f=>{try{await stat(f);return true}catch{return false}};
const readJson=async f=>JSON.parse(await readFile(f,'utf8'));
const readJsonOr=async(f,d)=>{try{return await readJson(f)}catch{return d}};
const strip=s=>{s=String(s||'').trim();return /^".*"$/.test(s)?s.slice(1,-1):s};

const assetsIdx=await readJson(`${D}/skeydb/public-v3/indexes/assets.json`);
const assets=assetsIdx.assets||assetsIdx;
// "src/assets/relics/X.webp" -> "assets/morimens/relics/X.webp"
async function imageOf(assetId){
  const a=assets[assetId];if(!a)return '';
  for(const c of [a.availability?.path,...(a.availability?.candidates||[])]){
    if(!c)continue;
    const local=c.replace(/^src\/assets\//,'assets/morimens/').replace(/\.png$/,'.webp');
    if(await exists(local))return local;
  }
  return '';
}
async function fromCatalog(file,{zh={},tags}={}){
  const out=[];
  for(const r of (await readJson(`${D}/skeydb/public-v3/catalogs/${file}`)).records){
    const img=await imageOf(r.assets?.icon);
    if(!img)continue;
    out.push({id:r.id,en:strip(r.name),zh:zh[r.id]||zh[strip(r.name)]||'',img,...(tags?{t:tags(r)}:{})});
  }
  return out;
}

const huijiAw=(await readJsonOr(`${D}/huiji/zh-CN.json`,{})).bySkeydbId||{};
const huijiWh=(await readJsonOr(`${D}/huiji/wheels.zh-CN.json`,{})).bySkeydbId||{};
const trans=await readJsonOr(`${D}/game/dzone-translations.json`,{});
const gloc=(await readJsonOr(`${D}/game/dzone-localization.json`,{})).monsters||{};

// covenant names live in the leaderboard script
let covenantZh={};
try{
  const src=await readFile('morimens-dtide-usage.js','utf8');
  const m=/const covenantZh=(\{[\s\S]*?\});/.exec(src);
  if(m)covenantZh=new Function(`return ${m[1]}`)();
}catch{}

const kinds={};
// awakeners
const aw=[];
for(const r of (await readJson(`${D}/skeydb/awakeners.json`)).records){
  const img=`assets/morimens/portraits/${r.assetSlug}.webp`;
  if(!await exists(img))continue;
  aw.push({id:r.id,en:strip(r.name),zh:strip(huijiAw[r.id]?.name).replace(/^「|」$/g,''),img,t:[`type:${r.type}`,`realm:${r.realm}`]});
}
kinds.awakener=aw;
kinds.wheel=await fromCatalog('wheels.json',{zh:Object.fromEntries(Object.entries(huijiWh).map(([k,v])=>[k,v.name])),tags:r=>[`stat:${r.mainstatKey}`,`realm:${r.realm}`]});
// relics seen in the D-Zone leaderboards (recordStageData.relics of every ranked team, all seasons that have raw team data)
const nrm=v=>String(v||'').toLowerCase().replace(/\+/g,'').replace(/[^a-z0-9]/g,'');
const relicIdByName=new Map((await readJson(`${D}/skeydb/public-v3/catalogs/relics.json`)).records.map(r=>[nrm(r.name),r.id]));
const dzRelics=new Set();
const rawRoot=process.env.MORIMENS_DZONE_RAW_ROOT||'H:/morimens_work/archive/dzone-raw-teams';
for(const season of await readdir(`${D}/dzone`)){
  const dir=await exists(`${D}/dzone/${season}/raw-teams`)?`${D}/dzone/${season}/raw-teams`:`${rawRoot}/${season}`;
  if(!await exists(dir)||!await exists(`${D}/dzone/${season}/id-names.json`))continue;
  const names=(await readJson(`${D}/dzone/${season}/id-names.json`)).creation||{};
  for(const f of await readdir(dir)){
    if(!f.endsWith('.gz'))continue;
    for(const line of gunzipSync(await readFile(`${dir}/${f}`)).toString('utf8').split('\n')){
      if(!line)continue;
      for(const r of JSON.parse(line).response?.teamExtra?.recordStageData?.relics||[]){
        const id=relicIdByName.get(nrm(names[String(r.tid)]));if(id)dzRelics.add(id);
      }
    }
  }
}
// 官方中文补丁：dzone-translations.json 只覆盖了 D-Zone 榜上出现过的造物，Event / 时灵摆 /
// 维度灵摆 等 56 条一直是英文名。补丁由客户端 RelicConfig（2.7.0）逐条核对生成，
// 见 data/morimens/game/relic-zh-patch.json 的 _note / _source / _rule。
const relicPatch=(await readJsonOr(`${D}/game/relic-zh-patch.json`,{})).relics||{};
const relicZh={...(trans.relics||{}),...Object.fromEntries(Object.entries(relicPatch).map(([id,v])=>[id,v.zh]))};
kinds.relic=await fromCatalog('relics.json',{zh:relicZh,tags:r=>{
  const t=(r.categories||[]).map(c=>`src:${c}`);
  if(r.relicType==='Pendulum')t.push('src:PENDULUM');
  if(dzRelics.has(r.id)&&r.relicType!=='Dimensional Image')t.push('src:DZONE');
  return [...new Set(t)];
}});
// 客户端 2.7.x 补充造物（强化版 + / 受祝 / 负罪 / 异化 / 时灵摆·深渊秘宝 / 疾驰的欢愉专列 / 星辰篇 Pro / 活动造物…）：
// SKeyDB catalog 一条记录只有基础造物，补充数据见 scripts/build_tier_relic_extras.py 生成的 tier-relic-extras.json：
//   patch: 给已有条目补标签（26 件星辰篇首领战特殊造物 src:SPECIAL_ASTRAL、列车相机 src:RAIL + rail:*）
//   items: 追加独立条目（relic-0358 起，img 必须存在，避免图库空块）
const relicExtras=await readJsonOr(`${D}/game/tier-relic-extras.json`,{});
const relicExtraPatch=relicExtras.patch||{};
for(const it of kinds.relic){
  const p=relicExtraPatch[it.id];if(!p)continue;
  if(Array.isArray(p.t)&&p.t.length)it.t=[...new Set([...(it.t||[]),...p.t])];
  if(p.zh&&!it.zh)it.zh=p.zh;
}
const relicIds=new Set(kinds.relic.map(it=>it.id));
for(const it of (Array.isArray(relicExtras.items)?relicExtras.items:Object.values(relicExtras.items||{}))){
  if(!it||!it.id||relicIds.has(it.id)||!it.img||!await exists(it.img))continue;
  kinds.relic.push({id:it.id,en:strip(it.en),zh:strip(it.zh||it.en),img:it.img,t:Array.isArray(it.t)?it.t:[]});
  relicIds.add(it.id);
}
kinds.posse=await fromCatalog('posses.json',{tags:r=>[`realm:${r.realm}`]});
kinds.covenant=await fromCatalog('covenants.json',{zh:covenantZh});

// avatars
const avatars=[];
for(const f of (await readdir('assets/waline-avatars')).sort()){
  let m;
  if(m=/^160px-PlayerAvatar_(.+)\.png$/.exec(f))avatars.push({id:m[1],en:m[1].replace(/_/g,' '),zh:'',img:`assets/waline-avatars/${f}`});
  else if(m=/^160px-剧情角色-(.+?)头像\.png$/.exec(f))avatars.push({id:`story-${m[1]}`,en:m[1],zh:m[1],img:`assets/waline-avatars/${f}`});
  else if(m=/^PlayerAvatar_(.+)\.png$/.exec(f))avatars.push({id:'raw-'+m[1],en:m[1].replace(/_/g,' '),zh:'',img:`assets/waline-avatars/${f}`});
}
kinds.avatar=avatars;

// battle emojis (表情包): files assets/waline-emojis/morimens/Emoji_<CODE>_<LETTER>_<NN>.*; the acquisition method comes from
// data/morimens/game/emoji-sources.json ({sources:{"<file id>":"core|season|invite|..."}} exported from the wiki, see scripts/huiji_emoji_console.js)
const emojiSrc=(await readJsonOr(`${D}/game/emoji-sources.json`,{})).sources||{};
const emojis=[];
for(const f of (await readdir('assets/waline-emojis/morimens')).sort()){
  const m=/^(Emoji_(.+))\.(png|webp)$/.exec(f);if(!m)continue;
  const id=m[1],parts=m[2].split('_');
  const t=[];
  t.push(/^Myturn$/i.test(parts[0])?'cat:myturn':/^SY$/i.test(parts[0])?'cat:sy':'cat:char');
  if(emojiSrc[id])t.push('get:'+emojiSrc[id]);
  emojis.push({id,en:m[2].replace(/_/g,' '),zh:'',img:`assets/waline-emojis/morimens/${f}`,t});
}
kinds.emoji=emojis;

// monsters (deduplicated by art + name)
const idx=await readJson(`${D}/skeydb/dzone/index.json`);
const seen=new Set(),mons=[];
for(const [id,m] of Object.entries(idx.monsters)){
  const img=`assets/morimens/monster-preview/${m.a}.webp`;
  if(!m.a||!await exists(img))continue;
  const key=`${m.a}|${strip(m.n).toLowerCase()}`;
  if(seen.has(key))continue;seen.add(key);
  mons.push({id,en:strip(m.n),zh:strip(trans.skMonsters?.[id]?.zh||gloc[id]?.zh).replace(/^「|」$/g,''),img,t:[...((m.b||[]).length?m.b:['Normal']).map(b=>`rank:${b}`),...(m.c||[]).map(c=>`trait:${idx.characteristics?.[c]?.n}`)]});
}
kinds.monster=mons;

// names still missing a Chinese name: take them from the glossary (scripts/build_glossary.py: game table / composed names)
const gl=await readJsonOr(`${D}/game/glossary.json`,{entries:[]});
const glMap=new Map(gl.entries.filter(e=>e.zh).map(e=>[`${e.k}|${e.en.toLowerCase().replace(/[^a-z0-9]/g,'')}`,e.zh]));
for(const [kind,list] of Object.entries(kinds))for(const it of list)if(!it.zh){const z=glMap.get(`${kind}|${it.en.toLowerCase().replace(/[^a-z0-9]/g,'')}`);if(z)it.zh=z}
// hand-maintained zh names for the newest entries (scripts/data/zh_manual.json)
const zhManual=await readJsonOr('scripts/data/zh_manual.json',{});
for(const [kind,list] of Object.entries(kinds))for(const it of list)if(!it.zh&&zhManual[kind]?.[it.id])it.zh=zhManual[kind][it.id];
// key token names from the wiki list (scripts/data/posse_zh_wiki.json)
const posseWiki=await readJsonOr('scripts/data/posse_zh_wiki.json',{});
const posseKey=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const posseMap=new Map(Object.entries(posseWiki).filter(([k])=>!k.startsWith('_')).map(([k,v])=>[posseKey(k),v]));
for(const it of kinds.posse)if(!it.zh&&posseMap.has(posseKey(it.en)))it.zh=posseMap.get(posseKey(it.en));
await mkdir(`${D}/game`,{recursive:true});
await writeFile(`${D}/game/tier-pool.json`,JSON.stringify({version:1,generatedAt:new Date().toISOString(),kinds})+'\n');
console.log(Object.entries(kinds).map(([k,v])=>`${k}:${v.length}`).join(' '));
