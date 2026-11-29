<script setup lang="ts">
/**
 * 视图：BT 广场（1.0.2-beta.1）。
 *
 * Avdb「最新采集入库」按番号聚合的卡片墙——骨架、筛选、直下与选种弹层全部与
 * PT 广场同一套（数据源换成 Avdb 本地聚合库，来源页签是 Avdb 的 website 值）。
 *
 * | 项 | 口径 |
 * | --- | --- |
 * | 数据 | `GET plugin/bt-square`（来源、分类、标签位、库状态、关键词、页码） |
 * | 卡片 | 与 PT 卡同形（`PtSquareCard`），封面走 Avdb 预览图（imgproxy 白名单已加） |
 * | 下载 | 单资源直接提交、多条或已入库开选种弹层；`POST plugin/bt-square/download` |
 * | 翻页 | Avdb 服务端分页，同番号并入已有卡片（`mergeSquareItems`） |
 *
 * 三条纪律与其它视图一致：api 由壳补好实例 id；颜色走主题变量；缺封面走串行补图队列。
 */
import { computed, ref, watch } from 'vue'
import BackToTop from '../common/BackToTop.vue'
import EmptyState from '../common/EmptyState.vue'
import ErrorState from '../common/ErrorState.vue'
import PosterGridSkeleton from '../common/PosterGridSkeleton.vue'
import Thumb from '../common/Thumb.vue'
import { filledThumbs, queueMissingThumbs } from '../common/common'
import { definePluginAsync } from '../../composables/asyncComponent'
import { pushBottomToast } from '../../composables/bottomToast'
import { errorText, hostToast } from '../../composables/usePluginApi'
import {
  btCache,
  btFilter,
  btFilterKey,
  btSites,
  loadWashMode,
  mergeSquareItems,
  rememberSquare,
  saveWashMode,
  submitBtDownload,
  type PtKind,
  type PtLibFilter,
  type PtSquareCard,
  type PtSquareSite,
  type WashMode,
} from '../../composables/btSquareCache'
import type { PluginStore } from '../../composables/usePluginStore'

/** 选种弹层与 PT 广场共用同一个组件。 */
const PtPickDialog = definePluginAsync(() => import('../common/PtPickDialog.vue'))

const props = withDefaults(
  defineProps<{
    store: PluginStore
    pluginId?: string
    api?: any | null
    toast?: unknown
  }>(),
  { pluginId: '', api: null },
)

const emit = defineEmits<{
  (event: 'openMovie', payload: { number: string; id: string }): void
  (event: 'refreshSide'): void
}>()

const t = hostToast(props.toast as any)

const KIND_TABS: Array<{ key: PtKind; name: string }> = [
  { key: 'all', name: '全部' },
  { key: 'censored', name: '有码' },
  { key: 'uncensored', name: '无码' },
]

const LIB_TABS: Array<{ key: PtLibFilter; name: string }> = [
  { key: 'all', name: '全部' },
  { key: 'unowned', name: '未入库' },
  { key: 'owned', name: '已入库' },
]

type TagKey = 'ai' | 'cnsub' | 'res4k' | 'free'
const TAG_PILLS: Array<{ key: TagKey; label: string }> = [
  { key: 'ai', label: 'AI破解' },
  { key: 'cnsub', label: '中字' },
  { key: 'res4k', label: '4K' },
  { key: 'free', label: '免费' },
]

// ---------- 筛选状态（模块级，切换栏目后保持） ----------

const key = computed(() => btFilterKey(btFilter))
const entry = computed(() => btCache.get(key.value) || null)
const cards = computed<PtSquareCard[]>(() => entry.value?.items || [])
const error = computed(() => String(entry.value?.error || ''))
const hasMore = computed(() => !!entry.value?.hasMore)
const sites = computed<PtSquareSite[]>(() => btSites.value)
const activeSite = computed(() => btFilter.website || '')
const keywordDraft = ref(String(btFilter.keyword || ''))

const busy = ref(false)
const loadingMore = ref(false)

function pickSite(name: string): void {
  btFilter.website = String(name || '')
}

function pickKind(value: PtKind): void {
  btFilter.kind = value
}

