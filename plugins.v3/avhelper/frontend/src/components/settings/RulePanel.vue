<script setup lang="ts">
/**
 * 设置台 · 下载规则（全局默认规则）。
 *
 * 字段对齐旧界面的「默认规则」弹窗（`ui/views/subs.js` 的 `ruleFieldsHtml`），
 * 只是搬进设置台常驻，不再每次开弹窗。规则由插件自管，点顶条「保存修改」才落库。
 *
 * `minIntervalMin` **只读展示**、`maxPerDay` **封顶 6**：这两个是按用户明确要求定的政策值
 * （每天 ≤6 次、间隔 ≥240 分钟），界面不给放宽入口；后端 `merge_rule()` / `check_allowed()`
 * 还会再夹一道（0.6.0 修：此前每天上限能填 100，写进规则就真按 100 放行）。
 *
 * 搜索范围只回显一行文本，勾选在「选择站点」弹窗里完成（与设置台「搜索站点」栏同一份
 * `rule.sites`，弹窗控件同构，避免两处各自维护一套勾选逻辑）。
 */
import { computed, ref } from 'vue'
import type { RuleState, SiteOption } from '../../composables/settingsModel'
import { POLICY_MAX_PER_DAY, POLICY_MIN_INTERVAL_MIN } from '../../composables/settingsPolicy'

const props = withDefaults(
  defineProps<{
    rule: RuleState
    /** `/bootstrap.check.minIntervalMin`（拿不到时按政策固定值展示）。 */
    policyMinInterval: number
    /** 搜索范围站点数（与 `rule.sites` 同源；站点名列表拿不到时用它回显条数）。 */
    siteScopeCount: number
    /** 宿主索引器清单（`/bootstrap.sites`），供「选择站点」弹窗使用。 */
    siteOptions?: SiteOption[]
    /** 站点清单是否已经拿到（区分「没选」与「还没加载」）。 */
    sitesLoaded?: boolean
  }>(),
  { siteOptions: () => [], sitesLoaded: false },
)

const emit = defineEmits<{
  (event: 'patch', patch: Partial<RuleState>): void
}>()

const RES_OPTIONS = [
  { value: '1080p', label: '1080P 优先' },
  { value: '2160p', label: '4K 优先' },
  { value: 'only4k', label: '仅 4K' },
] as const

/** 「允许 4K 择优」只在「1080P 优先」下有意义（另两档本身就是 4K 口径）。 */
const allow4kMatters = computed(() => props.rule.res === '1080p')

function patch<K extends keyof RuleState>(key: K, value: RuleState[K]): void {
  emit('patch', { [key]: value } as Partial<RuleState>)
}

/** 数字输入：空串/非法先按 0 显示，真正归一交给草稿层（保存时再 floor + 兜底）。 */
function patchNumber(key: 'minSeeders' | 'maxPerDay', raw: string): void {
  const parsed = Number.parseInt(raw, 10)
  patch(key, Number.isFinite(parsed) ? parsed : 0)
}

/** 每日检查上限：**封顶政策值**（用户可往下调，不许往上放宽）。 */
function patchMaxPerDay(raw: string): void {
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed)) {
    patch('maxPerDay', POLICY_MAX_PER_DAY)
    return
  }
  patch('maxPerDay', Math.min(Math.max(parsed, 1), POLICY_MAX_PER_DAY))
}

/* ---------- 资源源顺序（1.0.1-beta.1）：PT 段没命中后逐级找，顺序用户自定 ---------- */

const SOURCE_LABELS: Record<string, string> = {
  pt: 'PT 站点搜索',
  avdb: 'Avdb 本地库',
  javdb: 'javdb 磁力兜底',
}

const sourceItems = computed(() =>
  (props.rule.sourceOrder || []).map(id => ({ id, label: SOURCE_LABELS[id] || id })))

/** 上移/下移一级；后端 `_source_order()` 会补缺项，这里只管把用户排的顺序存进去。 */
function moveSource(id: string, delta: number): void {
  const list = [...(props.rule.sourceOrder || [])]
  const i = list.indexOf(id)
  const j = i + delta
  if (i < 0 || j < 0 || j >= list.length) return
  list.splice(j, 0, list.splice(i, 1)[0])
  patch('sourceOrder', list)
}

/* ---------- 破解关键字词表（1.0.1-beta.1 合并旧线 FEAT-01） ---------- */

const crackInput = ref('')

