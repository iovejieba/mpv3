"""Avdb 本地磁力库客户端（1.0.1-beta.1 新增）。

Avdb（用户自部署的媒体库管理服务）的 `articles` 表聚合了各发布站的资源记录，
本地 40w+ 条，按番号查询是**纯本地库检索**——与 javdb 磁力兜底（起子进程去站点爬）
相比，快一个量级且零爬取成本。行数据自带结构化旗标（中字/无码/分辨率/免费），
scoring 侧不用猜（见 `scoring.candidate_from_avdb`）。

接口契约（以实例 OpenAPI 实测为准）：

- `GET /api/v1/articles/torrents?num=<番号>`（备用 `keyword=`）
- 鉴权：请求头 `X-API-Key: <后台生成的令牌>`；令牌在 Avdb 后台的令牌管理里生成
- 响应：`{"code": 0, "message": "操作成功", "data": [行...]}`；行字段见
  `candidate_from_avdb`（`id`/`number`/`site`/`website`/`title`/`download_url`/
  `size_bytes`/`post_time`/`seeders`/`free`/`tags`/`chinese`/`uncensored`/`uc`/
  `hd`/`uhd`/`mosaic`）
- `download_url` 可能是 `magnet:` 也可能是 `ed2k:`（后者 qB/aria2 不收，丢弃）

失败原因一律透传给调用方（配置缺失/令牌无效/网络不通），不静默吞掉。
"""

import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional, Tuple

DEFAULT_TIMEOUT = 10.0


def normalize_base(url: Any) -> str:
    """基地址归一：去空白、去尾斜杠；没有 scheme 时补 http://（内网默认明文）。"""
    text = str(url or "").strip().rstrip("/")
    if not text:
        return ""
    if not text.startswith(("http://", "https://")):
        text = f"http://{text}"
    return text


def search_torrents(base_url: Any, api_key: Any, number: str,
                    timeout: float = DEFAULT_TIMEOUT) -> Tuple[Optional[List[Dict[str, Any]]], str]:
    """按番号查 Avdb 本地库，返回 (行列表, 原因说明)。

    - 行列表 `None` = 查询失败（网络/令牌/服务端报错），`reason` 给出可操作的原因；
    - 空列表 = 查通了但本地库没有这个番号的资源；
    - `num=` 精确匹配番号（含别名，实测 `APAK-342` 能命中 `APAK-342,APAK-00342`），
      没命中再退一次 `keyword=`（同一番号在不同站的写法差异兜底）。
    """
    base = normalize_base(base_url)
    key = str(api_key or "").strip()
    if not base or not key:
        return None, "Avdb 未配置完整（地址或令牌为空）"
    query = str(number or "").strip()
    if not query:
        return None, "番号为空"
    headers = {"X-API-Key": key, "Accept": "application/json"}
    rows: List[Dict[str, Any]] = []
    reason = ""
    for param in ("num", "keyword"):
        url = (f"{base}/api/v1/articles/torrents?"
               + urllib.parse.urlencode({param: query}))
        request = urllib.request.Request(url, headers=headers)
        try:
            with urllib.request.urlopen(request, timeout=timeout) as resp:
                payload = json.loads(resp.read().decode("utf-8", "replace"))
        except urllib.error.HTTPError as error:
            if error.code in (401, 403):
                return None, f"Avdb 令牌无效或已过期（HTTP {error.code}）"
            return None, f"Avdb 查询失败：HTTP {error.code}"
        except Exception as error:                              # noqa: BLE001
            return None, f"Avdb 连不上（{type(error).__name__}: {error}）"
        if not isinstance(payload, dict):
            return None, "Avdb 响应不是 JSON 对象"
        if int(payload.get("code") or 0) != 0:
            return None, f"Avdb 服务端报错：{payload.get('message') or '未知'}"
        data = payload.get("data")
        if isinstance(data, list):
            rows = [row for row in data if isinstance(row, dict)]
            if rows or param == "keyword":
                return rows, ""
            # num= 没命中：换 keyword= 再试一次（番号别名写法差异）
            continue
        return None, "Avdb 响应缺少 data 数组"
    return rows, reason