function pickLibFilter(value: PtLibFilter): void {
  btFilter.libFilter = value
}

function tagOn(tag: TagKey): boolean {
  return !!btFilter[tag]
}

function toggleTag(tag: TagKey): void {
  btFilter[tag] = !btFilter[tag]
}

function applyKeyword(): void {
  const next = String(keywordDraft.value || '').trim()
  if (next === btFilter.keyword) {
    void reload()
    return
  }
  btFilter.keyword = next
}

// ---------- 取数 ----------

let seq = 0

function buildParams(page: number, fresh: boolean): Record<string, string | number> {
  const params: Record<string, string | number> = { page }
  if (btFilter.website) params.website = btFilter.website
  if (btFilter.kind !== 'all') params.kind = btFilter.kind
  if (btFilter.ai) params.ai = 1
  if (btFilter.cnsub) params.cnsub = 1
  if (btFilter.res4k) params.res4k = 1
  if (btFilter.free) params.free = 1
  if (btFilter.libFilter !== 'all') params.libFilter = btFilter.libFilter
  if (btFilter.keyword) params.keyword = btFilter.keyword
  if (fresh) params.fresh = 1
  return params
}

async function fetchPage(page: number, fresh: boolean, append: boolean): Promise<void> {
  const client = props.api
  if (!client || typeof client.get !== 'function') {
    btCache.set(key.value, { items: [], page: 0, hasMore: false, cachedAt: '', error: '宿主请求器不可用', website: '' })
    return
  }
  const token = ++seq
  if (append) loadingMore.value = true
  else busy.value = true
  try {
    const raw: any = await client.get('plugin/bt-square', { params: buildParams(page, fresh) })
    if (token !== seq) return
    const payload: any = raw && typeof raw === 'object' ? raw : {}
    if (payload.success === false) {
      throw new Error(String(payload.message || 'BT 广场读取失败'))
    }
    const items: PtSquareCard[] = Array.isArray(payload.items) ? payload.items : []
    if (Array.isArray(payload.sites)) btSites.value = payload.sites as PtSquareSite[]
    const resolved = String(payload.website || '')
    const targetKey = key.value
    const previous = btCache.get(targetKey)
    const merged = append && previous ? mergeSquareItems(previous.items, items) : items
    btCache.set(targetKey, {
      items: merged,
      page: Number(payload.page || page) || page,
      hasMore: !!payload.hasMore,
      cachedAt: String(payload.cachedAt || ''),
      error: '',
      website: resolved,
    })
    if (fresh) t?.success?.('列表已更新')
  } catch (err) {
    if (token !== seq) return
    const message = errorText(err)
    if (append) {
      pushBottomToast('warning', '加载下一页失败')
      pushBottomToast('info', message)
      return
    }
    const previous = btCache.get(key.value)
    const kept = !!previous?.items.length
    if (fresh || !kept) {
      pushBottomToast('warning', 'BT 广场读取失败')
      pushBottomToast('info', message)
    }
    btCache.set(key.value, {
      items: previous?.items || [],
      page: previous?.page || 0,
      hasMore: previous?.hasMore || false,
      cachedAt: previous?.cachedAt || '',
      error: kept ? '' : message,
      website: previous?.website || '',
    })
  } finally {
    if (token === seq) {
      busy.value = false
      loadingMore.value = false
    }
  }
}

function ensure(): void {
  if (entry.value) return
  void fetchPage(1, false, false)
}

async function reload(): Promise<void> {
  if (busy.value) return
  await fetchPage(1, true, false)
}

async function loadMore(): Promise<void> {
  if (busy.value || loadingMore.value) return
  const next = Number(entry.value?.page || 0) + 1
  await fetchPage(next, false, true)
}

// ---------- 卡片展示（与 PT 广场同一套口径） ----------

function numberOf(card: PtSquareCard): string {
  return String(card.number || card.key || '')
}

function leadTorrent(card: PtSquareCard) {
  return (card.torrents || [])[0] || null
}

function coverOf(card: PtSquareCard): string {
  return String(card.cover || card.thumb || filledThumbs.value[numberOf(card)] || '')
}

