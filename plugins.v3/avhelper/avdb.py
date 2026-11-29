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

import base64
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional, Tuple

DEFAULT_TIMEOUT = 10.0
# 登录 token 的兜底寿命（JWT 带 exp 时按 exp 算；解不出 exp 才用它）
TOKEN_FALLBACK_TTL = 6 * 3600.0
# 登录缓存：base → (token, expires_at)。BT 广场的「最新采集」要登录 Bearer——
# X-API-Key 只放行单番号查询与图片代理（2026-11-30 实测矩阵）。
_TOKENS: Dict[str, Tuple[str, float]] = {}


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


# ---------- 登录态（BT 广场数据源：/articles/search 要登录 Bearer） ----------


def _jwt_exp(token: str) -> float:
    """解 JWT 的 `exp`（秒）；解不出回 0（调用方用兜底 TTL）。"""
    try:
        payload = str(token or "").split(".")[1]
        payload += "=" * (-len(payload) % 4)
        data = json.loads(base64.urlsafe_b64decode(payload))
        return float(data.get("exp") or 0)
    except Exception:                                       # noqa: BLE001 - 非 JWT / 坏串都当没有
        return 0.0


def login(base_url: Any, username: Any, password: Any,
          timeout: float = DEFAULT_TIMEOUT) -> Tuple[Optional[str], str]:
    """Avdb 账密登录（`POST /api/v1/users/login`，**表单编码**），成功缓存 token。

    响应双形状都接：`{"code":0,"data":{token|access_token}}`（信封）与
    `{"access_token": …}`（裸 OAuth2）。失败原因如实透传。
    """
    base = normalize_base(base_url)
    user = str(username or "").strip()
    pwd = str(password or "")
    if not base or not pwd:
        return None, "Avdb 未配置登录凭据（令牌或密码至少填一个）"
    # Avdb 默认单密码模式（无账号概念）：username 按其网页 SPA 的形状传空串
    form = {"username": user, "password": pwd}
    body = urllib.parse.urlencode(form).encode()
    request = urllib.request.Request(base + "/api/v1/users/login", data=body, method="POST")
    request.add_header("Content-Type", "application/x-www-form-urlencoded")
    try:
        with urllib.request.urlopen(request, timeout=timeout) as resp:
            payload = json.loads(resp.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as error:
        if error.code in (401, 403):
            return None, "Avdb 账号或密码错误"
        return None, f"Avdb 登录失败：HTTP {error.code}"
    except Exception as error:                              # noqa: BLE001
        return None, f"Avdb 连不上（{type(error).__name__}: {error}）"
    token = ""
    if isinstance(payload, dict):
        if int(payload.get("code") or 0) != 0:
            return None, f"Avdb 登录被拒：{payload.get('message') or '账号或密码错误'}"
        data = payload.get("data")
        if isinstance(data, dict):
            token = str(data.get("token") or data.get("access_token") or "")
        token = token or str(payload.get("access_token") or payload.get("token") or "")
    if not token:
        return None, "Avdb 登录响应里没有 token"
    exp = _jwt_exp(token)
    _TOKENS[base] = (token, exp if exp > time.time() else time.time() + TOKEN_FALLBACK_TTL)
    return token, ""


def _bearer(base_url: Any, username: Any, password: Any) -> Tuple[Optional[str], str]:
    """登录缓存优先（距过期 <120s 就重登）；缓存没有就现登一次。"""
    base = normalize_base(base_url)
    cached = _TOKENS.get(base)
    if cached and cached[1] > time.time() + 120:
        return cached[0], ""
    return login(base_url, username, password)


def search_articles(base_url: Any, api_key: Any, username: Any, password: Any, *,
                    page: int = 1, page_size: int = 50, website: str = "",
                    keyword: str = "", token: str = "",
                    emby_in_library: Optional[bool] = None,
                    timeout: float = DEFAULT_TIMEOUT
                    ) -> Tuple[Optional[List[Dict[str, Any]]], str]:
    """Avdb 最新采集列表（BT 广场数据源，`POST /api/v1/articles/search`，登录 Bearer）。

    凭据优先级：显式 `token`（用户粘一次 JWT，免账密——它的 JWT 无 exp，长期有效）
    → 登录缓存 → 账密现登。采集列表**只认登录 JWT**：X-API-Key 只放行单番号查询与
    图片代理（实测矩阵 2026-11-30），API 令牌当 Bearer 会被 JWT 签名校验拒绝（「Token 无效」）。

    - `page_size` 服务端上限 100（OpenAPI 声明），这里夹到 100；
    - `emby_in_library`：库状态服务端过滤（None=不过滤 / True=只看已入库 / False=只看未入库）；
    - 401/403 且有账密时重登一次再试；显式 token 失效时如实报「令牌已失效」
      （没有账密就无法自动续期，不静默降级成空列表）；
    - 响应 `data` 可能是行数组也可能是 `{items:[…], total, hasMore}` 信封，两种都接。
    """
    base = normalize_base(base_url)
    key = str(api_key or "").strip()
    if not base or not key:
        return None, "Avdb 未配置完整（地址或令牌为空）"
    explicit = str(token or "").strip()
    has_credentials = bool(str(password or "").strip())
    if not explicit and not has_credentials:
        return None, "Avdb 未配置登录凭据（令牌或密码至少填一个）"
    bearer = explicit
    if not bearer:
        bearer, reason = _bearer(base, username, password)
        if not bearer:
            return None, reason or "Avdb 登录失败"
    query = {"page": max(1, int(page or 1)),
             "page_size": min(100, max(1, int(page_size or 50))),
             "keyword": str(keyword or "").strip() or None,
             "website": str(website or "").strip() or None,
             "emby_in_library": emby_in_library}
    body = json.dumps({k: v for k, v in query.items() if v is not None}).encode()
    headers = {"X-API-Key": key, "Accept": "application/json",
               "Content-Type": "application/json"}
    for attempt in (1, 2):
        request = urllib.request.Request(base + "/api/v1/articles/search",
                                         data=body, method="POST")
        request.add_header("Authorization", "Bearer " + bearer)
        for name, value in headers.items():
            request.add_header(name, value)
        try:
            with urllib.request.urlopen(request, timeout=timeout) as resp:
                payload = json.loads(resp.read().decode("utf-8", "replace"))
        except urllib.error.HTTPError as error:
            if error.code in (401, 403):
                if attempt == 1 and not explicit:
                    _TOKENS.pop(base, None)
                    bearer, reason = login(base_url, username, password)
                    if bearer:
                        continue
                    return None, reason or "Avdb 登录已失效，请检查账号配置"
                if explicit:
                    return None, "Avdb 登录令牌已失效，请重新生成并粘贴"
                return None, "Avdb 登录已失效，请检查账号配置"
            return None, f"Avdb 查询失败：HTTP {error.code}"
        except Exception as error:                          # noqa: BLE001
            return None, f"Avdb 连不上（{type(error).__name__}: {error}）"
        if not isinstance(payload, dict) or int(payload.get("code") or 0) != 0:
            message = payload.get("message") if isinstance(payload, dict) else None
            return None, f"Avdb 服务端报错：{message or '响应异常'}"
        data = payload.get("data")
        if isinstance(data, dict):
            rows = data.get("items") or data.get("list") or []
            return [row for row in rows if isinstance(row, dict)], ""
        if isinstance(data, list):
            return [row for row in data if isinstance(row, dict)], ""
        return None, "Avdb 响应缺少列表"
    return None, "Avdb 登录已失效，请检查账号配置"
