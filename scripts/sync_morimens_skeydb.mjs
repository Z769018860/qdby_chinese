import {cp, mkdir, readFile, rm, stat, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';

const OWNER='dansa', REPO='SKeyDB', REF='main';
const API='https://api.github.com';
const RAW='https://raw.githubusercontent.com';
const SOURCE_ROOT=process.env.SKEYDB_SOURCE||'.skeydb';
const OUT_DATA='data/morimens/skeydb';
const OUT_ASSETS='assets/morimens';
const headers={'User-Agent':'qdby-chinese-skeydb-sync','Accept':'application/vnd.github+json'};
const EXPLICIT_ASSET_SLUGS={'24':'mason','jenkins':'jenkin'};

async function exists(file){try{await stat(file);return true}catch{return false}}
async function getJson(url){const r=await fetch(url,{headers});if(!r.ok)throw new Error(`${url}: HTTP ${r.status}`);return r.json()}
async function saveJson(file,data){await mkdir(path.dirname(file),{recursive:true});await writeFile(file,JSON.stringify(data,null,2)+'\n')}
async function readJson(file){return JSON.parse(await readFile(file,'utf8'))}
async function replaceDir(src,dst){await rm(dst,{recursive:true,force:true});await mkdir(path.dirname(dst),{recursive:true});await cp(src,dst,{recursive:true})}

function normalizeAssetSlug(value){
  const normalized=String(value||'').trim().toLowerCase();
  if(EXPLICIT_ASSET_SLUGS[normalized]) return EXPLICIT_ASSET_SLUGS[normalized];
  return normalized.replace(/['"]/g,'').replace(/[:\s]+/g,'-').replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');
}

const localPublic=path.join(SOURCE_ROOT,'src/data/public-v3');
const hasLocal=await exists(localPublic);
let commitSha='';
let catalog, skillCatalog, records=[];

if(hasLocal){
  try{commitSha=execFileSync('git',['-C',SOURCE_ROOT,'rev-parse','HEAD'],{encoding:'utf8'}).trim()}catch{}
  await replaceDir(localPublic,path.join(OUT_DATA,'public-v3'));
  catalog=await readJson(path.join(localPublic,'catalogs/awakeners.json'));
  skillCatalog=await readJson(path.join(localPublic,'catalogs/skills.json'));
  for(const item of catalog.records){records.push(await readJson(path.join(localPublic,`records/awakeners/${item.id}.json`)))}
  const assetDirs=['awk-portraits','awk-cards','wheels','relics','covenants'];
  for(const dir of assetDirs){
    const src=path.join(SOURCE_ROOT,'src/assets',dir);
    if(await exists(src)) await replaceDir(src,path.join(OUT_ASSETS,dir==='awk-portraits'?'portraits':dir==='awk-cards'?'cards':dir));
  }
  // key tokens ("posses"): only the small Icon / Badge art, not the full-size illustrations
  for(const sub of ['Icon','Badge']){
    const src=path.join(SOURCE_ROOT,'src/assets/posse',sub);
    if(await exists(src)) await replaceDir(src,path.join(OUT_ASSETS,'posse',sub));
  }
}else{
  const commit=await getJson(`${API}/repos/${OWNER}/${REPO}/commits/${REF}`);commitSha=commit.sha;
  catalog=await getJson(`${RAW}/${OWNER}/${REPO}/${REF}/src/data/public-v3/catalogs/awakeners.json`);
  skillCatalog=await getJson(`${RAW}/${OWNER}/${REPO}/${REF}/src/data/public-v3/catalogs/skills.json`);
  for(const item of catalog.records){records.push(await getJson(`${RAW}/${OWNER}/${REPO}/${REF}/src/data/public-v3/records/awakeners/${item.id}.json`))}
  console.warn('Local sparse SKeyDB checkout was not found; generated compact data only.');
}

const skillsByOwner=new Map();
for(const s of skillCatalog.records){if(!skillsByOwner.has(s.ownerAwakenerId))skillsByOwner.set(s.ownerAwakenerId,[]);skillsByOwner.get(s.ownerAwakenerId).push(s)}

function assetSlugFromRecord(rec){return normalizeAssetSlug(rec?.route?.slug||rec?.name||'')}
async function assetExists(kind,file){return exists(path.join(OUT_ASSETS,kind,file))}
const compact=[];
for(const rec of records){
  const slug=rec?.route?.slug||normalizeAssetSlug(rec.name);const assetSlug=assetSlugFromRecord(rec);const file=`${assetSlug}.webp`;
  const voiceLines=[...(rec.profile?.voiceLines?.daily||[]),...(rec.profile?.voiceLines?.battle||[]),...(rec.profile?.voiceLines?.traphase||[])];
  compact.push({
    id:rec.id,numericId:rec.numericId,ingameId:rec.ingameId,name:rec.name,slug,assetSlug,aliases:rec.aliases||[],
    realm:rec.realm,rarity:rec.rarity,type:rec.type,faction:rec.faction,releaseDate:rec.releaseDate,
    availabilityType:rec.availabilityType||'',lineupToken:rec.lineupToken||'',searchTags:rec.searchTags||[],primaryScalingBase:rec.primaryScalingBase,
    baseStatsLv1:rec.baseStatsLv1,substatsLv1:rec.substatsLv1,statScaling:rec.statScaling,substatScaling:rec.substatScaling,
    profile:{title:rec.profile?.title||rec.name,birthday:rec.profile?.birthday||'',voiceActor:rec.profile?.voiceActor||'',gender:rec.profile?.gender||rec.gender||'',height:rec.profile?.height||'',weight:rec.profile?.weight||'',gnosticIndex:rec.profile?.gnosticIndex||'',voiceLines},
    /* storySections / skills 前端从不读取（长文本占全文件一半，brotli 后约 140KB），不再写进紧凑快照；完整记录仍在 public-v3 */
    assets:{portrait:await assetExists('portraits',file)?`${OUT_ASSETS}/portraits/${file}`:null,card:await assetExists('cards',file)?`${OUT_ASSETS}/cards/${file}`:null}
  });
}

const source={repository:'dansa/SKeyDB',ref:REF,commit:commitSha,syncedAt:new Date().toISOString(),license:'CC-BY-NC-SA-4.0 for SKeyDB-original data; game-owned art/text excluded'};
await mkdir(path.dirname(`${OUT_DATA}/awakeners.json`),{recursive:true});
/* 紧凑单行输出：前端只解析，不需要缩进，省掉约 400KB 空白 */
await writeFile(`${OUT_DATA}/awakeners.json`,JSON.stringify({source,count:compact.length,records:compact})+'\n');
let publicManifest=null;
if(hasLocal){
  publicManifest=await readJson(path.join(localPublic,'manifest.json'));
  /* public-v3/manifest.json 里的 files 清单有 2200+ 条 sha256（约 115KB brotli），前端只读 scopes / indexes / metadata，
     部署时删掉并改成单行，省掉每次加载仓库索引时的一整块流量 */
  const deployed={...publicManifest};
  delete deployed.files;
  await writeFile(`${OUT_DATA}/public-v3/manifest.json`,JSON.stringify(deployed)+'\n');
}
const counts={awakeners:compact.length,portraits:0,cards:0,publicV3Records:publicManifest?.build?.recordCount||null};
for(const [key,dir] of [['portraits','portraits'],['cards','cards']]){
  try{const {readdir}=await import('node:fs/promises');counts[key]=(await readdir(path.join(OUT_ASSETS,dir))).filter(x=>x.endsWith('.webp')).length}catch{}
}
await saveJson(`${OUT_DATA}/manifest.json`,{
  source,counts,
  scopes:publicManifest?.scopes||null,
  paths:{compactAwakeners:`${OUT_DATA}/awakeners.json`,publicV3:hasLocal?`${OUT_DATA}/public-v3`:null,portraits:`${OUT_ASSETS}/portraits`,cards:`${OUT_ASSETS}/cards`,wheels:`${OUT_ASSETS}/wheels`,relics:`${OUT_ASSETS}/relics`,covenants:`${OUT_ASSETS}/covenants`}
});
const missing=compact.filter(x=>!x.assets.portrait||!x.assets.card).map(x=>({name:x.name,assetSlug:x.assetSlug,portrait:!!x.assets.portrait,card:!!x.assets.card}));
if(missing.length)console.warn('Missing SKeyDB character art mappings:',JSON.stringify(missing));
console.log(`Synced ${compact.length} awakeners; full public-v3=${hasLocal?'yes':'no'}; SKeyDB ${commitSha.slice(0,8)}.`);
