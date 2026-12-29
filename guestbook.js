// 通用留言板挂载（Waline）：汉化站内联区与视频站弹窗共用同一套逻辑
export const WALINE_SERVER = 'https://morimens.qingdengbuyi.top/api/waline';

// 留言板评论实际存在旧 GitHub Pages 项目路径 /qdby_chinese（不是首页 /）。
// 以前靠 type=recent 猜最频繁的 path：融灾社区补充提交（/__morimens_dzone_submissions__）多起来后
// 会把留言板带偏到错误列表，而且每次还要多花约 2 秒 + 200KB。这里直接固定。
export const GUESTBOOK_PATH = '/qdby_chinese';

// 客户端改用仓库内 vendor/waline（@waline/client@3.17.0）：
//   · 3.18.0 起客户端要求评论分页响应必须带 totalPages，兼容层没返回就会抛
//     "Invalid comment response"，留言列表整块渲染不出来；3.17.0 不做这项校验。
//   · unpkg 在国内又慢又不稳（330KB 实测 11 秒），本地文件走站点自身缓存快得多。
const WALINE_CLIENT = new URL('./vendor/waline/waline.js?v=20261229.1', import.meta.url).href;
const WALINE_CSS = new URL('./vendor/waline/waline.css?v=20261229.1', import.meta.url).href;

export async function resolveGuestbookPath(){
  return GUESTBOOK_PATH;
}

function ensureWalineCss(){
  if(document.querySelector('link[data-waline-css]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = WALINE_CSS;
  link.dataset.walineCss = '1';
  document.head.appendChild(link);
}

/**
 * 把 Waline 挂到某个容器上
 * @param {object} opts
 * @param {string} opts.el         容器选择器或元素
 * @param {Element} [opts.fallbackEl] 失败时显示提示的元素
 * @returns {Promise<boolean>} 是否挂载成功
 */
export async function mountGuestbook({ el, fallbackEl } = {}){
  const root = typeof el === 'string' ? document.querySelector(el) : el;
  if(!root) return false;
  if(root.dataset.walineMounted === '1') return true;
  root.dataset.walineMounted = '1';

  const fail = (error) => {
    console.error('Waline load failed:', error);
    root.hidden = true;
    if(fallbackEl){
      fallbackEl.innerHTML = '留言板连接失败。（评论服务未响应）';
      fallbackEl.classList.add('warn');
      fallbackEl.hidden = false;
    }
  };

  ensureWalineCss();

  try{
    const [{ init }, { MORIMENS_EMOJI_PRESET }, guestbookPath] = await Promise.all([
      import(WALINE_CLIENT),
      import('./waline-morimens-emoji.js?v=20261229.1'),
      resolveGuestbookPath(),
    ]);
    // 结构 IMG 也可能被 lazysizes 之类处理过，这里只做最基础初始化
    init({
      el: root,
      serverURL: WALINE_SERVER,
      path: guestbookPath,
      lang: 'zh-CN',
      emoji: [MORIMENS_EMOJI_PRESET],
      meta: ['nick', 'mail', 'link'],
      requiredMeta: [],
      login: 'disable',
      wordLimit: 300,
      pageSize: 10,
      commentSorting: 'latest',
    });
    return true;
  }catch(error){
    root.dataset.walineMounted = '';
    fail(error);
    return false;
  }
}

/** 延后到浏览器空闲再挂载，给表格/卡片首屏让路 */
export function mountGuestbookWhenIdle(opts, timeout = 3000){
  if('requestIdleCallback' in window){
    requestIdleCallback(() => { mountGuestbook(opts); }, { timeout });
  }else{
    setTimeout(() => { mountGuestbook(opts); }, 1500);
  }
}

/** 滚动到留言板附近再挂载：首屏表格不用替留言客户端（约 112KB JS + 16KB 接口）买单 */
export function mountGuestbookWhenVisible(opts, rootMargin = '400px'){
  const target = typeof opts?.el === 'string' ? document.querySelector(opts.el) : opts?.el;
  if(!target || !('IntersectionObserver' in window)){ mountGuestbookWhenIdle(opts); return; }
  let done = false;
  const start = () => { if(done) return; done = true; io.disconnect(); mountGuestbook(opts); };
  const io = new IntersectionObserver(entries => { if(entries.some(e => e.isIntersecting)) start(); }, { rootMargin });
  io.observe(target);
}
