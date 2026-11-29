const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./PtPickDialog-CuKTh54S.js","./__federation_fn_import-JrT3xvdd.js","./_plugin-vue_export-helper-pcqpp-6-.js","./PtPickDialog-DG6VVZcz.css"])))=>i.map(i=>d[i]);
import { d as definePluginAsync, _ as __vitePreload } from './asyncComponent-alp3j8FM.js';
import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { B as BackToTop } from './BackToTop-Ci3Yc2oz.js';
import { E as EmptyState } from './EmptyState-DuRTDA3Y.js';
import { E as ErrorState } from './ErrorState-Ced5lvcW.js';
import { P as PosterGridSkeleton } from './PosterGridSkeleton-C7hkBG4A.js';
import { T as Thumb } from './Thumb-C4HFrb3I.js';
import { q as queueMissingThumbs, f as filledThumbs } from './common-Dt36kS2U.js';
import { p as pushBottomToast } from './bottomToast-BaSx_bbH.js';
import { e as errorText, u as unwrap, h as hostToast } from './usePluginApi-BjaE5nzs.js';
import { f as filterKey, l as loadWashMode, c as saveWashMode, r as rememberSquare, m as mergeSquareItems } from './ptSquareCache-bbn6aNG3.js';
import { _ as _export_sfc } from './_plugin-vue_export-helper-pcqpp-6-.js';

const {reactive,ref: ref$1} = await importShared('vue');
const btFilter = reactive({
  website: "",
  kind: "all",
  ai: false,
  cnsub: false,
  res4k: false,
  free: false,
  libFilter: "all",
  keyword: ""
});
function btFilterKey(state = btFilter) {
  const value = state || btFilter;
  return filterKey({
    site: value.website,
    kind: value.kind,
    ai: value.ai,
    cnsub: value.cnsub,
    res4k: value.res4k,
    free: value.free,
    libFilter: value.libFilter,
    keyword: value.keyword
  });
}
const btCache = reactive(/* @__PURE__ */ new Map());
const btSites = ref$1([]);
async function submitBtDownload(api, token, washMode = "") {
  const ticket = String(token || "").trim();
  if (!ticket) return { ok: false, message: "资源票据为空，请刷新列表后重试", data: {} };
  const client = api;
  if (!client || typeof client.post !== "function") {
    return { ok: false, message: "宿主请求器不可用", data: {} };
  }
  let raw;
  try {
    raw = await client.post("plugin/bt-square/download", { token: ticket, washMode: washMode || "" });
  } catch (err) {
    return { ok: false, message: `提交下载失败：${errorText(err)}`, data: {} };
  }
  const payload = unwrap(raw) || {};
  const data = payload && typeof payload === "object" ? payload : {};
  if (data.success === false || data.ok === false) {
    return { ok: false, message: String(data.message || "提交下载失败，请刷新列表后重试"), data };
  }
  return { ok: true, message: String(data.message || "已提交下载"), data };
}

const {defineComponent:_defineComponent} = await importShared('vue');

const {renderList:_renderList,Fragment:_Fragment,openBlock:_openBlock,createElementBlock:_createElementBlock,toDisplayString:_toDisplayString,normalizeClass:_normalizeClass,createCommentVNode:_createCommentVNode,unref:_unref,createElementVNode:_createElementVNode,resolveComponent:_resolveComponent,withKeys:_withKeys,createVNode:_createVNode,createTextVNode:_createTextVNode,withCtx:_withCtx,createBlock:_createBlock,withModifiers:_withModifiers} = await importShared('vue');