/** 回车/点加号落一个词：去空白、大小写去重（后端 `clean_keywords()` 还会再洗一道）。 */
function addCrackKeyword(): void {
  const text = crackInput.value.trim()
  if (!text) return
  const list = [...(props.rule.crackKeywords || [])]
  if (!list.some(item => item.toLowerCase() === text.toLowerCase())) list.push(text)
  patch('crackKeywords', list)
  crackInput.value = ''
}

function removeCrackKeyword(word: string): void {
  patch('crackKeywords', (props.rule.crackKeywords || []).filter(item => item !== word))
}

/* ---------- 搜索范围回显与站点选择 ---------- */

/** 搜索范围单行文本：空表 = 全部已配置站点。 */
const scopeText = computed(() => {
  const names = props.rule.sites || []
  if (names.length) return names.join('、')
  return props.siteScopeCount > 0 ? `限 ${props.siteScopeCount} 站` : '全部已配置站点'
})

const pickOpen = ref(false)
const pickQuery = ref('')
const pickDraft = ref<string[]>([])

const filteredOptions = computed(() => {
  const keyword = pickQuery.value.trim().toLowerCase()
  const list = (props.siteOptions || []).filter(item => item.name)
  if (!keyword) return list
  return list.filter(item =>
    `${item.name} ${item.adapter || ''} ${item.adapterLabel || ''}`.toLowerCase().includes(keyword),
  )
})

function openPick(): void {
  pickDraft.value = [...(props.rule.sites || [])]
  pickQuery.value = ''
  pickOpen.value = true
}

function pickToggle(name: string): void {
  const index = pickDraft.value.indexOf(name)
  if (index >= 0) pickDraft.value.splice(index, 1)
  else pickDraft.value.push(name)
}

/** 全选只作用于当前筛选结果，便于先按名字筛再批量勾选。 */
function pickAll(): void {
  const names = filteredOptions.value.map(item => item.name)
  pickDraft.value = Array.from(new Set([...pickDraft.value, ...names]))
}

function pickNone(): void {
  const names = new Set(filteredOptions.value.map(item => item.name))
  pickDraft.value = pickDraft.value.filter(name => !names.has(name))
}

/** 确定：顺序按站点清单排，勾选顺序不影响落库内容。 */
function pickConfirm(): void {
  const order = new Map((props.siteOptions || []).map((item, index) => [item.name, index]))
  patch('sites', [...pickDraft.value].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0)))
  pickOpen.value = false
}
</script>

