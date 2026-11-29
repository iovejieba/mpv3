/**
 * BT 广场的模块级共享状态（1.0.2-beta.1）：与 `ptSquareCache` 同一套纪律。
 *
 * `<component :is>` 没有 keep-alive，切栏目即卸载视图；筛选条件与已加载卡片放在
 * 模块作用域，切回来不重新请求 Avdb。卡片/种子/洗版类型**直接复用** PT 广场那套
 * （`PtSquareCard` / `PtTorrent` / `WashMode`）——后端 `btsquare.square_payload` 的
 * 输出与 PT 卡逐字段同形，选种弹层（`PtPickDialog`）原样工作。
 */
import { reactive, ref } from 'vue'
import { errorText, unwrap, type PluginApi } from './usePluginApi'
import {
  filterKey as ptFilterKey,
  loadWashMode,
  mergeSquareItems,
  rememberSquare,
  saveWashMode,
  type PtKind,
  type PtLibFilter,
  type PtSquareCard,
  type PtDownloadResult,
  type PtSquareSite,
  type WashMode,
} from './ptSquareCache'

export type { PtKind, PtLibFilter, PtSquareCard, PtSquareSite, WashMode }
export { loadWashMode, saveWashMode, rememberSquare, mergeSquareItems }

/** 筛选状态（模块级单例，切换栏目后保持不变）。 */
export interface BtSquareFilter {
  /** Avdb 的 website 值；空串 = 全部来源。 */
  website: string
  kind: PtKind
  ai: boolean
  cnsub: boolean
  res4k: boolean
  free: boolean
  libFilter: PtLibFilter
  keyword: string
}

export const btFilter = reactive<BtSquareFilter>({
  website: '', kind: 'all', ai: false, cnsub: false, res4k: false,
  free: false, libFilter: 'all', keyword: '',
})

/** 筛选键：复用 PT 广场的 `filterKey`（它按「site→kind→四标签→lib→keyword」拼串，
 * 字段名是 site 而非 website——传个适配形状过去即可，键的稳定性口径完全一致）。 */
export function btFilterKey(state: Partial<BtSquareFilter> | null | undefined = btFilter): string {
  const value = state || btFilter
  return ptFilterKey({
    site: value.website,
    kind: value.kind,
    ai: value.ai,
    cnsub: value.cnsub,
    res4k: value.res4k,
    free: value.free,
    libFilter: value.libFilter,
    keyword: value.keyword,
  } as any)
}

/** 一页缓存。 */
export interface BtSquarePage {
  items: PtSquareCard[]
  page: number
  hasMore: boolean
  cachedAt: string
  error: string
  website: string
}

/** 按筛选键分组的已加载卡片（reactive Map，切栏目回来直接画）。 */
export const btCache = reactive(new Map<string, BtSquarePage>())

/** 可用来源（后端每次响应都会带：全部 + 本页见到的 website 值）。 */
export const btSites = ref<PtSquareSite[]>([])

/**
 * 提交一条 BT 现货下载（`POST plugin/bt-square/download`）。
 *
 * 与 `submitPtDownload` 同一条后端链路（`download_direct`），只是端点不同；
 * 文案口径保持一致（票据过期 → 请刷新列表）。
 */
export async function submitBtDownload(
  api: PluginApi | null | undefined,
  token: string,
  washMode: WashMode | '' = '',
): Promise<PtDownloadResult> {
  const ticket = String(token || '').trim()
  if (!ticket) return { ok: false, message: '资源票据为空，请刷新列表后重试', data: {} }
  const client = api
  if (!client || typeof client.post !== 'function') {
    return { ok: false, message: '宿主请求器不可用', data: {} }
  }
  let raw: any
  try {
    raw = await client.post('plugin/bt-square/download', { token: ticket, washMode: washMode || '' })
  } catch (err) {
    return { ok: false, message: `提交下载失败：${errorText(err)}`, data: {} }
  }
  const payload: any = unwrap<any>(raw) || {}
  const data: Record<string, any> = payload && typeof payload === 'object' ? payload : {}
  if (data.success === false || data.ok === false) {
    return { ok: false, message: String(data.message || '提交下载失败，请刷新列表后重试'), data }
  }
  return { ok: true, message: String(data.message || '已提交下载'), data }
}
