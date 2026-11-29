"""BT 广场（1.0.2-beta.2）：Avdb「最新采集入库」按番号聚合的浏览与直下。

与 PT 广场（ptsquare.py）同一个骨架：浏览 → 同番号聚合 → 打分 → 批量读侧索引 →
过滤 → 卡片。三处刻意复用：

- **票据池**：`ptsquare.TICKETS`（30 分钟服务端内存）——Avdb 候选没有 `_enclosure`，
  但带 `hash`（magnet），`TaskEngine._resolve_and_download()` 对 BT 段本就收磁力，
  所以 `/bt-square/download` 与 `/pt-square/download` 走同一条 `download_direct`；
- **页面缓存**：`ptsquare.PAGES`（键加 `bt:` 前缀，TTL 与容量同一套预算）；
- **卡片契约**：与 PT 卡逐字段同形（`PtSquareCard`），前端选种弹层原样复用。

数据源是 Avdb 的 `POST /api/v1/articles/search`（**最新采集入库**，默认按采集时间倒序；
行自带 `magnet` / `create_time` / `emby_in_library`）。鉴权走**登录 JWT**——用户粘一次
token 进设置台即可（Avdb 的 JWT 无 exp，长期有效，见 `avdb.py`）；账密自动登录只作
兜底。API 令牌（X-API-Key）放行不了这个列表（实测矩阵 2026-11-30）。

行的旗标与 torrents 端点不同：**没有**结构化的中字/无码/分辨率位——中字看
`has_local_subtitle` 与标题/标签正则，无码与 AI 破解、分辨率全走标题/标签正则
（`scoring.detect_*`），识别不出的如实显示「未知」，不编造。

翻页口径：Avdb 服务端分页（page_size=50）；库状态过滤（`emby_in_library`）是**服务端**
参数；本地筛选（中字/4K/免费/有码无码）在聚合后做，所以「下一页」按**原始行数**判断
（拉满一页就还有更多），同一页内筛完可能只有几张卡。
"""

import json
import time
import urllib.request
from typing import Any, Dict, List, Optional, Tuple

from app.sdk.logging import logger

from . import avdb, emby, ptsquare, scoring
from .projection import BoundedTTLCache

PAGE_SIZE = 100                      # Avdb 服务端单请求上限：与 PT 广场一屏的量级看齐（用户定的）

# 封面走**插件自己的代理路由**（/bt-square/cover?tid=，匿名开放）而不是 /img：
# imgproxy 只放行 https 图床，Avdb 是内网 http 服务，强改它的 SSRF 纪律不值当；
# 专用路由把 X-API-Key 关在服务端，<img> 直接可挂（与 /img 的 allow_anonymous 同口径）。
PLUGIN_API_ID = "AVHelper"           # 与 __init__.PLUGIN_ID 同值（避免循环 import；分身同 id）
_COVERS: BoundedTTLCache = BoundedTTLCache(maxsize=512, ttl=3600)


def cover_path(tid: Any) -> str:
    """条目封面的插件代理地址（<img> 直接可挂的相对路径）。"""
    key = str(tid or "").strip()
    return f"/api/v1/plugin/{PLUGIN_API_ID}/bt-square/cover?tid={key}" if key.isdigit() else ""


def fetch_cover(base_url: Any, api_key: Any, tid: Any,
                timeout: float = avdb.DEFAULT_TIMEOUT) -> Tuple[Optional[bytes], str]:
    """从 Avdb 拉条目封面字节（带 X-API-Key，服务端专用）；只收 JPEG/PNG。"""
    key = str(tid or "").strip()
    if not key.isdigit():
        return None, ""
    cached = _COVERS.get(key)
    if isinstance(cached, tuple):
        return cached
    base = avdb.normalize_base(base_url)
    api = str(api_key or "").strip()
    if not base or not api:
        return None, ""
    request = urllib.request.Request(base + f"/api/v1/articles/{key}/cover",
                                     headers={"X-API-Key": api})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as resp:
            blob = resp.read()
            media = str(resp.headers.get("Content-Type") or "image/jpeg").split(";")[0].strip()
    except Exception:                                       # noqa: BLE001 - 封面失败只影响这一张
        return None, ""
    if media not in ("image/jpeg", "image/png") or not blob:
        return None, ""
    _COVERS.set(key, (blob, media))
    return blob, media