const _hoisted_1 = { class: "avh-bt" };
const _hoisted_2 = { class: "avh-bt__toolbar" };
const _hoisted_3 = {
  key: 0,
  class: "avh-tabs"
};
const _hoisted_4 = ["title", "onClick"];
const _hoisted_5 = { class: "avh-tabs" };
const _hoisted_6 = ["onClick"];
const _hoisted_7 = { class: "avh-bt__pills" };
const _hoisted_8 = ["onClick"];
const _hoisted_9 = { class: "avh-tabs" };
const _hoisted_10 = ["onClick"];
const _hoisted_11 = {
  key: 1,
  class: "avh-bt__hint"
};
const _hoisted_12 = { class: "avh-bt__grid" };
const _hoisted_13 = ["title", "onClick"];
const _hoisted_14 = { class: "avh-bt__cover" };
const _hoisted_15 = { class: "avh-bt__badges" };
const _hoisted_16 = { class: "avh-bt__badge-group" };
const _hoisted_17 = {
  key: 0,
  class: "avh-bt__badge avh-bt__badge--cn"
};
const _hoisted_18 = {
  key: 1,
  class: "avh-bt__badge avh-bt__badge--ai"
};
const _hoisted_19 = {
  key: 2,
  class: "avh-bt__badge avh-bt__badge--ltx"
};
const _hoisted_20 = {
  key: 3,
  class: "avh-bt__badge avh-bt__badge--4k"
};
const _hoisted_21 = {
  key: 4,
  class: "avh-bt__badge avh-bt__badge--star"
};
const _hoisted_22 = { class: "avh-bt__badge-group avh-bt__badge-group--state" };
const _hoisted_23 = {
  key: 0,
  class: "avh-bt__badge avh-bt__badge--up"
};
const _hoisted_24 = {
  key: 0,
  class: "avh-bt__badge avh-bt__badge--dlg"
};
const _hoisted_25 = {
  key: 1,
  class: "avh-bt__badge avh-bt__badge--dl"
};
const _hoisted_26 = {
  key: 2,
  class: "avh-bt__badge avh-bt__badge--count"
};
const _hoisted_27 = { class: "avh-bt__meta" };
const _hoisted_28 = { class: "avh-bt__row avh-bt__row--num" };
const _hoisted_29 = { class: "avh-bt__num" };
const _hoisted_30 = ["title"];
const _hoisted_31 = { class: "avh-bt__row" };
const _hoisted_32 = { class: "avh-bt__spec" };
const _hoisted_33 = { class: "avh-bt__more" };
const _hoisted_34 = {
  key: 1,
  class: "avh-bt__hint"
};
const {computed,ref,watch} = await importShared('vue');
const _sfc_main = /* @__PURE__ */ _defineComponent({
  __name: "BtSquareView",
  props: {
    store: {},
    pluginId: { default: "" },
    api: { default: null },
    toast: {}
  },
  emits: ["openMovie", "refreshSide"],
  setup(__props, { emit: __emit }) {
    const PtPickDialog = definePluginAsync(() => __vitePreload(() => import('./PtPickDialog-CuKTh54S.js'),true?__vite__mapDeps([0,1,2,3]):void 0,import.meta.url));
    const props = __props;
    const emit = __emit;
    const t = hostToast(props.toast);
    const KIND_TABS = [
      { key: "all", name: "全部" },
      { key: "censored", name: "有码" },
      { key: "uncensored", name: "无码" }
    ];
    const LIB_TABS = [
      { key: "all", name: "全部" },
      { key: "unowned", name: "未入库" },
      { key: "owned", name: "已入库" }
    ];
    const TAG_PILLS = [
      { key: "ai", label: "AI破解" },
      { key: "cnsub", label: "中字" },
      { key: "res4k", label: "4K" },
      { key: "free", label: "免费" }
    ];
    const key = computed(() => btFilterKey(btFilter));
    const entry = computed(() => btCache.get(key.value) || null);
    const cards = computed(() => entry.value?.items || []);
    const error = computed(() => String(entry.value?.error || ""));
    const hasMore = computed(() => !!entry.value?.hasMore);
    const sites = computed(() => btSites.value);
    const activeSite = computed(() => btFilter.website || "");
    const keywordDraft = ref(String(btFilter.keyword || ""));
    const busy = ref(false);
    const loadingMore = ref(false);
    function pickSite(name) {
      btFilter.website = String(name || "");
    }
    function pickKind(value) {
      btFilter.kind = value;
    }
    function pickLibFilter(value) {
      btFilter.libFilter = value;
    }
    function tagOn(tag) {
      return !!btFilter[tag];
    }
    function toggleTag(tag) {
      btFilter[tag] = !btFilter[tag];
    }
    function applyKeyword() {
      const next = String(keywordDraft.value || "").trim();
      if (next === btFilter.keyword) {
        void reload();
        return;
      }
      btFilter.keyword = next;
    }
    let seq = 0;
    function buildParams(page, fresh) {
      const params = { page };
      if (btFilter.website) params.website = btFilter.website;
      if (btFilter.kind !== "all") params.kind = btFilter.kind;
      if (btFilter.ai) params.ai = 1;
      if (btFilter.cnsub) params.cnsub = 1;
      if (btFilter.res4k) params.res4k = 1;
      if (btFilter.free) params.free = 1;
      if (btFilter.libFilter !== "all") params.libFilter = btFilter.libFilter;
      if (btFilter.keyword) params.keyword = btFilter.keyword;
      if (fresh) params.fresh = 1;
      return params;
    }
    async function fetchPage(page, fresh, append) {
      const client = props.api;
      if (!client || typeof client.get !== "function") {
        btCache.set(key.value, { items: [], page: 0, hasMore: false, cachedAt: "", error: "宿主请求器不可用", website: "" });
        return;
      }
      const token = ++seq;
      if (append) loadingMore.value = true;
      else busy.value = true;
      try {
        const raw = await client.get("plugin/bt-square", { params: buildParams(page, fresh) });
        if (token !== seq) return;
        const payload = raw && typeof raw === "object" ? raw : {};
        if (payload.success === false) {
          throw new Error(String(payload.message || "BT 广场读取失败"));
        }
        const items = Array.isArray(payload.items) ? payload.items : [];
        if (Array.isArray(payload.sites)) btSites.value = payload.sites;
        const resolved = String(payload.website || "");
        const targetKey = key.value;
        const previous = btCache.get(targetKey);
        const merged = append && previous ? mergeSquareItems(previous.items, items) : items;
        btCache.set(targetKey, {
          items: merged,
          page: Number(payload.page || page) || page,
          hasMore: !!payload.hasMore,
          cachedAt: String(payload.cachedAt || ""),
          error: "",
          website: resolved
        });
        if (fresh) t?.success?.("列表已更新");
      } catch (err) {
        if (token !== seq) return;
        const message = errorText(err);
        if (append) {
          pushBottomToast("warning", "加载下一页失败");
          pushBottomToast("info", message);
          return;
        }
        const previous = btCache.get(key.value);
        const kept = !!previous?.items.length;
        if (fresh || !kept) {
          pushBottomToast("warning", "BT 广场读取失败");
          pushBottomToast("info", message);
        }
        btCache.set(key.value, {
          items: previous?.items || [],
          page: previous?.page || 0,
          hasMore: previous?.hasMore || false,
          cachedAt: previous?.cachedAt || "",
          error: kept ? "" : message,
          website: previous?.website || ""
        });
      } finally {
        if (token === seq) {
          busy.value = false;
          loadingMore.value = false;
        }
      }
    }
    function ensure() {
      if (entry.value) return;
      void fetchPage(1, false, false);
    }
    async function reload() {
      if (busy.value) return;
      await fetchPage(1, true, false);
    }
    async function loadMore() {
      if (busy.value || loadingMore.value) return;
      const next = Number(entry.value?.page || 0) + 1;
      await fetchPage(next, false, true);
    }
    function numberOf(card) {
      return String(card.number || card.key || "");
    }
    function leadTorrent(card) {
      return (card.torrents || [])[0] || null;
    }
    function coverOf(card) {
      return String(card.cover || card.thumb || filledThumbs.value[numberOf(card)] || "");
    }
    function actorFavorited(card) {
      if (card.actorFavorited) return true;
      const actor = String(card.actor || "");
      if (!actor) return false;
      return (props.store?.favs?.value || []).some((item) => item.name === actor);
    }
    function upgradeOf(card) {
      const hint = String(card.upgradeHint || "");
      if (!card.lib || !hint) return "";
      return hint === "已有同规版" ? "已存同规" : hint;
    }
    function discountOf(card) {
      return String(leadTorrent(card)?.discountLabel || "");
    }
    function discountClassOf(card) {
      return discountOf(card).toUpperCase() === "FREE" ? "avh-bt__discount--free" : "avh-bt__discount--cut";
    }
    function subOf(card) {
      const torrent = leadTorrent(card);
      const raw = String(torrent?.sub || torrent?.title || card.title || "").trim();
      const number = numberOf(card).replace(/[-\s]/g, "").toLowerCase();
      if (!raw || raw.replace(/[-\s]/g, "").toLowerCase() === number) {
        return String(torrent?.site || "");
      }
      return raw;
    }
    function metaOf(card) {
      const parts = [];
      const pubdate = String(leadTorrent(card)?.pubdate || "").trim();
      if (pubdate) parts.push(pubdate);
      const size = String(leadTorrent(card)?.size || "");
      if (size && size !== "—") parts.push(size);
      return parts.join(" · ") || "—";
    }
    const submitting = ref({});
    const submitted = ref(/* @__PURE__ */ new Set());
    function buttonLabel(card) {
      const number = numberOf(card);
      if (submitted.value.has(number)) return "✅ 已提交";
      if (submitting.value[number]) return "⏳ 提交中…";
      const count = (card.torrents || []).length;
      return count >= 2 ? `⬇ 选种(${count})` : "⬇ 下载";
    }
    function buttonDisabled(card) {
      const number = numberOf(card);
      return !(card.torrents || []).length || !!submitting.value[number] || submitted.value.has(number);
    }
    async function downloadDirect(card) {
      const number = numberOf(card);
      const torrent = leadTorrent(card);
      if (!number || !torrent || submitting.value[number] || submitted.value.has(number)) return;
      submitting.value = { ...submitting.value, [number]: true };
      const res = await submitBtDownload(props.api, String(torrent.token || ""), "");
      const next = { ...submitting.value };
      delete next[number];
      submitting.value = next;
      if (!res.ok) {
        pushBottomToast("warning", "下载失败");
        pushBottomToast("info", res.message);
        return;
      }
      submitted.value = /* @__PURE__ */ new Set([...submitted.value, number]);
      pushBottomToast("success", res.message || "已提交下载");
      emit("refreshSide");
    }
    function onDownload(card) {
      if (buttonDisabled(card)) return;
      if (card.lib || (card.torrents || []).length >= 2) {
        openPick(card);
        return;
      }
      void downloadDirect(card);
    }
    const pickOpen = ref(false);
    const pickCard = ref(null);
    const pickRowState = ref({});
    const washMode = ref(loadWashMode());
    function openPick(card) {
      pickCard.value = card;
      pickRowState.value = {};
      washMode.value = loadWashMode();
      pickOpen.value = true;
    }
    function onWashModeChange(mode) {
      washMode.value = mode;
      saveWashMode(mode);
    }
    async function onPickSubmit(payload) {
      const token = String(payload?.token || "");
      if (!token || pickRowState.value[token]) return;
      pickRowState.value = { ...pickRowState.value, [token]: "busy" };
      const mode = pickCard.value?.lib ? payload.washMode || washMode.value : "";
      const res = await submitBtDownload(props.api, token, mode);
      if (!res.ok) {
        const next = { ...pickRowState.value };
        delete next[token];
        pickRowState.value = next;
        pushBottomToast("warning", "下载失败");
        pushBottomToast("info", res.message);
        return;
      }
      pickRowState.value = { ...pickRowState.value, [token]: "done" };
      pushBottomToast("success", res.message || "已提交下载");
      emit("refreshSide");
    }
    function openCard(card) {
      const number = numberOf(card);
      if (!number) return;
      const snapshot = {
        torrents: card.torrents || [],
        lib: card.lib || null,
        versionSummary: card.lib?.versionSummary || ""
      };
      rememberSquare(number, snapshot);
      const compact = number.replace(/[-\s]/g, "");
      if (compact && compact !== number) rememberSquare(compact, snapshot);
      openPick(card);
    }
    watch(key, () => ensure(), { immediate: true });
    watch(cards, (list) => {
      const client = props.api;
      if (!client) return;
      queueMissingThumbs(
        client,
        list.map((card) => ({ number: numberOf(card), thumb: String(card.cover || card.thumb || "") }))
      );
    }, { immediate: true });
    return (_ctx, _cache) => {
      const _component_v_text_field = _resolveComponent("v-text-field");
      const _component_v_btn = _resolveComponent("v-btn");
      return _openBlock(), _createElementBlock("div", _hoisted_1, [
        _createElementVNode("div", _hoisted_2, [
          sites.value.length ? (_openBlock(), _createElementBlock("div", _hoisted_3, [
            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(sites.value, (site) => {
              return _openBlock(), _createElementBlock("button", {
                key: site.name || "_all",
                type: "button",
                class: _normalizeClass({ "avh-tabs__on": site.name === activeSite.value }),
                title: site.adapterLabel || site.name,
                onClick: ($event) => pickSite(site.name)
              }, _toDisplayString(site.name || "全部"), 11, _hoisted_4);
            }), 128))
          ])) : _createCommentVNode("", true),
          _createElementVNode("div", _hoisted_5, [
            (_openBlock(), _createElementBlock(_Fragment, null, _renderList(KIND_TABS, (item) => {
              return _createElementVNode("button", {
                key: item.key,
                type: "button",
                class: _normalizeClass({ "avh-tabs__on": item.key === _unref(btFilter).kind }),
                onClick: ($event) => pickKind(item.key)
              }, _toDisplayString(item.name), 11, _hoisted_6);
            }), 64))
          ]),
          _createElementVNode("div", _hoisted_7, [
            (_openBlock(), _createElementBlock(_Fragment, null, _renderList(TAG_PILLS, (item) => {
              return _createElementVNode("button", {
                key: item.key,
                type: "button",
                class: _normalizeClass({ "avh-bt__pill--on": tagOn(item.key) }),
                onClick: ($event) => toggleTag(item.key)
              }, _toDisplayString(item.label), 11, _hoisted_8);
            }), 64))
          ]),
          _createElementVNode("div", _hoisted_9, [
            (_openBlock(), _createElementBlock(_Fragment, null, _renderList(LIB_TABS, (item) => {
              return _createElementVNode("button", {
                key: item.key,
                type: "button",
                class: _normalizeClass({ "avh-tabs__on": item.key === _unref(btFilter).libFilter }),
                onClick: ($event) => pickLibFilter(item.key)
              }, _toDisplayString(item.name), 11, _hoisted_10);
            }), 64))
          ]),
          _cache[3] || (_cache[3] = _createElementVNode("div", { class: "avh-bt__spacer" }, null, -1)),
          _createVNode(_component_v_text_field, {
            modelValue: keywordDraft.value,
            "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => keywordDraft.value = $event),
            class: "avh-bt__q",
            density: "compact",
            variant: "outlined",
            "hide-details": "",
            "single-line": "",
            clearable: "",
            autocomplete: "off",
            "prepend-inner-icon": "mdi-magnify",
            placeholder: "关键词",
            "aria-label": "按关键词检索",
            onKeydown: _withKeys(applyKeyword, ["enter"])
          }, null, 8, ["modelValue"]),
          cards.value.length ? (_openBlock(), _createElementBlock("span", _hoisted_11, _toDisplayString(cards.value.length) + " 部", 1)) : _createCommentVNode("", true),
          _createVNode(_component_v_btn, {
            variant: "outlined",
            size: "small",
            loading: busy.value,
            onClick: reload
          }, {
            default: _withCtx(() => _cache[2] || (_cache[2] = [
              _createTextVNode("↻ 刷新")
            ])),
            _: 1
          }, 8, ["loading"])
        ]),
        error.value ? (_openBlock(), _createBlock(ErrorState, {
          key: 0,
          message: `BT 广场读取失败：${error.value}`,
          retrying: busy.value,
          onRetry: reload
        }, null, 8, ["message", "retrying"])) : !entry.value ? (_openBlock(), _createBlock(PosterGridSkeleton, {
          key: 1,
          count: 12
        })) : !cards.value.length ? (_openBlock(), _createBlock(EmptyState, {
          key: 2,
          text: "该筛选下暂无资源",
          hint: "可切换来源、分类或标签后重试"
        })) : (_openBlock(), _createElementBlock(_Fragment, { key: 3 }, [
          _createElementVNode("div", _hoisted_12, [
            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(cards.value, (card) => {
              return _openBlock(), _createElementBlock("div", {
                key: numberOf(card),
                class: "avh-bt__card",
                title: subOf(card),
                onClick: ($event) => openCard(card)
              }, [
                _createElementVNode("div", _hoisted_14, [
                  _createVNode(Thumb, {
                    variant: "thumb",
                    src: coverOf(card),
                    alt: numberOf(card),
                    "plugin-id": _ctx.pluginId
                  }, null, 8, ["src", "alt", "plugin-id"]),
                  _createElementVNode("div", _hoisted_15, [
                    _createElementVNode("div", _hoisted_16, [
                      card.cnsub ? (_openBlock(), _createElementBlock("span", _hoisted_17, "中字")) : _createCommentVNode("", true),
                      card.aiUncensored ? (_openBlock(), _createElementBlock("span", _hoisted_18, "AI破解")) : _createCommentVNode("", true),
                      card.ltxModel ? (_openBlock(), _createElementBlock("span", _hoisted_19, "LTX")) : _createCommentVNode("", true),
                      card.res4k ? (_openBlock(), _createElementBlock("span", _hoisted_20, "4K")) : _createCommentVNode("", true),
                      actorFavorited(card) ? (_openBlock(), _createElementBlock("span", _hoisted_21, "⭐")) : _createCommentVNode("", true)
                    ]),
                    _createElementVNode("div", _hoisted_22, [
                      card.lib ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                        _cache[4] || (_cache[4] = _createElementVNode("span", { class: "avh-bt__badge avh-bt__badge--lib" }, "✔已入库", -1)),
                        upgradeOf(card) ? (_openBlock(), _createElementBlock("span", _hoisted_23, _toDisplayString(upgradeOf(card)), 1)) : _createCommentVNode("", true)
                      ], 64)) : (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                        card.downloading ? (_openBlock(), _createElementBlock("span", _hoisted_24, "⏬下载中")) : card.downloaded ? (_openBlock(), _createElementBlock("span", _hoisted_25, "✔已下载")) : _createCommentVNode("", true)
                      ], 64)),
                      (card.torrents || []).length > 1 ? (_openBlock(), _createElementBlock("span", _hoisted_26, _toDisplayString((card.torrents || []).length) + " 个资源 ", 1)) : _createCommentVNode("", true)
                    ])
                  ])
                ]),
                _createElementVNode("div", _hoisted_27, [
                  _createElementVNode("div", _hoisted_28, [
                    _createElementVNode("b", _hoisted_29, _toDisplayString(numberOf(card)), 1),
                    discountOf(card) ? (_openBlock(), _createElementBlock("span", {
                      key: 0,
                      class: _normalizeClass(["avh-bt__discount", discountClassOf(card)])
                    }, _toDisplayString(discountOf(card)), 3)) : _createCommentVNode("", true)
                  ]),
                  _createElementVNode("div", {
                    class: "avh-bt__sub",
                    title: subOf(card)
                  }, _toDisplayString(subOf(card)), 9, _hoisted_30),
                  _createElementVNode("div", _hoisted_31, [
                    _createElementVNode("span", _hoisted_32, _toDisplayString(metaOf(card)), 1),
                    _createVNode(_component_v_btn, {
                      class: "avh-bt__dl",
                      variant: "flat",
                      color: "primary",
                      size: "x-small",
                      loading: !!submitting.value[numberOf(card)],
                      disabled: buttonDisabled(card),
                      onClick: _withModifiers(($event) => onDownload(card), ["stop"])
                    }, {
                      default: _withCtx(() => [
                        _createTextVNode(_toDisplayString(buttonLabel(card)), 1)
                      ]),
                      _: 2
                    }, 1032, ["loading", "disabled", "onClick"])
                  ])
                ])
              ], 8, _hoisted_13);
            }), 128))
          ]),
          _createElementVNode("div", _hoisted_33, [
            hasMore.value ? (_openBlock(), _createBlock(_component_v_btn, {
              key: 0,
              variant: "outlined",
              size: "small",
              loading: loadingMore.value,
              disabled: loadingMore.value,
              onClick: loadMore
            }, {
              default: _withCtx(() => _cache[5] || (_cache[5] = [
                _createTextVNode("加载下一页")
              ])),
              _: 1
            }, 8, ["loading", "disabled"])) : (_openBlock(), _createElementBlock("span", _hoisted_34, "已全部加载（" + _toDisplayString(cards.value.length) + " 部）", 1))
          ])
        ], 64)),
        pickOpen.value ? (_openBlock(), _createBlock(_unref(PtPickDialog), {
          key: 4,
          modelValue: pickOpen.value,
          "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => pickOpen.value = $event),
          item: pickCard.value,
          "wash-mode": washMode.value,
          "row-state": pickRowState.value,
          "onUpdate:washMode": onWashModeChange,
          onSubmit: onPickSubmit
        }, null, 8, ["modelValue", "item", "wash-mode", "row-state"])) : _createCommentVNode("", true),
        _createVNode(BackToTop)
      ]);
    };
  }
});

const BtSquareView = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-f177abb6"]]);

export { BtSquareView as default };
