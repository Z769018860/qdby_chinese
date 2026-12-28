# -*- coding: utf-8 -*-
"""每日 0 点巡检：内容增量 → 网盘核验 → 自动补档 → 更新站点数据 → 全灭告警邮件

一次跑完五件事：
  1. 内容增量（scripts/daily_content.py）：新微博、新投稿。
  2. 核验 data/netdisk-links.json 里每一条网盘链接（百度/夸克/UC/123/蓝奏走接口，
     迅雷/城通/微云走无头浏览器——脚本会自己把浏览器拉起来，跑完再关掉）；
     顺带把「重新分享」出来的补档链接（data/netdisk-reshare.json）也验一遍，
     否则一个作品的原链全死了、补档却活着，会误报成「全灭」。
  3. 自动补档（scripts/netdisk/auto_reshare.py）：有失效链接的作品，
     去云端找同名资源重新建分享 → 核验 → 把新链接写回 netdisk-reshare.json，
     由网页的「网页补档」弹层直接给出（不再往视频评论区发评论）。
     紧接着两道迅雷补档：
       a) xunlei_backfill.py  迅雷云端**已有**同名文件 → 直接建分享（秒级）；
       b) xunlei_fetchfill.py 云端没有 → 从站上仍存活的链接把文件下回来
          → 传进迅雷 `/汉化补丁补档` → 建分享（慢，用 --fetch-minutes 限时，
          没跑完下一轮自动接着跑）。
     云端真没有的（全灭且补不回来）才留到最后告警。
     （旧行为：清理补档评论 scripts/netdisk/post_comments.py --prune-dead，
     已默认关闭，需要时显式加 --prune-comments。）
  4. 把结果写回台账，并重新生成站点用的 netdisk-status.json /
     netdisk-links.html / netdisk-autofill.json —— 也就是「更新到网站上」。
  5. 挑出「所有链接都失效、且自动补档也没救回来」的作品，发邮件告警
     （默认 769018860@qq.com）。

邮件怎么发（两种，优先 SMTP）：
  · SMTP：在 work/mail.json 里填 smtp_host / smtp_port / user / password / to
    （QQ 邮箱要用「授权码」当 password，不是登录密码），或用环境变量
    QD_SMTP_HOST / QD_SMTP_PORT / QD_SMTP_USER / QD_SMTP_PASS / QD_MAIL_TO。
  · 没配 SMTP 时：把告警写成 work/netdisk-alert.json 并以退出码 3 结束，
    交给定时任务里的 agent 用 Agent Mail 发（谁也发不了就留档，不影响站点更新）。

用法：
  python scripts/netdisk/daily_check.py                # 全量巡检 + 更新站点 + 发信
  python scripts/netdisk/daily_check.py --fast         # 跳过浏览器通道（快，迅雷等标待确认）
  python scripts/netdisk/daily_check.py --no-mail      # 只巡检，不发信
  python scripts/netdisk/daily_check.py --push         # 巡检完顺手 commit & push
  python scripts/netdisk/daily_check.py --push --sync-main  # 再顺手把 main 快进到同一提交
  python scripts/netdisk/daily_check.py --no-reshare  # 只巡检，不做自动补档
  python scripts/netdisk/daily_check.py --no-fetchfill  # 补档但不从原网盘下载/上传
  python scripts/netdisk/daily_check.py --test-mail    # 只测发信配置
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import smtplib
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from email.header import Header
from email.mime.text import MIMEText
from email.utils import formataddr, formatdate

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.environ.get('QD_REPO') or os.path.normpath(os.path.join(HERE, '..', '..'))
WORK = os.path.normpath(os.path.join(REPO, '..'))
sys.path.insert(0, HERE)
import refresh as R          # noqa: E402
import build_status as BS    # noqa: E402

LEDGER = os.path.join(REPO, 'data', 'netdisk-links.json')
RESHARE = os.path.join(REPO, 'data', 'netdisk-reshare.json')
ALERT = os.path.join(WORK, 'netdisk-alert.json')
MAILCFG = os.path.join(WORK, 'mail.json')
DEF_TO = '769018860@qq.com'
CDP_PORT = '9223'
PLAT_NAME = dict((k, n) for k, n, _ in R.PLATFORMS)

BROWSERS = [
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
]


# ---------------------------------------------------------------- 浏览器
class Headless:
    """迅雷/城通/微云是 SPA，纯接口判不了，只能渲染。这里自己起一个无头浏览器，
    这样定时任务不需要事先开着浏览器。"""

    def __init__(self, port=CDP_PORT):
        self.port = port
        self.proc = None
        self.tmp = None

    def __enter__(self):
        exe = next((p for p in BROWSERS if os.path.exists(p)), None) or \
              shutil.which('msedge') or shutil.which('google-chrome') or shutil.which('chrome')
        if not exe:
            return None
        # 端口可能被上一轮残留的无头浏览器占着（它只绑 [::1]，IPv4 探测会连不上），
        # 所以逐个端口重试：起得来就用，起不来换下一个。
        start = int(self.port)
        for port in range(start, start + 6):
            self.port = port
            self.tmp = tempfile.mkdtemp(prefix='qdchrome-')
            self.proc = subprocess.Popen(
                [exe, '--headless=new', f'--remote-debugging-port={self.port}',
                 f'--user-data-dir={self.tmp}', '--no-first-run', '--no-default-browser-check',
                 '--disable-gpu', '--disable-extensions', '--edge-skip-compat-layer-relaunch',
                 'about:blank'],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            for _ in range(20):
                try:
                    with urllib.request.urlopen(f'http://127.0.0.1:{self.port}/json/version',
                                                timeout=1) as r:
                        if r.status == 200:
                            return self
                except Exception:
                    time.sleep(0.5)
            self.close()
        return None

    def close(self):
        if self.proc:
            try:
                subprocess.run(['taskkill', '/T', '/F', '/PID', str(self.proc.pid)],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
            except Exception:
                pass
            try:
                self.proc.terminate()
                self.proc.wait(timeout=10)
            except Exception:
                try:
                    self.proc.kill()
                except Exception:
                    pass
            self.proc = None
        if self.tmp:
            shutil.rmtree(self.tmp, ignore_errors=True)
            self.tmp = None

    def __exit__(self, *a):
        self.close()


# ---------------------------------------------------------------- 巡检
def stamp(links, now):
    for L in links:
        st = L.get('status') or 'unknown'
        L['status_text'] = R.STATUS_LABEL.get(st, '待确认')
        # 沿用旧判定的链接不刷新 checked_at：反映的是真正判定那一次的时间
        if not L.get('skip_recheck'):
            L['checked_at'] = now


def reshare_links(rs):
    """把补档链接摊平成和台账一样的结构，一起验"""
    out = []
    for name, g in (rs.get('games') or {}).items():
        for plat, v in (g.get('links') or {}).items():
            url = (v or {}).get('url')
            if not url:
                continue
            out.append({'name': name, 'url': url, 'platform': plat, 'pwd': v.get('pwd') or '',
                        'share_id': R.share_id(url, plat),
                        'platform_name': PLAT_NAME.get(plat, plat),
                        'source': 'reshare', 'status': 'unknown', 'detail': '待核验',
                        'ref': v})
    return out


def check_all(links, fast=False, node='node'):
    """接口通道 + 浏览器通道；返回 Counter"""
    api = [L for L in links if L.get('platform') in R.API_CHECKERS]
    spa = [L for L in links if L.get('platform') in R.SPA_PLATFORMS]
    n_api = R.run_api_checks(api) if api else {}
    n_spa = {}
    if spa:
        if fast:
            for L in spa:
                L['status'], L['detail'] = 'unknown', '本次跳过浏览器核验'
        else:
            with Headless() as br:
                if br is None:
                    for L in spa:
                        L['status'], L['detail'] = 'unknown', '未找到可用浏览器'
                    print('      没有找到 Edge/Chrome，浏览器通道跳过')
                else:
                    # check_spa.mjs 从 CDP_PORT 环境变量取端口，端口被占时 Headless 会顺延，
                    # 必须把真实端口告诉它，否则它连旧端口、80 条全变待确认。
                    os.environ['CDP_PORT'] = str(br.port)
                    n_spa = R.run_spa_checks(spa, node_bin=node)
                    # 迅雷/城通偶尔一直停在「正在加载」，26 秒不够就判成待确认。
                    # 这类只重试一次，比把 9 条链接写成「待确认」干净得多。
                    retry = [L for L in spa if L.get('status') == 'unknown']
                    if retry:
                        print('      待确认 %d 条，重试一轮…' % len(retry))
                        R.run_spa_checks(retry, node_bin=node)
    return n_api, n_spa


def all_dead_list(games, rs_links, by_name_rs):
    """挑出「一条可用链接都没有」的作品

    一个作品常常同时在两三个盘，全死才算全灭；补档链接活着也不算全灭。
    只有「至少有一条明确失效、且没有任何一条有效」时才告警，
    免得 gdrive 这种本机访问不了的盘天天报。
    """
    out = []
    for g in games:
        links = [L for L in (g.get('links') or [])]
        extra = by_name_rs.get(g['name']) or []
        links = links + extra
        if not links:
            continue
        ok = [L for L in links if L.get('status') == 'ok']
        dead = [L for L in links if L.get('status') == 'dead']
        if ok or not dead:
            continue
        out.append({
            'name': g['name'],
            'bvid': g.get('bvid') or '',
            'bili_url': g.get('bili_url') or g.get('release_url') or '',
            'video_title': g.get('video_title') or '',
            'dead_platforms': sorted({L.get('platform_name') or L.get('platform') for L in dead}),
            'total': len(links),
            'detail': [{'platform': L.get('platform_name') or L.get('platform'),
                        'url': L.get('url'), 'why': L.get('detail') or ''} for L in dead],
        })
    return out


# ---------------------------------------------------------------- 邮件
def mail_cfg():
    cfg = {}
    if os.path.exists(MAILCFG):
        try:
            cfg.update(json.load(open(MAILCFG, encoding='utf-8')))
        except Exception as e:
            print('  ! mail.json 读不动：', e)
    env = {'smtp_host': 'QD_SMTP_HOST', 'smtp_port': 'QD_SMTP_PORT', 'user': 'QD_SMTP_USER',
           'password': 'QD_SMTP_PASS', 'to': 'QD_MAIL_TO'}
    for k, e in env.items():
        if os.environ.get(e):
            cfg[k] = os.environ[e]
    cfg.setdefault('smtp_host', '')
    cfg.setdefault('smtp_port', 465)
    cfg.setdefault('to', DEF_TO)
    return cfg


def compose(dead, now, backfill=None):
    day = now[:10]
    subj = '【青灯不弈汉化】%d 个作品的网盘已全部失效（%s）' % (len(dead), day)
    lines = ['巡检时间：%s' % now, '',
             '以下作品的网盘链接全部失效，需要重新补档：', '']
    for i, d in enumerate(dead, 1):
        lines.append('%d. 《%s》' % (i, d['name']))
        if d['video_title']:
            lines.append('   投稿：%s' % d['video_title'])
        if d['bili_url']:
            lines.append('   入口：%s' % d['bili_url'])
        lines.append('   失效盘：%s' % '、'.join(d['dead_platforms']))
        for x in d['detail'][:6]:
            lines.append('     - %s %s  %s' % (x['platform'], x['url'], x['why']))
        if d.get('auto'):
            lines.append('   自动补档：%s' % d['auto'])
        lines.append('')
    if backfill:
        lines += ['本轮补档：']
        rs_ = backfill.get('reshare') or {}
        if rs_.get('reshared'):
            lines.append('  · 重建分享：%s 条' % rs_['reshared'])
        xb_ = backfill.get('xunlei_cloud') or {}
        if xb_.get('ran'):
            lines.append('  · 迅雷云端已有文件、直接建分享：新建 %s 条（有效 %s）／云端没货 %s 个'
                         % (xb_.get('created', '?'), xb_.get('alive', '?'), xb_.get('nomatch', '?')))
        xf_ = backfill.get('xunlei_fetch') or {}
        if xf_.get('ran'):
            lines.append('  · 从原网盘取回后传迅雷：补上 %s 条（失败 %s／源不支持 %s／待挑 %s／未跑完 %s）'
                         % (xf_.get('done', 0), xf_.get('failed', 0), xf_.get('unsupported', 0),
                            xf_.get('need_pick', 0), xf_.get('timeout', 0)))
        pc_ = backfill.get('prune_comments') or {}
        if pc_.get('ran'):
            lines.append('  · 清理失效补档评论：删除 %s 条／重写 %s 条（仍有效保留 %s／失败 %s）'
                         % (pc_.get('deleted', 0), pc_.get('rewritten', 0),
                            pc_.get('kept', 0), pc_.get('failed', 0)))
        lines.append('')
    lines += ['——',
              '本信件由 scripts/netdisk/daily_check.py 每日 0 点自动发送。',
              '巡检时已经自动试过一轮：云端有同名资源就直接重建分享并把新链接放到网页补档里，',
              '只有云端确实没有（文件没上传过 / 名字对不上）才会出现在这封信里。',
              '手动补档：把文件放进网盘 → python scripts/netdisk/reshare.py index && plan && run',
              '→ 重跑 python scripts/netdisk/autofill.py 重新生成网页补档数据',
              '本地有补丁文件时，在 work/local-files.json 里登记路径，下次巡检会自己上传补档。']
    return subj, '\n'.join(lines)


def send_mail(subj, body, cfg):
    if not cfg.get('smtp_host') or not cfg.get('user') or not cfg.get('password'):
        return False, '未配置 SMTP（work/mail.json 或 QD_SMTP_* 环境变量）'
    msg = MIMEText(body, 'plain', 'utf-8')
    msg['Subject'] = Header(subj, 'utf-8')
    msg['From'] = formataddr((str(Header('青灯不弈汉化 · 巡检', 'utf-8')), cfg['user']))
    msg['To'] = cfg['to']
    msg['Date'] = formatdate(localtime=True)
    port = int(cfg.get('smtp_port') or 465)
    try:
        if port == 465:
            s = smtplib.SMTP_SSL(cfg['smtp_host'], port, timeout=30)
        else:
            s = smtplib.SMTP(cfg['smtp_host'], port, timeout=30)
            s.starttls()
        with s:
            s.login(cfg['user'], cfg['password'])
            s.sendmail(cfg['user'], [x.strip() for x in str(cfg['to']).split(',') if x.strip()],
                       msg.as_string())
        return True, '已发送到 %s' % cfg['to']
    except Exception as e:
        return False, '%s: %s' % (type(e).__name__, str(e)[:120])


# ---------------------------------------------------------------- 站点
def content_sync(full=False):
    """微博（repo）与投稿（视频）的每日增量：交给 scripts/daily_content.py

    内容侧与网盘侧的数据源完全不同，但都挂在这一次 0 点任务里——
    新微博、新投稿第二天就能在站上看到，不用等人工跑全量。
    失败不影响网盘部分的巡检与站点更新。"""
    script = os.path.join(REPO, 'scripts', 'daily_content.py')
    if not os.path.exists(script):
        print('  ! 没找到 scripts/daily_content.py，跳过内容同步')
        return
    cmd = [sys.executable, script] + (['--full'] if full else [])
    try:
        r = subprocess.run(cmd, cwd=REPO, timeout=1200, capture_output=True, text=True,
                           encoding='utf-8', errors='replace')
        tail = (r.stdout or '').strip().splitlines()[-8:]
        for line in tail:
            print('  ' + line)
        if r.returncode != 0:
            print('  ! 内容同步有步骤失败（见上），站点其余部分照常更新')
    except subprocess.TimeoutExpired:
        print('  ! 内容同步超时（20 分钟），跳过')


def refresh_site(games, now):
    """台账 → 站点数据：links.json / links.md / links.html / status.json / autofill.json"""
    R.write_outputs(games, checked=True)
    BS.main()
    if not os.environ.get('QD_SKIP_AUTOFILL'):
        try:
            subprocess.run([sys.executable, os.path.join(HERE, 'autofill.py')],
                           cwd=REPO, check=False)
        except Exception as e:
            print('  ! autofill 失败：', e)


def auto_reshare(now, report_path=None):
    """对「有问题的资源」自动补档：云端找同名资源重新建分享 → 核验 → 发评论

    单独的脚本，和 content_sync 一样：失败只影响自己，后面的站点更新照常走。
    返回报告 dict（可能为空）。"""
    script = os.path.join(REPO, 'scripts', 'netdisk', 'auto_reshare.py')
    if not os.path.exists(script):
        print('  ! 没找到 scripts/netdisk/auto_reshare.py，跳过自动补档')
        return {}
    try:
        r = subprocess.run([sys.executable, script], cwd=REPO, timeout=3600,
                           capture_output=True, text=True, encoding='utf-8', errors='replace')
        for line in (r.stdout or '').strip().splitlines():
            print('  ' + line)
        if r.returncode != 0 and r.stderr:
            print('  ! ' + r.stderr.strip().splitlines()[-1][:160])
    except subprocess.TimeoutExpired:
        print('  ! 自动补档超时（60 分钟），跳过')
        return {}
    p = report_path or os.path.join(WORK, 'auto-reshare-report.json')
    if os.path.exists(p):
        try:
            return json.load(open(p, encoding='utf-8'))
        except Exception:
            pass
    return {}


def xunlei_backfill(now):
    """给「压根没有迅雷链接」的作品补一条：云端有同名文件就建分享

    和 auto_reshare 互补——那边补「失效」，这边补「缺失」。
    迅雷登录态缺失时安静跳过，不影响巡检其余步骤。"""
    script = os.path.join(REPO, 'scripts', 'netdisk', 'xunlei_backfill.py')
    if not os.path.exists(script):
        return {}
    try:
        if HERE not in sys.path:
            sys.path.insert(0, HERE)
        import xunlei as XL
        if XL.session() is None:
            print('  迅雷未登录，跳过「补缺失的迅雷链接」'
                  '（扫码：python scripts/netdisk/xunlei_login.py）')
            return {}
    except Exception as e:
        print('  ! 迅雷模块不可用：%s' % str(e)[:120])
        return {}
    try:
        r = subprocess.run([sys.executable, script], cwd=REPO, timeout=1800,
                           capture_output=True, text=True, encoding='utf-8', errors='replace')
        for line in (r.stdout or '').strip().splitlines():
            print('  ' + line)
        if r.returncode != 0 and r.stderr:
            print('  ! ' + r.stderr.strip().splitlines()[-1][:160])
    except subprocess.TimeoutExpired:
        print('  ! 迅雷补链接超时（30 分钟），跳过')
        return {}
    out = r.stdout or ''
    # 脚本结尾那行：完成：新建 3 条（有效 3），云端没货 12 个
    m = re.search(r'完成：新建 (\d+) 条（有效 (\d+)），云端没货 (\d+) 个', out)
    res = {'ran': True}
    if m:
        res.update({'created': int(m.group(1)), 'alive': int(m.group(2)),
                    'nomatch': int(m.group(3))})
        print('  迅雷云端补链接：新建 %d 条（有效 %d）／云端没货 %d 个'
              % (res['created'], res['alive'], res['nomatch']))
    return res


def xunlei_fetchfill(now, minutes=90, limit=0):
    """站上还有存活链接、但迅雷云端没有文件的：下载回来 → 传迅雷 → 建分享

    和 xunlei_backfill 的分工：那边直接用迅雷云端**已有**的文件建分享（秒级），
    这边兜不住的才去原网盘把文件拖回来（可能要下几百 MB）。所以放在最后跑，
    并且用 --minutes / --limit 兜住时长，没跑完的下一轮接着来（脚本自己会跳过已完成的）。"""
    script = os.path.join(REPO, 'scripts', 'netdisk', 'xunlei_fetchfill.py')
    if not os.path.exists(script):
        return {}
    try:
        if HERE not in sys.path:
            sys.path.insert(0, HERE)
        import xunlei as XL
        if XL.session() is None:
            print('  迅雷未登录，跳过「从原网盘取回再上传」'
                  '（扫码：python scripts/netdisk/xunlei_weblogin.py）')
            return {}
    except Exception as e:
        print('  ! 迅雷模块不可用：%s' % str(e)[:120])
        return {}
    cmd = [sys.executable, script, '--minutes', str(minutes)]
    if limit:
        cmd += ['--limit', str(limit)]
    try:
        r = subprocess.run(cmd, cwd=REPO, timeout=max(minutes * 60 + 600, 1800),
                           capture_output=True, text=True, encoding='utf-8', errors='replace')
        for line in (r.stdout or '').strip().splitlines():
            print('  ' + line)
        if r.returncode != 0 and r.stderr:
            print('  ! ' + r.stderr.strip().splitlines()[-1][:160])
    except subprocess.TimeoutExpired:
        print('  ! 取回补档超时，跳过（下一轮会接着跑）')
        return {}
    out = r.stdout or ''
    stat = {}
    m = re.search(r'汇总：补上 (\d+) ／ 失败 (\d+) ／ 源不支持 (\d+) ／ 待挑 (\d+) ／ 无源 (\d+) ／ 超时跳过 (\d+)', out)
    if m:
        stat = dict(zip(('done', 'failed', 'unsupported', 'need_pick', 'no_source', 'timeout'),
                        (int(x) for x in m.groups())))
        print('  迅雷取回补档：补上 %d ／ 失败 %d ／ 源不支持 %d ／ 待挑 %d ／ 无源 %d ／ 未跑完 %d'
              % (stat['done'], stat['failed'], stat['unsupported'], stat['need_pick'],
                 stat['no_source'], stat['timeout']))
    return {'ran': True, **stat}


def prune_comments(now, limit=30):
    """清理已经失效的补档评论

    补档评论里写的链接自己也会死（分享被取消 / 被判违规），或者被新补出来的
    链接取代。这种评论留在置顶下面只会把人引到「来晚啦」，所以每轮巡检都收拾一次：
    全失效的整条删掉，部分失效的重写成只含活链接的一条（先发新再删旧）。

    失败不影响巡检其余步骤——评论清理不成功，数据该回写的照样回写。
    """
    script = os.path.join(HERE, 'post_comments.py')
    if not os.path.exists(script):
        return {}
    cmd = [sys.executable, script, '--prune-dead', '--prune-limit', str(limit)]
    try:
        r = subprocess.run(cmd, cwd=REPO, timeout=1200, capture_output=True,
                           text=True, encoding='utf-8', errors='replace')
        for line in (r.stdout or '').strip().splitlines():
            print('  ' + line)
        if r.returncode != 0 and r.stderr:
            print('  ! ' + r.stderr.strip().splitlines()[-1][:160])
    except subprocess.TimeoutExpired:
        print('  ! 清理失效评论超时（20 分钟），跳过')
        return {}
    out = r.stdout or ''
    m = re.search(r'失效补档评论：删除 (\d+) ／ 重写 (\d+) ／ 仍有效保留 (\d+) ／ 失败 (\d+)', out)
    res = {}
    if m:
        res = {'ran': True}
        res.update(dict(zip(('deleted', 'rewritten', 'kept', 'failed'),
                            (int(x) for x in m.groups()))))
        print('  失效补档评论：删除 %d 条／重写 %d 条（仍有效 %d／失败 %d）'
              % (res['deleted'], res['rewritten'], res['kept'], res['failed']))
    return res


def git_push(now, sync_main=False):
    def run(*a):
        return subprocess.run(['git', *a], cwd=REPO, capture_output=True, text=True)
    run('add', 'data')
    d = run('diff', '--cached', '--quiet')
    if d.returncode == 0:
        print('  = 数据无变化，不提交')
    else:
        c = run('commit', '-m', 'chore: 网盘有效性巡检 %s（自动）' % now[:16])
        print('  ', (c.stdout or c.stderr).strip().splitlines()[0] if (c.stdout or c.stderr) else '')
    p = run('push')
    print('  push:', (p.stdout or p.stderr).strip()[-160:] or 'ok')
    if sync_main:
        # main 是线上分支；能快进就直接快进，不能就说明两边分叉了，别硬推。
        # 本地的 origin/main 可能很久没更新（fetch refspec 只跟 preview），先取一次
        run('fetch', 'origin', 'main', '--quiet')
        ff = run('merge-base', '--is-ancestor', 'FETCH_HEAD', 'HEAD')
        if ff.returncode == 0:
            m = run('push', 'origin', 'HEAD:main')
            print('  main:', (m.stdout or m.stderr).strip()[-160:] or 'ok')
        else:
            print('  ! main 与当前分支已分叉，没推（先人工确认要不要合）')


# ---------------------------------------------------------------- main
def bili_state():
    """B 站登录态：读 refresh 自检写下的结果，没有就自己问一次 nav"""
    path = os.path.join(WORK, 'bili-login-state.json')
    if os.path.exists(path):
        try:
            d = json.load(open(path, encoding='utf-8'))
            if d.get('ok') is False:
                return {'ok': False, 'why': d.get('why') or 'B 站登录态失效'}
        except Exception:
            pass
    try:
        sys.path.insert(0, os.path.join(REPO, 'scripts', 'bili'))
        import bili_login as BL
        if not BL.check(verbose=False):
            # 失效就直接去 B 站 PC 客户端的内嵌浏览器里取，别干等着人来扫码
            ck, src = BL.cookies_from_browser()
            if ck:
                BL.save(ck)
                if BL.check(verbose=False):
                    return {'ok': True, 'why': '已从 %s 自动取回' % src}
            return {'ok': False, 'why': 'B 站登录态失效，且自动取回失败'}
    except Exception as e:
        return {'ok': True, 'why': '登录态自检不可用：%s' % str(e)[:60]}
    return {'ok': True, 'why': ''}


def main():
    ap = argparse.ArgumentParser(description='每日网盘巡检 + 站点更新 + 全灭告警')
    ap.add_argument('--fast', action='store_true', help='跳过迅雷/城通/微云的浏览器核验')
    ap.add_argument('--no-mail', action='store_true', help='不发信，只写告警文件')
    ap.add_argument('--no-site', action='store_true', help='只巡检，不重新生成站点数据')
    ap.add_argument('--push', action='store_true', help='巡检完 git commit & push')
    ap.add_argument('--test-mail', action='store_true', help='只验证发信配置')
    ap.add_argument('--node', default=os.environ.get('NODE_BIN') or 'node')
    ap.add_argument('--no-content', action='store_true',
                    help='跳过微博 repo / B 站投稿的增量同步')
    ap.add_argument('--full-content', action='store_true',
                    help='内容同步走全量（微博 400 页、投稿 80 页），首次或补历史时用')
    ap.add_argument('--no-reshare', action='store_true', help='跳过失效资源的自动补档')
    ap.add_argument('--no-fetchfill', action='store_true',
                    help='跳过「从原网盘取回文件再传迅雷」这一步（只保留云端已有的补链接）')
    ap.add_argument('--fetch-minutes', type=int, default=90,
                    help='取回补档本轮最多跑多少分钟（默认 90，没跑完下一轮接着来）')
    ap.add_argument('--fetch-limit', type=int, default=0,
                    help='取回补档本轮最多处理几个作品（0=不限）')
    ap.add_argument('--recheck-dead', action='store_true',
                    help='已判失效的链接也重新核验（默认沿用旧判定，不反复请求）')
    ap.add_argument('--prune-comments', action='store_true',
                    help='旧行为：本轮顺带清理失效的补档评论（默认不碰视频评论区）')
    ap.add_argument('--no-prune', action='store_true',
                    help='兼容旧参数，已默认不清理补档评论')
    ap.add_argument('--prune-limit', type=int, default=30,
                    help='清理失效评论单轮最多处理几条（默认 30，0=不限）')
    ap.add_argument('--sync-main', action='store_true',
                    help='push 完顺手把 main 快进到同一提交（main 是线上分支）')
    args = ap.parse_args()

    now = time.strftime('%Y-%m-%d %H:%M')
    if args.test_mail:
        cfg = mail_cfg()
        ok, msg = send_mail('【测试】青灯不弈汉化 · 网盘巡检发信配置', '这是一封测试邮件，收到即配置正确。\n' + now, cfg)
        print(('✓ ' if ok else '✗ ') + msg)
        return 0 if ok else 1

    print('== %s 网盘巡检 ==' % now)
    if not args.no_content:
        print('-- 微博 / 投稿增量 --')
        content_sync(full=args.full_content)
    led = json.load(open(LEDGER, encoding='utf-8'))
    games = led['games']
    links = [L for g in games for L in (g.get('links') or [])]
    print('台账：%d 个作品 / %d 条链接' % (len(games), len(links)))

    rs = {}
    if os.path.exists(RESHARE):
        rs = json.load(open(RESHARE, encoding='utf-8'))
    extras = reshare_links(rs)
    by_name_rs = {}
    for x in extras:
        by_name_rs.setdefault(x['name'], []).append(x)
    if extras:
        print('补档链接：%d 条（一起验，避免误报全灭）' % len(extras))

    # 上一轮已判死的不再反复核验：沿用旧判定，只验剩下还活着的/新的
    prev = R.load_prev_status(LEDGER)
    if args.recheck_dead:
        to_check = links + extras
    else:
        todo_links = R.apply_dead_skip(links, prev)
        todo_extras = []
        for x in extras:
            if (x.get('ref') or {}).get('checked') == 'dead':
                x['status'] = 'dead'
                x['detail'] = '已失效，不再重复核验'
                x['status_text'] = R.STATUS_LABEL['dead']
                x['skip_recheck'] = True
            else:
                todo_extras.append(x)
        to_check = todo_links + todo_extras
        skipped = len(links) + len(extras) - len(to_check)
        if skipped:
            print('已失效 %d 条沿用旧判定，本轮不重复核验（--recheck-dead 可强制复检）' % skipped)

    t0 = time.time()
    check_all(to_check, fast=args.fast, node=args.node)
    stamp(links, now)
    stamp(extras, now)
    # 补档链接的状态回写进 reshare.json，站点弹层里那几条也就能显示是否还活着
    for x in extras:
        ref = x.get('ref') or {}
        ref['checked'] = x.get('status')
        ref['checked_at'] = now
        ref['checked_detail'] = x.get('detail') or ''
    if extras:
        json.dump(rs, open(RESHARE, 'w', encoding='utf-8', newline='\n'),
                  ensure_ascii=False, indent=1)

    dead = all_dead_list(games, extras, by_name_rs)
    cnt = {'ok': 0, 'dead': 0, 'unknown': 0}
    for L in links:
        cnt[L.get('status') if L.get('status') in cnt else 'unknown'] += 1
    print('结果：有效 %d ／ 失效 %d ／ 待确认 %d（%.0fs）'
          % (cnt['ok'], cnt['dead'], cnt['unknown'], time.time() - t0))
    print('全灭作品：%d 个%s' % (len(dead), ('：' + '、'.join(d['name'] for d in dead)) if dead else ''))

    # 先自己试着补：云端有同名资源就重新建分享，新链接写进网页补档数据。
    # 补完重算一次全灭——能救回来的就不发信了。
    report = {}
    xb = {}
    xf = {}
    if not args.no_reshare:
        print('-- 自动补档 --')
        report = auto_reshare(now)
        print('-- 补缺失的迅雷链接 --')
        xb = xunlei_backfill(now)
        if not args.no_fetchfill:
            print('-- 迅雷取回补档（原网盘下载 → 传迅雷 → 建分享）--')
            xf = xunlei_fetchfill(now, minutes=args.fetch_minutes, limit=args.fetch_limit)
        if report.get('reshared') or xb.get('ran') or xf.get('ran'):
            rs = json.load(open(RESHARE, encoding='utf-8')) if os.path.exists(RESHARE) else rs
            extras = reshare_links(rs)
            by_name_rs = {}
            for x in extras:
                by_name_rs.setdefault(x['name'], []).append(x)
            # 新链接再验一遍，别把刚建出来就死的算成「救回来了」
            check_all([x for x in extras if x.get('status') == 'unknown'],
                      fast=args.fast, node=args.node)
            stamp(extras, now)
            for x in extras:
                ref = x.get('ref') or {}
                ref['checked'] = x.get('status')
                ref['checked_at'] = now
                ref['checked_detail'] = x.get('detail') or ''
            json.dump(rs, open(RESHARE, 'w', encoding='utf-8', newline='\n'),
                      ensure_ascii=False, indent=1)
            dead = all_dead_list(games, extras, by_name_rs)
            print('补档后仍全灭：%d 个%s' % (len(dead),
                  ('：' + '、'.join(d['name'] for d in dead)) if dead else ''))

    # 评论已经不再作为补档渠道（链接都在网页补档里），默认不碰视频评论区；
    # 只有显式 --prune-comments 才清理旧的失效补档评论。
    pc = {}
    if args.prune_comments and not args.no_prune:
        print('-- 清理失效的补档评论 --')
        pc = prune_comments(now, limit=args.prune_limit)
    failed = report.get('failed') or {}
    for d in dead:
        d['auto'] = failed.get(d['name']) or ('自动补档没救回来' if report else '')

    # B 站登录态没了也要说一声：内容增量与评论区挖掘都依赖它。
    bili = bili_state()
    if not bili['ok']:
        print('B 站登录：%s' % bili['why'])
        dead.append({'name': '（B 站登录态）', 'links': [], 'auto': bili['why'],
                     'bili_login': True})
        print('提示：在 B 站 PC 客户端里保持登录即可自动续期；')
        print('      或手动跑 python scripts/bili/bili_login.py qrcode 扫码（仓库外保存）')

    if not args.no_site:
        print('-- 更新站点数据 --')
        refresh_site(games, now)

    backfill = {'reshare': report, 'xunlei_cloud': xb, 'xunlei_fetch': xf,
                'prune_comments': pc}
    subj, body = compose(dead, now, backfill) if dead else ('', '')
    alert = {'at': now, 'count': len(dead), 'games': dead, 'subject': subj, 'body': body,
             'summary': cnt, 'backfill': backfill, 'mailed': False, 'mail_error': ''}
    if dead and not args.no_mail:
        cfg = mail_cfg()
        ok, msg = send_mail(subj, body, cfg)
        alert['mailed'] = ok
        alert['mail_error'] = '' if ok else msg
        print(('✓ 邮件 ' if ok else '! 邮件未发 ') + msg)
    if os.path.exists(ALERT) or dead:
        json.dump(alert, open(ALERT, 'w', encoding='utf-8', newline='\n'),
                  ensure_ascii=False, indent=1)
    if dead:
        print('告警文件：%s' % ALERT)

    if args.push:
        git_push(now, sync_main=args.sync_main)

    if dead and not alert['mailed'] and not args.no_mail:
        print('ALERT_UNMAILED %d %s' % (len(dead), ALERT))
        return 3
    return 0


if __name__ == '__main__':
    sys.exit(main())