def _aliases(row: Dict[str, Any]) -> List[str]:
    """行的番号别名（`APAK-342,APAK-00342` → 两段）；空行给空表。"""
    text = str(row.get("number") or "").strip()
    if not text:
        return []
    return [part.strip() for part in text.split(",") if part.strip()]


def _row_tags_text(row: Dict[str, Any]) -> str:
    """行里能当正则语料的文本：tags + resource_tags（JSON 串）+ section/category。"""
    parts: List[str] = []
    tags = row.get("tags")
    if isinstance(tags, list):
        parts.extend(str(x) for x in tags if x)
    raw = row.get("resource_tags")
    if isinstance(raw, str) and raw.strip():
        try:
            parsed = json.loads(raw)
            if isinstance(parsed, list):
                parts.extend(str(x) for x in parsed if x)
        except Exception:                                   # noqa: BLE001 - 坏串当没有
            pass
    elif isinstance(raw, list):
        parts.extend(str(x) for x in raw if x)
    for key in ("section", "category"):
        text = str(row.get(key) or "").strip()
        if text:
            parts.append(text)
    return " ".join(parts)


def _cover_hint(row: Dict[str, Any]) -> str:
    """封面候选：Emby 图 → img_list → preview_images → original_images，只收 http(s)。"""
    for key in ("emby_image_url",):
        text = str(row.get(key) or "").strip()
        if text.startswith(("http://", "https://")):
            return text
    for key in ("img_list", "preview_images", "original_images"):
        images = row.get(key)
        if not isinstance(images, list):
            continue
        for image in images:
            text = str(image or "").strip()
            if text.startswith(("http://", "https://")):
                return text
    return ""


def _pubdate_of(row: Dict[str, Any]) -> str:
    """采集时间（ISO 带 T 与时区）压成「YYYY-MM-DD HH:MM」给卡片；拿不到给空串。"""
    text = str(row.get("create_time") or row.get("publish_date") or "").strip()
    if "T" in text and len(text) >= 16:
        return text.replace("T", " ")[:16]
    return text[:19]


def candidate_from_article(row: Dict[str, Any], pref_sites: Optional[List[str]] = None
                           ) -> Optional[Dict[str, Any]]:
    """articles/search 一行 → BT 兜底候选（1.0.2-beta.2）。

    与 `scoring.candidate_from_avdb`（torrents 端点，结构化旗标）不同：采集行的
    中字/无码/AI 破解/分辨率**没有结构化位**，走标题+标签正则（识别不出如实空）。
    `magnet` 之外（null / ed2k）的行返回 None 让调用方按「不可用」跳过。
    """
    url = str(row.get("magnet") or row.get("download_url") or "").strip()
    found = scoring._BTIH_RE.search(url)
    if not url.startswith("magnet:") or not found:
        return None
    title = str(row.get("title") or "")
    website = str(row.get("website") or "").strip() or "avdb"
    tags_text = _row_tags_text(row)
    res = scoring.detect_resolution(f"{title} {tags_text}")
    cnsub = bool(row.get("has_local_subtitle")) or scoring.detect_cnsub(f"{title} {tags_text}")
    uncensored = scoring.detect_uncensored(f"{title} {tags_text}")
    ai_uncensored = (website.lower() == "ltx"
                     or scoring.detect_ai_uncensored(f"{title} {tags_text}"))
    ltx_model = (website.lower() == "ltx"
                 or scoring.detect_ltx_model(f"{title} {tags_text}"))
    if ai_uncensored:
        spec = f"{res or '未知'} / — / AI破解"
    else:
        spec = f"{res or '未知'} / —" + (" / 无码" if uncensored else "")
    try:
        size_bytes = float(row.get("size_bytes") or 0)
    except (TypeError, ValueError):
        size_bytes = 0.0
    return {
        "src": "BT",
        "site": f"Avdb·{website}",
        "spec": spec,
        "cnsub": cnsub,
        "uncensored": uncensored,
        "aiUncensored": ai_uncensored,
        "ltxModel": ltx_model,
        "discountLabel": "",
        "size": scoring.human_size(size_bytes) if size_bytes else "—",
        "seeders": 0,                      # 采集行没有做种数：按「未知」画，不淘汰
        "free": False,
        "res": res,
        "pref": bool(pref_sites) and website in (pref_sites or []),
        "group": "",
        "title": title,
        "sub": "",
        "pubdate": _pubdate_of(row),
        "hash": found.group(1).lower(),
        "score": 0,
        "pass": True,
        "breakdown": "",
        "picked": False,
    }


