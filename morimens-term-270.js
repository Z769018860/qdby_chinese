/* 2.7.0 术语口径（技能文本层）
 *
 * 客户端 2.7.0 把技能文本里的几处说法改了，官方公告口径：
 *   激发            → 号令          （触腕指令的动词）
 *   次攻击 / 次伤害 → 次主动伤害    （按「主动伤害段数」判定，与结算口径对齐）
 *   造成的伤害提高  → 造成的最终伤害提高
 *   生命值最高的敌人 → 生命最高的敌人
 *
 * 这里只做两件事：
 *   1) normalize()：把旧表述统一成 2.7.0 表述（用于**显示**；不参与索引计算，
 *      所以可以安全地改变字符串长度）。
 *   2) TERMS / RULES：给解析层参考，解析侧仍然「新旧都认」（见
 *      morimens-calculator-formulas.js 里的双表述正则），不做字符串重写，
 *      避免长度变化破坏 token 偏移。
 */
(()=>{
  const TERMS=[
    {before:'激发',after:'号令',note:'触腕指令的动词统一改为「号令」'},
    {before:'次攻击',after:'次主动伤害',note:'伤害段数的表述改为「主动伤害」，与判定口径对齐'},
    {before:'造成的伤害提高',after:'造成的最终伤害提高',note:'明确为最终伤害乘区'},
    {before:'生命值最高的敌人',after:'生命最高的敌人',note:'官方技能文本的写法'}
  ];

  // 已经是这些伤害类型时不要再补「主动」
  const OTHER_DMG='主动|触腕|穿透|纯粹|固定|中毒|出血|侵蚀|反击|献祭|火焰|猩红';
  const NUM='(?:\\d+|[一二三四五六七八九十]+)';

  const RULES=[
    // 每受到 N 次攻击 / 每受到 N 次伤害 → 每受到 N 次主动伤害
    [new RegExp('每受到\\s*('+NUM+')\\s*次(攻击|伤害)(?!\\s*的)','g'),'每受到 $1 次主动伤害'],
    // 受到 N 次攻击 → 受到 N 次主动伤害
    [new RegExp('受到\\s*('+NUM+')\\s*次(攻击|伤害)','g'),'受到 $1 次主动伤害'],
    // 每 N 次伤害 → 每 N 次主动伤害（排除已带伤害类型的）
    [new RegExp('每\\s*('+NUM+')\\s*次(?!'+OTHER_DMG+')(伤害)','g'),'每 $1 次主动伤害'],
    // 造成 N 次攻击（的伤害）→ 造成 N 次主动伤害
    [new RegExp('造成\\s*('+NUM+')\\s*次攻击(?:的)?伤害?','g'),'造成 $1 次主动伤害'],
    // 受到攻击时 / 受到攻击后 → 受到主动伤害时 / 后
    [/受到攻击(时|后|，|,)/g,'受到主动伤害$1'],
    // 最终伤害乘区
    [/造成的伤害提高/g,'造成的最终伤害提高'],
    [/造成的伤害提升/g,'造成的最终伤害提升'],
    // 官方写法
    [/生命值最高的敌人/g,'生命最高的敌人'],
    // 触腕指令动词
    [/激发/g,'号令']
  ];

  // 幂等：第二次跑不会再把「每受到 1 次主动伤害」改写一遍。
  function normalize(value){
    let out=String(value==null?'':value);
    if(!out)return out;
    for(const [re,to] of RULES)out=out.replace(re,to);
    // 「每受到 1 次主动主动伤害」这类重复补词兜底
    out=out.replace(/主动主动伤害/g,'主动伤害');
    return out;
  }

  // 解析侧提示：这段文本是否在讲「按次结算的主动伤害」
  function isActiveInstanceText(value){
    const t=String(value==null?'':value);
    return /instances?\s+of\s+(?:Active\s+)?DMG|(?:Active\s+)?DMG\s+taken|\btake\s+Active\s+DMG|次主动伤害|次攻击/i.test(t);
  }

  const api={version:'2.7.0',terms:TERMS,normalize,isActiveInstanceText,OTHER_DMG};
  if(typeof window!=='undefined')window.MorimensTerm270=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
