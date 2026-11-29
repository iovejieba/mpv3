import { ref } from 'vue'
import { errorText, unwrap, type HostToast, type PluginApi } from './usePluginApi'

/** `GET plugin/javdb/version` 的返回体（后端 `_javdb_version_status()`）。 */
export interface JavdbVersionState {
  loaded: boolean
  installed: string
  recommended: string
  minVersion: string
  /** 上游 latest（启动引导线程的缓存结果；空串 = 还没检测到）。 */
  latest: string
  latestCheckedAt?: number
  /** 是否自动管理路径（手工指定 javdb_bin 时不给升级按钮）。 */
  managed: boolean
  ready: boolean
}

export function parseJavdbVersionPayload(raw: unknown): JavdbVersionState {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const checkedNum = Number(src.latestCheckedAt)
  return {
    loaded: true,
    installed: String(src.installed ?? '').trim(),
    recommended: String(src.recommended ?? '').trim(),
    minVersion: String(src.minVersion ?? '').trim(),
    latest: String(src.latest ?? '').trim(),
    latestCheckedAt: Number.isFinite(checkedNum) && checkedNum > 0 ? checkedNum : undefined,
    managed: src.managed === true,
    ready: src.ready === true,
  }
}

/**
 * javdb-cli 版本状态 + 升级（1.0.1-beta.1 合并旧线）：
 * `GET plugin/javdb/version` 拉状态，`POST plugin/javdb/upgrade` 升级。
 */
export function createJavdbVersionChecker(
  getApi: () => PluginApi | null | undefined,
  toast?: HostToast | null,
) {
  const loading = ref(false)
  const upgrading = ref(false)
  const state = ref<JavdbVersionState>({
    loaded: false, installed: '', recommended: '', minVersion: '',
    latest: '', managed: true, ready: false,
  })

  async function refresh(): Promise<void> {
    const client = getApi()
    if (!client || typeof client.get !== 'function') return
    loading.value = true
    try {
      const res: any = await client.get('plugin/javdb/version')
      state.value = parseJavdbVersionPayload(unwrap<any>(res))
    } catch {
      // 状态拉不到就保持「未加载」——版本行不是关键路径，别弹 toast 打扰
    } finally {
      loading.value = false
    }
  }

  async function upgrade(version = ''): Promise<boolean> {
    if (upgrading.value) return false
    const client = getApi()
    if (!client || typeof client.post !== 'function') {
      toast?.warning?.('宿主 api 不可用')
      return false
    }
    upgrading.value = true
    try {
      const res: any = await client.post('plugin/javdb/upgrade',
        version ? { version } : {})
      const payload = unwrap<any>(res) || {}
      if (payload.success === false) {
        toast?.warning?.(String(payload.message || '升级失败'))
        return false
      }
      toast?.success?.(String(payload.message || '升级完成'))
      await refresh()
      return true
    } catch (err) {
      toast?.warning?.(`升级失败：${errorText(err)}`)
      return false
    } finally {
      upgrading.value = false
    }
  }

  return { loading, upgrading, state, refresh, upgrade }
}
