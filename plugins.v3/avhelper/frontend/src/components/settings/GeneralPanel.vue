<script setup lang="ts">
/**
 * 设置台 · 常规。
 *
 * 切到 `vue` 渲染模式后宿主不再画 `get_form()` 那套 JSON 配置表单，
 * `enabled` / `proxy` / `javdb_bin` / `data_root` 只能在设置台里改 —— 这一栏是它们唯一的入口。
 * 数据归属：宿主配置，点「保存修改」时走 `emit('save', config)`。
 */
import { computed, onMounted, ref } from 'vue'
import { createJavdbAuthChecker } from '../../composables/javdbAuth'
import { createJavdbVersionChecker } from '../../composables/javdbVersion'
import { epochSecondsToMs, formatMoment, type HostConfigDraft } from '../../composables/settingsModel'
import { errorText, hostToast, unwrap, type PluginApi } from '../../composables/usePluginApi'

const props = withDefaults(
  defineProps<{
    config: HostConfigDraft
    enabledKnown: boolean
    api?: PluginApi | null
    toast?: unknown
  }>(),
  { api: null },
)

const emit = defineEmits<{
  /** 打补丁到宿主配置草稿（只传改动的字段）。 */
  (event: 'patch', patch: Partial<HostConfigDraft>): void
}>()

const t = hostToast(props.toast as any)
const { checking: authChecking, state: authState, check: checkAuth } = createJavdbAuthChecker(
  () => props.api,
  t,
)
const { state: versionState, upgrading, refresh: refreshVersion, upgrade } =
  createJavdbVersionChecker(() => props.api, t)

/** 版本 chip：装的就是推荐版 → 绿「最新」；有上游新版 → 橙「有新版」；其余灰显实际版本。 */
const versionChipText = computed(() => {
  const v = versionState.value
  if (!v.loaded) return '未检测'
  if (v.latest && v.installed && v.latest !== v.installed) return '有新版本'
  if (v.installed && v.recommended && v.installed === v.recommended) return '最新'
  return v.installed || '未安装'
})

const versionDetailText = computed(() => {
  const v = versionState.value
  if (!v.loaded) return ''
  const parts = [`已装 ${v.installed || '未知'}`, `推荐 ${v.recommended}`, `下限 ${v.minVersion}`]
  if (v.latest) parts.push(`上游 ${v.latest}`)
  if (!v.managed) parts.push('手工路径：插件不代升级')
  return parts.join(' · ')
})

/* ---------- 账密代登（1.0.1-beta.1 合并旧线） ---------- */

const loginUser = ref('')
const loginPass = ref('')
const loggingIn = ref(false)

async function login(): Promise<void> {
  if (loggingIn.value) return
  const client = props.api
  if (!client || typeof client.post !== 'function') {
    t.warning?.('宿主 api 不可用')
    return
  }
  if (!loginUser.value.trim() || !loginPass.value) {
    t.warning?.('先填账号和密码')
    return
  }
  loggingIn.value = true
  try {
    const res: any = await client.post('plugin/javdb/login', {
      username: loginUser.value.trim(),
      password: loginPass.value,
    })
    const payload = unwrap<any>(res) || {}
    if (payload.success === false) {
      t.warning?.(String(payload.message || '登录失败'))
      return
    }
    t.success?.(String(payload.message || '登录成功'))
    loginPass.value = ''
    // 登录态与版本状态都可能有变：实测刷新一遍
    void checkAuth(true)
    void refreshVersion()
  } catch (err) {
    t.warning?.(`登录失败：${errorText(err)}`)
  } finally {
    loggingIn.value = false
  }
}

/**
 * 登录态 chip 的颜色：Vuetify 只认主题色名，`default` 不是合法值（会渲染成未定义配色），
 * 未检测时不传 color，由组件自己的默认外观兜底。
 */
const authChipColor = computed(() => {
  if (authState.value.status === 'valid') return 'success'
  if (authState.value.status === 'error') return 'error'
  if (authState.value.status === 'invalid' || authState.value.status === 'unavailable') return 'warning'
  return undefined
})

const authChipText = computed(() => {
  switch (authState.value.status) {
    case 'valid':
      return '已登录'
    case 'invalid':
      return '未登录 / 已失效'
    case 'unavailable':
      return '未就绪'
    case 'error':
      return '检测失败'
    default:
      return '未检测'
  }
})

const authTimeText = computed(() => {
  const ms = epochSecondsToMs(authState.value.checkedAt)
  return ms ? formatMoment(ms) : ''
})

onMounted(() => {
  if (props.api && typeof props.api.get === 'function') {
    void checkAuth(false)
    void refreshVersion()
  }
})

function patch<K extends keyof HostConfigDraft>(key: K, value: HostConfigDraft[K]): void {
  emit('patch', { [key]: value } as Partial<HostConfigDraft>)
}
</script>