function actorFavorited(card: PtSquareCard): boolean {
  if (card.actorFavorited) return true
  const actor = String(card.actor || '')
  if (!actor) return false
  return (props.store?.favs?.value || []).some(item => item.name === actor)
}

function upgradeOf(card: PtSquareCard): string {
  const hint = String(card.upgradeHint || '')
  if (!card.lib || !hint) return ''
  return hint === '已有同规版' ? '已存同规' : hint
}

function discountOf(card: PtSquareCard): string {
  return String(leadTorrent(card)?.discountLabel || '')
}

function discountClassOf(card: PtSquareCard): string {
  return discountOf(card).toUpperCase() === 'FREE'
    ? 'avh-bt__discount--free'
    : 'avh-bt__discount--cut'
}

function subOf(card: PtSquareCard): string {
  const torrent = leadTorrent(card)
  const raw = String(torrent?.sub || torrent?.title || card.title || '').trim()
  // RSS 采集行的「标题」常就是番号去连字符（SORA-660 → "SORA660"），原样显示等于复读；
  // 这种行改显来源名（Avdb·RSS-Sync）。
  const number = numberOf(card).replace(/[-\s]/g, '').toLowerCase()
  if (!raw || raw.replace(/[-\s]/g, '').toLowerCase() === number) {
    return String(torrent?.site || '')
  }
  return raw
}

/** 采集行没有做种数：卡片元信息行显示「采集时间 · 大小(有则带)」，不画 ⬆N。 */
function metaOf(card: PtSquareCard): string {
  const parts: string[] = []
  const pubdate = String(leadTorrent(card)?.pubdate || '').trim()
  if (pubdate) parts.push(pubdate)
  const size = String(leadTorrent(card)?.size || '')
  if (size && size !== '—') parts.push(size)
  return parts.join(' · ') || '—'
}

// ---------- 下载（单资源直下 / 多条或已入库开选种弹层） ----------

const submitting = ref<Record<string, boolean>>({})
const submitted = ref<Set<string>>(new Set())

function buttonLabel(card: PtSquareCard): string {
  const number = numberOf(card)
  if (submitted.value.has(number)) return '✅ 已提交'
  if (submitting.value[number]) return '⏳ 提交中…'
  const count = (card.torrents || []).length
  return count >= 2 ? `⬇ 选种(${count})` : '⬇ 下载'
}

function buttonDisabled(card: PtSquareCard): boolean {
  const number = numberOf(card)
  return !(card.torrents || []).length || !!submitting.value[number] || submitted.value.has(number)
}

async function downloadDirect(card: PtSquareCard): Promise<void> {
  const number = numberOf(card)
  const torrent = leadTorrent(card)
  if (!number || !torrent || submitting.value[number] || submitted.value.has(number)) return
  submitting.value = { ...submitting.value, [number]: true }
  const res = await submitBtDownload(props.api, String(torrent.token || ''), '')
  const next = { ...submitting.value }
  delete next[number]
  submitting.value = next
  if (!res.ok) {
    pushBottomToast('warning', '下载失败')
    pushBottomToast('info', res.message)
    return
  }
  submitted.value = new Set([...submitted.value, number])
  pushBottomToast('success', res.message || '已提交下载')
  emit('refreshSide')
}

function onDownload(card: PtSquareCard): void {
  if (buttonDisabled(card)) return
  if (card.lib || (card.torrents || []).length >= 2) {
    openPick(card)
    return
  }
  void downloadDirect(card)
}

// ---------- 选种弹层 ----------

const pickOpen = ref(false)
const pickCard = ref<PtSquareCard | null>(null)
const pickRowState = ref<Record<string, 'busy' | 'done'>>({})
const washMode = ref<WashMode>(loadWashMode())

function openPick(card: PtSquareCard): void {
  pickCard.value = card
  pickRowState.value = {}
  washMode.value = loadWashMode()
  pickOpen.value = true
}

function onWashModeChange(mode: WashMode): void {
  washMode.value = mode
  saveWashMode(mode)
}