def square_payload(plugin: Any, *, website: str = "", kind: str = "all",
                   ai: bool = False, cnsub: bool = False, res4k: bool = False,
                   free: bool = False, lib_filter: str = "all", keyword: str = "",
                   page: int = 1, fresh: bool = False) -> Dict[str, Any]:
    """BT 广场一页数据：Avdb 最新采集 → 番号聚合 → 打分 → 读侧索引 → 过滤。"""
    kind = str(kind or "all").strip().lower()
    if kind not in ("all", "censored", "uncensored"):
        kind = "all"
    lib_filter = str(lib_filter or "all").strip().lower()
    if lib_filter not in ("all", "unowned", "owned"):
        lib_filter = "all"
    page = max(1, int(page or 1))
    keyword = str(keyword or "").strip()

    def fail(message: str) -> Dict[str, Any]:
        return {"success": False, "message": message, "sites": [], "website": "",
                "items": [], "page": page, "hasMore": False, "cachedAt": ""}

    rule = plugin.global_rule()
    base = rule.get("avdbUrl")
    key = str(rule.get("avdbApiKey") or "")
    if not rule.get("avdbEnabled") or not avdb.normalize_base(base) or not key:
        return fail("Avdb 未启用或未配置完整（设置台「下载规则」Avdb 区）")

    cache_key = ("bt:" + ptsquare.page_cache_key(
        site=f"{website}|{kind}", kind=kind, ai=ai, cnsub=cnsub, res4k=res4k,
        free=free, lib_filter=lib_filter, keyword=keyword, page=page))
    if not fresh:
        cached = ptsquare.PAGES.get(cache_key)
        if isinstance(cached, dict):
            return dict(cached, cachedAt=str(cached.get("cachedAt") or ""))

    # 库状态过滤在 Avdb 服务端做（emby_in_library）：省流量，口径与卡片上的
    # Emby 索引画像一致（同一个 Emby）。
    lib_param: Optional[bool] = {"unowned": False, "owned": True}.get(lib_filter)
    rows, reason = avdb.search_articles(
        base, key, rule.get("avdbUser"), rule.get("avdbPass"),
        page=page, page_size=PAGE_SIZE, website=website, keyword=keyword,
        token=str(rule.get("avdbToken") or ""), emby_in_library=lib_param)
    if rows is None:
        return fail(reason or "Avdb 查询失败")
    if not rows:
        payload = fail("Avdb 最新采集暂无数据")
        payload["success"] = True
        payload["cachedAt"] = time.strftime("%Y-%m-%d %H:%M:%S")
        return payload

    pref_sites = [str(item) for item in (rule.get("prefSites") or [])]
    groups: Dict[str, Dict[str, Any]] = {}
    order: List[str] = []
    websites: List[str] = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        site_key = str(row.get("website") or "").strip()
        if site_key and site_key not in websites:
            websites.append(site_key)
        cand = candidate_from_article(row, pref_sites)
        if not cand:
            continue                        # 无 magnet 的行（待采集/ed2k）
        aliases = _aliases(row)
        display = aliases[0] if aliases else "未知番号"
        norm = emby.norm_key(aliases[0] if aliases else "") or display.upper()
        cand["_torrent_id"] = str(row.get("tid") or "")  # 同番号同题的两条行票据不能相撞
        group = groups.get(norm)
        if group is None:
            group = {"key": norm, "number": display, "torrents": [],
                     "cover_hint": "", "tid": "", "websites": set()}
            groups[norm] = group
            order.append(norm)
        group["websites"].add(site_key)
        if not group.get("tid") and str(row.get("tid") or "").isdigit():
            group["tid"] = str(row.get("tid"))
        if not group.get("cover_hint"):
            group["cover_hint"] = _cover_hint(row)
        scoring.score_candidate(cand, rule)
        token = ptsquare.remember_ticket(
            f"Avdb·{site_key}", group["number"], "", "", cand)
        option = ptsquare._option(token, cand)
        option["bt"] = True                     # 选种弹层据此隐藏「⬆做种」（磁力行没有做种数）
        option["ltxModel"] = bool(cand.get("ltxModel"))
        group["torrents"].append(option)

    for norm in order:
        group = groups[norm]
        options = [item for item in group["torrents"]
                   if ptsquare._keep_option(item, ai=ai, cnsub=cnsub, res4k=res4k, free=free)]
        options = [item for item in options if ptsquare._filter_kind(item, kind)]
        options.sort(key=lambda item: (0 if item.get("pass") else 1,
                                       -int(item.get("score") or 0)))
        group["torrents"] = options

    numbers = [groups[norm]["number"] for norm in order if groups[norm]["torrents"]]
    try:
        views = plugin.film_views(numbers) if numbers else {}
    except Exception as error:                              # noqa: BLE001
        logger.error(f"AVHelper BT 广场读侧投影失败：{error}")
        views = {}
    try:
        lib_index = plugin.emby().index() or {}
    except Exception as error:                              # noqa: BLE001
        logger.error(f"AVHelper BT 广场读取 Emby 索引失败：{error}")
        lib_index = {}
    favs = ptsquare._fav_names(plugin)

    items: List[Dict[str, Any]] = []
    for norm in order:
        group = groups[norm]
        options = group["torrents"]
        if not options:
            continue
        number = str(group["number"])
        view = views.get(number) or {}
        lib_entry = ptsquare._lib_of(lib_index, number)
        rep = options[0]
        actor, actor_jp = ptsquare._actor_of(view)
        # 封面优先 Avdb 自家的 cover 端点（每条都有真图，走插件代理路由，key 不出后端）；
        # 拿不到再退读侧投影的元数据封面（/img 白名单图床）。
        cover = cover_path(group.get("tid")) or ptsquare._cover_of(plugin, group, view)
        states = view.get("states") if isinstance(view.get("states"), dict) else {}
        dl_state = str(states.get("download") or "")
        flags = [ptsquare._option_flags(item) for item in options]
        for item in options:
            item["number"] = number
        items.append({
            "key": norm,
            "number": number,
            "title": str(rep.get("sub") or "") or str(rep.get("title") or ""),
            "cover": cover,
            "thumb": cover,
            "actor": actor,
            "actorFavorited": bool((actor and actor in favs) or (actor_jp and actor_jp in favs)),
            "downloaded": dl_state == "completed" or bool(states.get("library") == "in_library"),
            "downloading": dl_state == "downloading",
            "cnsub": any(item["cnsub"] for item in flags),
            "aiUncensored": any(item["ai"] for item in flags),
            "ltxModel": any(bool(item.get("ltxModel")) for item in options),
            "res4k": any(item["res4k"] for item in flags),
            "free": any(item["free"] for item in flags),
            "lib": ptsquare._lib_payload(lib_entry),
            "upgradeHint": emby.compare_upgrade(lib_entry, rep) if lib_entry else "",
            "torrents": options,
        })

    payload: Dict[str, Any] = {
        "success": True,
        # 来源页签：全部 + 本页见到的 website 值（RSS-Sync / ltx / …）
        "sites": [{"name": "", "adapterLabel": "全部"}]
                 + [{"name": name, "adapterLabel": f"Avdb·{name}"} for name in websites],
        "website": str(website or ""),
        "items": items,
        "page": page,
        # 原始行拉满一页 = 大概率还有更多（本地筛选可能把这一页筛空，但仍可翻）
        "hasMore": len(rows) >= PAGE_SIZE,
        "cachedAt": time.strftime("%Y-%m-%d %H:%M:%S"),
        "message": "" if items else "该筛选下暂无结果",
    }
    ptsquare.PAGES.set(cache_key, dict(payload))
    return payload


def forget() -> None:
    """清空 BT 广场的页面缓存（票据池与 PT 广场共用，不在这里清）。"""
    for key in list(getattr(ptsquare.PAGES, "_data", {}) or {}):
        if isinstance(key, str) and key.startswith("bt:"):
            ptsquare.PAGES.invalidate(key)


def download_direct(plugin: Any, token: Any, *, wash_mode: str = "",
                    image_base: str = "") -> Dict[str, Any]:
    """选种直下：与 PT 广场同一条 `download_direct`（票据里 Avdb 候选带 magnet hash）。"""
    return plugin.engine.download_direct(
        ptsquare.take_ticket(token), wash_mode=wash_mode, image_base=image_base)