<template>
  <v-card variant="tonal" class="avh-panel">
    <v-card-item>
      <template #prepend>
        <v-icon icon="mdi-filter-cog" color="primary" />
      </template>
      <v-card-title>下载规则</v-card-title>
    </v-card-item>

    <v-card-text>
      <div class="text-caption text-medium-emphasis mb-1">分辨率策略</div>
      <v-btn-toggle
        :model-value="props.rule.res"
        mandatory
        density="comfortable"
        variant="outlined"
        color="primary"
        class="mb-4"
        @update:model-value="(value: any) => value && patch('res', value)"
      >
        <v-btn
          v-for="option in RES_OPTIONS"
          :key="option.value"
          :value="option.value"
        >{{ option.label }}</v-btn>
      </v-btn-toggle>
      <v-switch
        :model-value="props.rule.mustCnsub"
        color="primary"
        hide-details
        inset
        label="必须中文字幕"
        class="mb-3"
        @update:model-value="(value: any) => patch('mustCnsub', value === true)"
      />

      <v-switch
        :model-value="props.rule.preferUncensored"
        color="primary"
        hide-details
        inset
        label="破解 / 无码版优先"
        class="mb-1"
        @update:model-value="(value: any) => patch('preferUncensored', value === true)"
      />

      <v-switch
        :model-value="props.rule.preferAiUncensored"
        color="primary"
        hide-details
        inset
        label="AI 破解（LTX）优先"
        class="mb-3"
        @update:model-value="(value: any) => patch('preferAiUncensored', value === true)"
      />

      <v-switch
        :model-value="props.rule.allow4k"
        color="primary"
        hide-details
        inset
        :disabled="!allow4kMatters"
        label="允许 4K 择优"
        class="mb-3"
        @update:model-value="(value: any) => patch('allow4k', value === true)"
      />

      <div class="avh-grid mb-3">
        <v-text-field
          :model-value="String(props.rule.minSeeders)"
          type="number"
          min="0"
          label="做种数下限"
          hint="低于此值不下载"
          persistent-hint
          variant="outlined"
          density="comfortable"
          @update:model-value="(value: any) => patchNumber('minSeeders', String(value ?? ''))"
        />
        <v-text-field
          :model-value="String(props.rule.maxPerDay)"
          type="number"
          min="1"
          :max="POLICY_MAX_PER_DAY"
          label="每日检查上限"
          :hint="`最多 ${POLICY_MAX_PER_DAY} 次/天`"
          persistent-hint
          variant="outlined"
          density="comfortable"
          @update:model-value="(value: any) => patchMaxPerDay(String(value ?? ''))"
        />
        <v-text-field
          :model-value="String(props.policyMinInterval || POLICY_MIN_INTERVAL_MIN)"
          label="检查间隔下限（分钟，只读）"
          variant="outlined"
          density="comfortable"
          readonly
          disabled
        />
      </div>

      <div class="text-caption text-medium-emphasis mb-1">资源源顺序（前一级没命中才找后一级）</div>
      <div class="avh-sources mb-2">
        <div
          v-for="(item, index) in sourceItems"
          :key="item.id"
          class="avh-sources__row"
        >
          <span class="avh-sources__rank text-caption text-medium-emphasis">{{ index + 1 }}</span>
          <span class="text-body-2">{{ item.label }}</span>
          <v-spacer />
          <v-btn
            icon="mdi-arrow-up"
            size="x-small"
            variant="text"
            :disabled="index === 0"
            aria-label="上移"
            @click="moveSource(item.id, -1)"
          />
          <v-btn
            icon="mdi-arrow-down"
            size="x-small"
            variant="text"
            :disabled="index === sourceItems.length - 1"
            aria-label="下移"
            @click="moveSource(item.id, 1)"
          />
        </div>
      </div>
      <p class="text-caption text-medium-emphasis mb-3">
        逐级早停：某一级找到合格候选就不再往后找。把「Avdb 本地库」拖到最前 = 优先用你自己的 40w 磁力库（纯本地检索，最快）。
      </p>

      <v-switch
        :model-value="props.rule.avdbEnabled"
        color="primary"
        hide-details
        inset
        label="启用 Avdb 本地磁力库"
        class="mb-2"
        @update:model-value="(value: any) => patch('avdbEnabled', value === true)"
      />
      <div class="avh-grid mb-3">
        <v-text-field
          :model-value="props.rule.avdbUrl"
          label="Avdb 地址"
          placeholder="http://192.168.1.173:9010"
          variant="outlined"
          density="comfortable"
          clearable
          hide-details
          @update:model-value="(value: any) => patch('avdbUrl', value ?? '')"
        />
        <v-text-field
          :model-value="props.rule.avdbApiKey"
          label="Avdb API 令牌"
          type="password"
          placeholder="Avdb 后台 → 令牌管理生成"
          variant="outlined"
          density="comfortable"
          clearable
          hide-details
          @update:model-value="(value: any) => patch('avdbApiKey', value ?? '')"
        />
        <v-text-field
          :model-value="props.rule.avdbToken"
          label="Avdb 登录令牌（JWT，BT 广场用）"
          type="password"
          placeholder="粘一次即可，长期有效；账密可留空"
          variant="outlined"
          density="comfortable"
          clearable
          hide-details
          autocomplete="off"
          @update:model-value="(value: any) => patch('avdbToken', value ?? '')"
        />
        <v-text-field
          :model-value="props.rule.avdbPass"
          label="Avdb 密码（兜底自动登录）"
          type="password"
          placeholder="没给令牌时用密码现登换 token"
          variant="outlined"
          density="comfortable"
          clearable
          hide-details
          autocomplete="new-password"
          @update:model-value="(value: any) => patch('avdbPass', value ?? '')"
        />
      </div>
      <p class="text-caption text-medium-emphasis mb-3">
        地址 + API 令牌供资源源（候选注入）使用；「BT 广场」的最新采集列表要**登录 JWT**：
        优先填登录令牌（浏览器 F12 → 应用 → localStorage 里的 token，或填密码让插件自动
        登录换取）——Avdb 的 JWT 无过期时间，粘一次长期有效；账号留空即可（默认单密码模式）。
        全部只存本地、日志不回显。
      </p>

      <v-switch
        :model-value="props.rule.btFallback"
        color="primary"
        hide-details
        inset
        label="javdb 磁力兜底"
        class="mb-3"
        @update:model-value="(value: any) => patch('btFallback', value === true)"
      />

      <!-- 破解关键字词表：命中 +24，压过 AI 破解 +16 / 泛破解 +14 -->
      <div class="text-caption text-medium-emphasis mb-1">破解关键字词表</div>
      <div class="d-flex align-center mb-2">
        <v-text-field
          v-model="crackInput"
          label="加一个关键字（如 LTX、ExoticaZ 组名）"
          variant="outlined"
          density="comfortable"
          hide-details
          clearable
          class="flex-grow-1"
          @keyup.enter="addCrackKeyword"
          @click:clear="() => { crackInput = '' }"
        />
        <v-btn
          color="primary"
          variant="tonal"
          size="small"
          prepend-icon="mdi-plus"
          class="ms-2"
          @click="addCrackKeyword"
        >添加</v-btn>
      </div>
      <div v-if="(props.rule.crackKeywords || []).length" class="mb-2">
        <v-chip
          v-for="word in props.rule.crackKeywords"
          :key="word"
          closable
          size="small"
          variant="tonal"
          color="primary"
          class="me-2 mb-1"
          @click:close="removeCrackKeyword(word)"
        >{{ word }}</v-chip>
      </div>
      <v-switch
        :model-value="props.rule.requireCrackKeyword"
        color="primary"
        hide-details
        inset
        label="必须命中关键字（硬门槛，词表非空才生效）"
        class="mb-3"
        @update:model-value="(value: any) => patch('requireCrackKeyword', value === true)"
      />

      <div class="text-caption text-medium-emphasis mb-1">命中之后</div>
      <v-btn-toggle
        :model-value="props.rule.trigger"
        mandatory
        density="comfortable"
        variant="outlined"
        color="primary"
        class="mb-4"
        @update:model-value="(value: any) => value && patch('trigger', value)"
      >
        <v-btn value="notify">仅通知</v-btn>
        <v-btn value="auto">自动下载</v-btn>
      </v-btn-toggle>

      <div class="avh-scope">
        <div class="text-caption text-medium-emphasis">搜索范围</div>
        <div class="avh-scope__text text-body-2">{{ scopeText }}</div>
        <v-btn
          size="small"
          variant="tonal"
          color="primary"
          prepend-icon="mdi-checkbox-multiple-marked-outline"
          @click="openPick"
        >选择站点</v-btn>
      </div>
    </v-card-text>
  </v-card>

  <!-- 选择站点：写入 `rule.sites`，由顶条「保存修改」统一提交 -->
  <v-dialog v-model="pickOpen" max-width="640" scrollable attach="body">
    <v-card>
      <v-card-title class="d-flex align-center">
        <v-icon icon="mdi-checkbox-multiple-marked-outline" color="primary" class="me-2" />
        选择站点
      </v-card-title>
      <v-card-subtitle>不勾任何站点 = 搜索全部已配置站点（{{ (props.siteOptions || []).length }} 个）</v-card-subtitle>
      <v-card-text>
        <v-text-field
          v-model="pickQuery"
          label="按名字筛选"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          density="compact"
          clearable
          hide-details
          class="mb-3"
        />
        <div class="d-flex align-center mb-2">
          <v-btn size="small" variant="text" @click="pickAll">全选（当前筛选）</v-btn>
          <v-btn size="small" variant="text" @click="pickNone">全不选（当前筛选）</v-btn>
          <v-spacer />
          <span class="text-caption text-medium-emphasis">已选 {{ pickDraft.length }}</span>
        </div>
        <v-divider class="mb-1" />
        <div class="avh-list">
          <v-checkbox
            v-for="item in filteredOptions"
            :key="item.name"
            :model-value="pickDraft.includes(item.name)"
            :label="item.name"
            density="compact"
            hide-details
            color="primary"
            @update:model-value="() => pickToggle(item.name)"
          >
            <template #append>
              <span class="text-caption text-medium-emphasis">{{ item.adapterLabel || item.adapter || '' }}</span>
            </template>
          </v-checkbox>
          <div v-if="!filteredOptions.length" class="text-caption text-medium-emphasis pa-2">
            {{ props.sitesLoaded ? '没有匹配的站点。' : '站点清单尚未读到。' }}
          </div>
        </div>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="pickOpen = false">取消</v-btn>
        <v-btn color="primary" variant="flat" @click="pickConfirm">确定</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.avh-panel {
  margin-bottom: 12px;
}

.avh-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px 16px;
}

/* 搜索范围：单行只读文本 + 「选择站点」按钮 */
.avh-scope {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

/* 资源源顺序：序号 + 名称 + 上下移按钮的紧凑行 */
.avh-sources {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.avh-sources__row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 8px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
}

.avh-sources__rank {
  width: 16px;
  text-align: center;
}

.avh-scope__text {
  flex: 1 1 200px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* 站点弹窗内的勾选清单：超出高度后在弹窗内滚动 */
.avh-list {
  max-height: 46vh;
  overflow-y: auto;
}
</style>