async function onPickSubmit(payload: { token: string; washMode: WashMode }): Promise<void> {
  const token = String(payload?.token || '')
  if (!token || pickRowState.value[token]) return
  pickRowState.value = { ...pickRowState.value, [token]: 'busy' }
  const mode: WashMode | '' = pickCard.value?.lib ? (payload.washMode || washMode.value) : ''
  const res = await submitBtDownload(props.api, token, mode)
  if (!res.ok) {
    const next = { ...pickRowState.value }
    delete next[token]
    pickRowState.value = next
    pushBottomToast('warning', '下载失败')
    pushBottomToast('info', res.message)
    return
  }
  pickRowState.value = { ...pickRowState.value, [token]: 'done' }
  pushBottomToast('success', res.message || '已提交下载')
  emit('refreshSide')
}

// ---------- 打开选种弹层 ----------

/**
 * 点卡片：**直接开选种弹层**，不进 javdb 详情抽屉（1.0.2-beta.2）。
 *
 * BT 广场的番号很多是 javdb 上没有的（RSS 素人 / FC2 等，实测 200GANA-3479 直接
 * 「找不到番号」）——进抽屉必报「详情抓取失败」，而且抽屉的元数据本来就是 javdb
 * 视角。BT 广场的资源信息（候选规格/大小/采集时间/直下）在选种弹层里是完整的，
 * 自洽于 Avdb；想看某部片的元数据走「站点搜索」或发现榜。
 * 现货快照仍登记：同一番号日后从搜索/榜单打开抽屉时，现货区块能直接读到。
 */
function openCard(card: PtSquareCard): void {
  const number = numberOf(card)
  if (!number) return
  const snapshot = {
    torrents: card.torrents || [],
    lib: card.lib || null,
    versionSummary: card.lib?.versionSummary || '',
  }
  rememberSquare(number, snapshot)
  const compact = number.replace(/[-\s]/g, '')
  if (compact && compact !== number) rememberSquare(compact, snapshot)
  openPick(card)
}

// ---------- 生效点 ----------

watch(key, () => ensure(), { immediate: true })

watch(cards, list => {
  const client = props.api
  if (!client) return
  queueMissingThumbs(
    client,
    list.map(card => ({ number: numberOf(card), thumb: String(card.cover || card.thumb || '') })),
  )
}, { immediate: true })
</script>