<template>
  <v-card variant="tonal" class="avh-panel">
    <v-card-item>
      <template #prepend>
        <v-icon icon="mdi-cog-outline" color="primary" />
      </template>
      <v-card-title>常规</v-card-title>
    </v-card-item>

    <v-card-text>
      <v-switch
        :model-value="props.config.enabled"
        color="primary"
        hide-details
        inset
        label="启用插件"
        class="mb-2"
        @update:model-value="(value: any) => patch('enabled', value === true)"
      />
      <p class="text-caption text-medium-emphasis mb-4">
        关闭后定时与手动订阅检查均不执行，界面仍可正常浏览。
      </p>

      <v-text-field
        :model-value="props.config.proxy"
        label="javdb 代理地址"
        placeholder="http://host:port"
        hint="留空直连"
        persistent-hint
        variant="outlined"
        density="comfortable"
        clearable
        class="mb-4"
        @update:model-value="(value: any) => patch('proxy', value ?? '')"
      />

      <v-text-field
        :model-value="props.config.javdb_bin"
        label="javdb 路径"
        placeholder="留空 = 自动下载 / 自动查找"
        hint="留空自动查找"
        persistent-hint
        variant="outlined"
        density="comfortable"
        clearable
        class="mb-4"
        @update:model-value="(value: any) => patch('javdb_bin', value ?? '')"
      />

      <v-text-field
        :model-value="props.config.data_root"
        label="数据目录"
        placeholder="留空 = MP 插件数据目录（/config/plugins/AVHelper）"
        hint="留空使用默认插件目录"
        persistent-hint
        variant="outlined"
        density="comfortable"
        clearable
        @update:model-value="(value: any) => patch('data_root', value ?? '')"
      />

      <v-divider class="my-4" />

      <div class="avh-auth">
        <div class="avh-auth__main">
          <div class="avh-auth__head">
            <span class="text-subtitle-2">JavDB 登录态</span>
            <v-chip :color="authChipColor" variant="tonal" size="x-small" label>
              {{ authChipText }}
            </v-chip>
            <span v-if="authTimeText" class="text-caption text-medium-emphasis">
              检测于 {{ authTimeText }}
            </span>
          </div>
          <div class="text-caption text-medium-emphasis mt-1">
            {{ authState.message }}
          </div>
        </div>
        <v-btn
          variant="outlined"
          size="small"
          prepend-icon="mdi-shield-check-outline"
          :loading="authChecking"
          @click="checkAuth(true)"
        >检测登录态</v-btn>
      </div>

      <!-- 账密代登（1.0.1-beta.1 合并旧线）：账密经 /javdb/login 落 rule kv，日志不回显 -->
      <div class="avh-login mt-3">
        <v-text-field
          v-model="loginUser"
          label="JavDB 账号"
          variant="outlined"
          density="comfortable"
          hide-details
          autocomplete="off"
          class="avh-login__field"
        />
        <v-text-field
          v-model="loginPass"
          label="密码"
          type="password"
          variant="outlined"
          density="comfortable"
          hide-details
          autocomplete="new-password"
          class="avh-login__field"
        />
        <v-btn
          color="primary"
          variant="flat"
          size="small"
          prepend-icon="mdi-login-variant"
          :loading="loggingIn"
          @click="login"
        >登录</v-btn>
      </div>
      <p class="text-caption text-medium-emphasis mt-1">
        账密仅存于插件本地（与 Emby token 同级），登录走已配置的代理；登录失效时点一下即可重登，不用再进容器敲命令。
      </p>

      <v-divider class="my-4" />

      <!-- javdb-cli 版本（1.0.1-beta.1 合并旧线）：下限自动升级 / 上游 latest 一次性提醒 / 手动升级 -->
      <div class="avh-auth">
        <div class="avh-auth__main">
          <div class="avh-auth__head">
            <span class="text-subtitle-2">javdb-cli 版本</span>
            <v-chip variant="tonal" size="x-small" label>{{ versionChipText }}</v-chip>
          </div>
          <div class="text-caption text-medium-emphasis mt-1">
            {{ versionDetailText }}
          </div>
        </div>
        <v-btn
          variant="outlined"
          size="small"
          prepend-icon="mdi-arrow-up-bold-circle-outline"
          :disabled="!versionState.managed || !versionState.ready"
          :loading="upgrading"
          @click="upgrade()"
        >升级</v-btn>
      </div>

      <v-alert
        v-if="authState.status === 'invalid'"
        type="warning"
        variant="tonal"
        density="compact"
        class="text-caption mt-3"
      >
        JavDB 登录态已失效，榜单、搜索与选种会返回鉴权错误。请在容器内执行
        <code>javdb auth login</code> 完成登录后再点击「检测登录态」。
        <div v-if="authState.detail" class="mt-1 text-medium-emphasis">{{ authState.detail }}</div>
      </v-alert>
    </v-card-text>
  </v-card>
</template>

<style scoped>
.avh-panel {
  margin-bottom: 12px;
}

.avh-auth {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.avh-auth__main {
  flex: 1 1 260px;
  min-width: 0;
}

.avh-auth__head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* 账密代登：两个输入框 + 登录按钮一行排开，窄屏换行 */
.avh-login {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.avh-login__field {
  flex: 1 1 180px;
  min-width: 0;
}
</style>
