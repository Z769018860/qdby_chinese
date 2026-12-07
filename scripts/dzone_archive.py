#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""到处找 D-Zone 的 raw-teams 原始队伍归档。

`data/morimens/dzone/season<N>/raw-teams/teams-*.jsonl.gz` 是每期采集的**无损原始行**，
一季 20~140 MB，全部加起来 613 MB，而线上站点一个字节都不加载（只有出特刊 / 低配榜 /
配装统计这些离线脚本要读）。所以它们已经从发布仓库里移出去，改放归档目录：

    H:/morimens_work/archive/dzone-raw-teams/season<N>/teams-*.jsonl.gz

覆盖方式：环境变量 `MORIMENS_DZONE_RAW_ROOT`（归档根目录，season<N> 直接放在下面）。
仓库里如果还留着某一期的 raw-teams（老分支 / 老克隆），优先用仓库里的那份。
"""
from __future__ import annotations

import os
from pathlib import Path

DEFAULT_RAW_ROOT = "H:/morimens_work/archive/dzone-raw-teams"


def archive_root() -> Path:
    """raw-teams 归档根目录（其下是 season<N>/）。"""
    return Path(os.environ.get("MORIMENS_DZONE_RAW_ROOT") or DEFAULT_RAW_ROOT)


def raw_teams_dir(season: int | str, dzone_dir) -> Path:
    """返回某一期的 raw-teams 目录：仓库里有就用仓库的，否则用归档。"""
    inside = Path(dzone_dir) / f"season{season}" / "raw-teams"
    if inside.is_dir() and any(inside.glob("teams-*.jsonl.gz")):
        return inside
    return archive_root() / f"season{season}"


def raw_out_dir(season: int | str) -> Path:
    """采集脚本写 raw 归档该写到哪里：始终写归档目录（不再写进仓库）。"""
    target = archive_root() / f"season{season}"
    target.mkdir(parents=True, exist_ok=True)
    return target