<template>
  <div class="avh-bt">
    <div class="avh-bt__toolbar">
      <div v-if="sites.length" class="avh-tabs">
        <button
          v-for="site in sites"
          :key="site.name || '_all'"
          type="button"
          :class="{ 'avh-tabs__on': site.name === activeSite }"
          :title="site.adapterLabel || site.name"
          @click="pickSite(site.name)"
        >{{ site.name || '全部' }}</button>
      </div>

      <div class="avh-tabs">
        <button
          v-for="item in KIND_TABS"
          :key="item.key"
          type="button"
          :class="{ 'avh-tabs__on': item.key === btFilter.kind }"
          @click="pickKind(item.key)"
        >{{ item.name }}</button>
      </div>

      <div class="avh-bt__pills">
        <button
          v-for="item in TAG_PILLS"
          :key="item.key"
          type="button"
          :class="{ 'avh-bt__pill--on': tagOn(item.key) }"
          @click="toggleTag(item.key)"
        >{{ item.label }}</button>
      </div>

      <div class="avh-tabs">
        <button
          v-for="item in LIB_TABS"
          :key="item.key"
          type="button"
          :class="{ 'avh-tabs__on': item.key === btFilter.libFilter }"
          @click="pickLibFilter(item.key)"
        >{{ item.name }}</button>
      </div>

      <div class="avh-bt__spacer" />

      <v-text-field
        v-model="keywordDraft"
        class="avh-bt__q"
        density="compact"
        variant="outlined"
        hide-details
        single-line
        clearable
        autocomplete="off"
        prepend-inner-icon="mdi-magnify"
        placeholder="关键词"
        aria-label="按关键词检索"
        @keydown.enter="applyKeyword"
      />

      <span v-if="cards.length" class="avh-bt__hint">{{ cards.length }} 部</span>

      <v-btn variant="outlined" size="small" :loading="busy" @click="reload">↻ 刷新</v-btn>
    </div>

    <ErrorState
      v-if="error"
      :message="`BT 广场读取失败：${error}`"
      :retrying="busy"
      @retry="reload"
    />

    <PosterGridSkeleton v-else-if="!entry" :count="12" />

    <EmptyState
      v-else-if="!cards.length"
      text="该筛选下暂无资源"
      hint="可切换来源、分类或标签后重试"
    />

    <template v-else>
      <div class="avh-bt__grid">
        <div
          v-for="card in cards"
          :key="numberOf(card)"
          class="avh-bt__card"
          :title="subOf(card)"
          @click="openCard(card)"
        >
          <div class="avh-bt__cover">
            <Thumb variant="thumb" :src="coverOf(card)" :alt="numberOf(card)" :plugin-id="pluginId" />
            <div class="avh-bt__badges">
              <div class="avh-bt__badge-group">
                <span v-if="card.cnsub" class="avh-bt__badge avh-bt__badge--cn">中字</span>
                <span v-if="card.aiUncensored" class="avh-bt__badge avh-bt__badge--ai">AI破解</span>
                <span v-if="card.ltxModel" class="avh-bt__badge avh-bt__badge--ltx">LTX</span>
                <span v-if="card.res4k" class="avh-bt__badge avh-bt__badge--4k">4K</span>
                <span v-if="actorFavorited(card)" class="avh-bt__badge avh-bt__badge--star">⭐</span>
              </div>
              <div class="avh-bt__badge-group avh-bt__badge-group--state">
                <template v-if="card.lib">
                  <span class="avh-bt__badge avh-bt__badge--lib">✔已入库</span>
                  <span v-if="upgradeOf(card)" class="avh-bt__badge avh-bt__badge--up">{{ upgradeOf(card) }}</span>
                </template>
                <template v-else>
                  <span v-if="card.downloading" class="avh-bt__badge avh-bt__badge--dlg">⏬下载中</span>
                  <span v-else-if="card.downloaded" class="avh-bt__badge avh-bt__badge--dl">✔已下载</span>
                </template>
                <span v-if="(card.torrents || []).length > 1" class="avh-bt__badge avh-bt__badge--count">
                  {{ (card.torrents || []).length }} 个资源
                </span>
              </div>
            </div>
          </div>

          <div class="avh-bt__meta">
            <div class="avh-bt__row avh-bt__row--num">
              <b class="avh-bt__num">{{ numberOf(card) }}</b>
              <span v-if="discountOf(card)" class="avh-bt__discount" :class="discountClassOf(card)">
                {{ discountOf(card) }}
              </span>
            </div>
            <div class="avh-bt__sub" :title="subOf(card)">{{ subOf(card) }}</div>
            <div class="avh-bt__row">
              <span class="avh-bt__spec">{{ metaOf(card) }}</span>
              <v-btn
                class="avh-bt__dl"
                variant="flat"
                color="primary"
                size="x-small"
                :loading="!!submitting[numberOf(card)]"
                :disabled="buttonDisabled(card)"
                @click.stop="onDownload(card)"
              >{{ buttonLabel(card) }}</v-btn>
            </div>
          </div>
        </div>
      </div>

      <div class="avh-bt__more">
        <v-btn
          v-if="hasMore"
          variant="outlined"
          size="small"
          :loading="loadingMore"
          :disabled="loadingMore"
          @click="loadMore"
        >加载下一页</v-btn>
        <span v-else class="avh-bt__hint">已全部加载（{{ cards.length }} 部）</span>
      </div>
    </template>

    <PtPickDialog
      v-if="pickOpen"
      v-model="pickOpen"
      :item="pickCard"
      :wash-mode="washMode"
      :row-state="pickRowState"
      @update:wash-mode="onWashModeChange"
      @submit="onPickSubmit"
    />

    <BackToTop />
  </div>
</template>

<style scoped>
/* 筛选栏：与 PT 广场同一套观感（类名前缀 avh-bt） */
.avh-bt__toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.avh-bt__spacer {
  flex: 1;
}

