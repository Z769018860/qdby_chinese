/* 生成 XP 排名鉴定用的「出场率」数据（data/morimens/xp/usage.json）。
 *
 * 取自融灾出场率数据最新一期（data/morimens/eremora/usage/<期>-local-gzip/index.json），
 * 按 dtide-usage 的口径统计：同一支队伍里同一位唤醒体只计一次，
 * 出场率 = 含该唤醒体的队伍数 / 去重后的队伍总数。
 * 解码直接复用页面同款 morimens-dtide-loader.js（gzip-base64-chunked-v2）。
 *
 * 用法：node scripts/gen_morimens_xp_usage.mjs [期数]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SEASON = Number(process.argv[2]) || 75;
const DATASET = `data/morimens/eremora/usage/${SEASON}-local-gzip/index.json`;
const OUT = path.join(ROOT, "data/morimens/xp/usage.json");

globalThis.window = globalThis;
globalThis.document = { baseURI: "http://local/" };
globalThis.fetch = async (url) => {
  const u = new URL(url, "http://local/");
  const p = path.join(ROOT, decodeURIComponent(u.pathname));
  if (!fs.existsSync(p)) return { ok: false, status: 404, text: async () => "", json: async () => ({}) };
  const t = fs.readFileSync(p, "utf8");
  return { ok: true, status: 200, text: async () => t, json: async () => JSON.parse(t) };
};

new Function(fs.readFileSync(path.join(ROOT, "morimens-dtide-loader.js"), "utf8"))();
const ds = await globalThis.MorimensDtideDataLoader.loadDataset(DATASET);

const counts = new Map();
let teams = 0;
for (const rec of ds.records || []) {
  const seenTeams = new Set();
  for (const w of rec.waves || []) {
    for (const team of w.teams || []) {
      const ms = team.members || [];
      const key = [rec.uid || rec.rank, w.wave || "", team.clearType || "", team.difficulty || "",
        ms.map((m) => m.ingameId || m.name).sort().join(",")].join("|");
      if (seenTeams.has(key)) continue;
      seenTeams.add(key);
      teams++;
      const seen = new Set();
      for (const m of ms) {
        const k = m.ingameId || m.name;
        if (!k || seen.has(k)) continue;
        seen.add(k);
        const e = counts.get(k) || { ingameId: m.ingameId, name: m.canonicalName || m.name, count: 0 };
        e.count++;
        counts.set(k, e);
      }
    }
  }
}

// 用 skeydb 的 slug 作键（按英文名归一化匹配），失败时退回 ingameId
const sk = JSON.parse(fs.readFileSync(path.join(ROOT, "data/morimens/skeydb/awakeners.json"), "utf8")).records;
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const byName = new Map(sk.map((r) => [norm(r.name), r.slug]));
const rates = {};
const unmatched = [];
for (const e of [...counts.values()].sort((a, b) => b.count - a.count)) {
  const slug = byName.get(norm(e.name));
  if (!slug) { unmatched.push(e.name); continue; }
  rates[slug] = Math.round((e.count / teams) * 10000) / 100;
}

const out = {
  season: SEASON,
  teams,
  recordCount: (ds.records || []).length,
  source: DATASET,
  datasetGeneratedAt: ds.generatedAt || null,
  note: "出场率 = 含该唤醒体的队伍数 / 去重队伍总数；同一队伍同一角色只计一次（dtide-usage 口径）",
  rates,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n", "utf8");
console.log(`wrote ${path.relative(ROOT, OUT)}: season ${SEASON}, ${teams} teams, ${Object.keys(rates).length} awakeners` +
  (unmatched.length ? `, unmatched: ${unmatched.join(", ")}` : ""));