.avh-bt__hint {
  font-size: 12px;
  color: rgba(var(--v-theme-on-surface), 0.5);
  font-variant-numeric: tabular-nums;
}

.avh-tabs {
  display: flex;
  gap: 4px;
  padding: 3px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 8px;
  background: rgba(var(--v-theme-on-surface), 0.04);
}

.avh-tabs button {
  padding: 4px 12px;
  font-size: 12px;
  color: rgba(var(--v-theme-on-surface), 0.5);
  background: none;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
}

.avh-tabs__on {
  color: rgb(var(--v-theme-on-primary)) !important;
  background: rgb(var(--v-theme-primary)) !important;
}

.avh-bt__pills {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.avh-bt__pills button {
  padding: 4px 10px;
  font-size: 12px;
  color: rgba(var(--v-theme-on-surface), 0.6);
  background: none;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.16);
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
}

.avh-bt__pills button:hover {
  border-color: var(--avh-border-hover);
}

.avh-bt__pill--on {
  color: rgb(var(--v-theme-on-primary)) !important;
  border-color: rgb(var(--v-theme-primary)) !important;
  background: rgb(var(--v-theme-primary)) !important;
}

.avh-bt__q {
  flex: 0 1 180px;
  min-width: 120px;
}

.avh-bt__grid {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(auto-fill, minmax(172px, 1fr));
}

.avh-bt__card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  cursor: pointer;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 10px;
  background: rgb(var(--v-theme-surface));
  transition:
    transform 0.28s var(--avh-ease),
    box-shadow 0.28s var(--avh-ease),
    border-color 0.2s ease;
}

.avh-bt__card:hover {
  border-color: var(--avh-border-hover);
  transform: translateY(-3px);
  box-shadow: var(--avh-card-hover-shadow);
}

.avh-bt__cover {
  position: relative;
  aspect-ratio: 377 / 538;
  overflow: hidden;
}

.avh-bt__cover :deep(.avh-thumb) {
  height: 100%;
}

.avh-bt__badges {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 6px;
  pointer-events: none;
}

.avh-bt__badge-group {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.avh-bt__badge-group--state {
  justify-content: flex-end;
}

.avh-bt__badge {
  padding: 1px 6px;
  font-size: 10px;
  border-radius: 4px;
  color: rgb(var(--v-theme-on-primary));
  background: rgba(0, 0, 0, 0.55);
}

.avh-bt__badge--cn {
  background: rgb(var(--v-theme-success));
}

.avh-bt__badge--ai {
  background: rgb(var(--v-theme-primary));
}

.avh-bt__badge--ltx {
  background: rgb(var(--v-theme-info));
}

.avh-bt__badge--4k {
  background: rgb(var(--v-theme-warning));
}

.avh-bt__badge--lib {
  background: rgb(var(--v-theme-success));
}

.avh-bt__badge--up {
  background: rgb(var(--v-theme-warning));
  color: rgb(var(--v-theme-on-warning));
}

.avh-bt__badge--dl {
  background: rgba(0, 0, 0, 0.55);
}

.avh-bt__badge--dlg {
  background: rgb(var(--v-theme-info));
}

.avh-bt__badge--count {
  background: rgba(0, 0, 0, 0.55);
}

.avh-bt__meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 10px 10px;
}

.avh-bt__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.avh-bt__num {
  font-size: 13px;
}

.avh-bt__discount {
  padding: 0 6px;
  font-size: 10px;
  border-radius: 4px;
}

.avh-bt__discount--free {
  color: rgb(var(--v-theme-on-success));
  background: rgb(var(--v-theme-success));
}

.avh-bt__discount--cut {
  color: rgb(var(--v-theme-on-warning));
  background: rgb(var(--v-theme-warning));
}

.avh-bt__sub {
  overflow: hidden;
  font-size: 11px;
  color: rgba(var(--v-theme-on-surface), 0.6);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.avh-bt__spec {
  font-size: 11px;
  color: rgba(var(--v-theme-on-surface), 0.5);
  font-variant-numeric: tabular-nums;
}

.avh-bt__more {
  display: flex;
  justify-content: center;
  padding: 16px 0 6px;
}
</style>
