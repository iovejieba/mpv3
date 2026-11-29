import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { a as POLICY_MAX_PER_DAY, P as POLICY_MIN_INTERVAL_MIN } from './settingsPolicy-DBiOCUov.js';
import { _ as _export_sfc } from './_plugin-vue_export-helper-pcqpp-6-.js';

const {defineComponent:_defineComponent} = await importShared('vue');

const {resolveComponent:_resolveComponent,createVNode:_createVNode,createTextVNode:_createTextVNode,withCtx:_withCtx,createElementVNode:_createElementVNode,renderList:_renderList,Fragment:_Fragment,openBlock:_openBlock,createElementBlock:_createElementBlock,toDisplayString:_toDisplayString,unref:_unref,withKeys:_withKeys,createBlock:_createBlock,createCommentVNode:_createCommentVNode} = await importShared('vue');

const _hoisted_1 = { class: "avh-grid mb-3" };
const _hoisted_2 = { class: "avh-sources mb-2" };
const _hoisted_3 = { class: "avh-sources__rank text-caption text-medium-emphasis" };
const _hoisted_4 = { class: "text-body-2" };
const _hoisted_5 = { class: "avh-grid mb-3" };
const _hoisted_6 = { class: "d-flex align-center mb-2" };
const _hoisted_7 = {
  key: 0,
  class: "mb-2"
};
const _hoisted_8 = { class: "avh-scope" };
const _hoisted_9 = { class: "avh-scope__text text-body-2" };
const _hoisted_10 = { class: "d-flex align-center mb-2" };
const _hoisted_11 = { class: "text-caption text-medium-emphasis" };
const _hoisted_12 = { class: "avh-list" };
const _hoisted_13 = { class: "text-caption text-medium-emphasis" };
const _hoisted_14 = {
  key: 0,
  class: "text-caption text-medium-emphasis pa-2"
};
const {computed,ref} = await importShared('vue');
const _sfc_main = /* @__PURE__ */ _defineComponent({
  __name: "RulePanel",
  props: {
    rule: {},
    policyMinInterval: {},
    siteScopeCount: {},
    siteOptions: { default: () => [] },
    sitesLoaded: { type: Boolean, default: false }
  },
  emits: ["patch"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const RES_OPTIONS = [
      { value: "1080p", label: "1080P 优先" },
      { value: "2160p", label: "4K 优先" },
      { value: "only4k", label: "仅 4K" }
    ];
    const allow4kMatters = computed(() => props.rule.res === "1080p");
    function patch(key, value) {
      emit("patch", { [key]: value });
    }
    function patchNumber(key, raw) {
      const parsed = Number.parseInt(raw, 10);
      patch(key, Number.isFinite(parsed) ? parsed : 0);
    }
    function patchMaxPerDay(raw) {
      const parsed = Number.parseInt(raw, 10);
      if (!Number.isFinite(parsed)) {
        patch("maxPerDay", POLICY_MAX_PER_DAY);
        return;
      }
      patch("maxPerDay", Math.min(Math.max(parsed, 1), POLICY_MAX_PER_DAY));
    }
    const SOURCE_LABELS = {
      pt: "PT 站点搜索",
      avdb: "Avdb 本地库",
      javdb: "javdb 磁力兜底"
    };
    const sourceItems = computed(() => (props.rule.sourceOrder || []).map((id) => ({ id, label: SOURCE_LABELS[id] || id })));
    function moveSource(id, delta) {
      const list = [...props.rule.sourceOrder || []];
      const i = list.indexOf(id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= list.length) return;
      list.splice(j, 0, list.splice(i, 1)[0]);
      patch("sourceOrder", list);
    }
    const crackInput = ref("");
    function addCrackKeyword() {
      const text = crackInput.value.trim();
      if (!text) return;
      const list = [...props.rule.crackKeywords || []];
      if (!list.some((item) => item.toLowerCase() === text.toLowerCase())) list.push(text);
      patch("crackKeywords", list);
      crackInput.value = "";
    }
    function removeCrackKeyword(word) {
      patch("crackKeywords", (props.rule.crackKeywords || []).filter((item) => item !== word));
    }
    const scopeText = computed(() => {
      const names = props.rule.sites || [];
      if (names.length) return names.join("、");
      return props.siteScopeCount > 0 ? `限 ${props.siteScopeCount} 站` : "全部已配置站点";
    });
    const pickOpen = ref(false);
    const pickQuery = ref("");
    const pickDraft = ref([]);
    const filteredOptions = computed(() => {
      const keyword = pickQuery.value.trim().toLowerCase();
      const list = (props.siteOptions || []).filter((item) => item.name);
      if (!keyword) return list;
      return list.filter(
        (item) => `${item.name} ${item.adapter || ""} ${item.adapterLabel || ""}`.toLowerCase().includes(keyword)
      );
    });
    function openPick() {
      pickDraft.value = [...props.rule.sites || []];
      pickQuery.value = "";
      pickOpen.value = true;
    }
    function pickToggle(name) {
      const index = pickDraft.value.indexOf(name);
      if (index >= 0) pickDraft.value.splice(index, 1);
      else pickDraft.value.push(name);
    }
    function pickAll() {
      const names = filteredOptions.value.map((item) => item.name);
      pickDraft.value = Array.from(/* @__PURE__ */ new Set([...pickDraft.value, ...names]));
    }
    function pickNone() {
      const names = new Set(filteredOptions.value.map((item) => item.name));
      pickDraft.value = pickDraft.value.filter((name) => !names.has(name));
    }
    function pickConfirm() {
      const order = new Map((props.siteOptions || []).map((item, index) => [item.name, index]));
      patch("sites", [...pickDraft.value].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0)));
      pickOpen.value = false;
    }
    return (_ctx, _cache) => {
      const _component_v_icon = _resolveComponent("v-icon");
      const _component_v_card_title = _resolveComponent("v-card-title");
      const _component_v_card_item = _resolveComponent("v-card-item");
      const _component_v_btn = _resolveComponent("v-btn");
      const _component_v_btn_toggle = _resolveComponent("v-btn-toggle");
      const _component_v_switch = _resolveComponent("v-switch");
      const _component_v_text_field = _resolveComponent("v-text-field");
      const _component_v_spacer = _resolveComponent("v-spacer");
      const _component_v_chip = _resolveComponent("v-chip");
      const _component_v_card_text = _resolveComponent("v-card-text");
      const _component_v_card = _resolveComponent("v-card");
      const _component_v_card_subtitle = _resolveComponent("v-card-subtitle");
      const _component_v_divider = _resolveComponent("v-divider");
      const _component_v_checkbox = _resolveComponent("v-checkbox");
      const _component_v_card_actions = _resolveComponent("v-card-actions");
      const _component_v_dialog = _resolveComponent("v-dialog");
      return _openBlock(), _createElementBlock(_Fragment, null, [
        _createVNode(_component_v_card, {
          variant: "tonal",
          class: "avh-panel"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card_item, null, {
              prepend: _withCtx(() => [
                _createVNode(_component_v_icon, {
                  icon: "mdi-filter-cog",
                  color: "primary"
                })
              ]),
              default: _withCtx(() => [
                _createVNode(_component_v_card_title, null, {
                  default: _withCtx(() => _cache[20] || (_cache[20] = [
                    _createTextVNode("下载规则")
                  ])),
                  _: 1
                })
              ]),
              _: 1
            }),
            _createVNode(_component_v_card_text, null, {
              default: _withCtx(() => [
                _cache[26] || (_cache[26] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mb-1" }, "分辨率策略", -1)),
                _createVNode(_component_v_btn_toggle, {
                  "model-value": props.rule.res,
                  mandatory: "",
                  density: "comfortable",
                  variant: "outlined",
                  color: "primary",
                  class: "mb-4",
                  "onUpdate:modelValue": _cache[0] || (_cache[0] = (value) => value && patch("res", value))
                }, {
                  default: _withCtx(() => [
                    (_openBlock(), _createElementBlock(_Fragment, null, _renderList(RES_OPTIONS, (option) => {
                      return _createVNode(_component_v_btn, {
                        key: option.value,
                        value: option.value
                      }, {
                        default: _withCtx(() => [
                          _createTextVNode(_toDisplayString(option.label), 1)
                        ]),
                        _: 2
                      }, 1032, ["value"]);
                    }), 64))
                  ]),
                  _: 1
                }, 8, ["model-value"]),
                _createVNode(_component_v_switch, {
                  "model-value": props.rule.mustCnsub,
                  color: "primary",
                  "hide-details": "",
                  inset: "",
                  label: "必须中文字幕",
                  class: "mb-3",
                  "onUpdate:modelValue": _cache[1] || (_cache[1] = (value) => patch("mustCnsub", value === true))
                }, null, 8, ["model-value"]),
                _createVNode(_component_v_switch, {
                  "model-value": props.rule.preferUncensored,
                  color: "primary",
                  "hide-details": "",
                  inset: "",
                  label: "破解 / 无码版优先",
                  class: "mb-1",
                  "onUpdate:modelValue": _cache[2] || (_cache[2] = (value) => patch("preferUncensored", value === true))
                }, null, 8, ["model-value"]),
                _createVNode(_component_v_switch, {
                  "model-value": props.rule.preferAiUncensored,
                  color: "primary",
                  "hide-details": "",
                  inset: "",
                  label: "AI 破解（LTX）优先",
                  class: "mb-3",
                  "onUpdate:modelValue": _cache[3] || (_cache[3] = (value) => patch("preferAiUncensored", value === true))
                }, null, 8, ["model-value"]),
                _createVNode(_component_v_switch, {
                  "model-value": props.rule.allow4k,
                  color: "primary",
                  "hide-details": "",
                  inset: "",
                  disabled: !allow4kMatters.value,
                  label: "允许 4K 择优",
                  class: "mb-3",
                  "onUpdate:modelValue": _cache[4] || (_cache[4] = (value) => patch("allow4k", value === true))
                }, null, 8, ["model-value", "disabled"]),
                _createElementVNode("div", _hoisted_1, [
                  _createVNode(_component_v_text_field, {
                    "model-value": String(props.rule.minSeeders),
                    type: "number",
                    min: "0",
                    label: "做种数下限",
                    hint: "低于此值不下载",
                    "persistent-hint": "",
                    variant: "outlined",
                    density: "comfortable",
                    "onUpdate:modelValue": _cache[5] || (_cache[5] = (value) => patchNumber("minSeeders", String(value ?? "")))
                  }, null, 8, ["model-value"]),
                  _createVNode(_component_v_text_field, {
                    "model-value": String(props.rule.maxPerDay),
                    type: "number",
                    min: "1",
                    max: _unref(POLICY_MAX_PER_DAY),
                    label: "每日检查上限",
                    hint: `最多 ${_unref(POLICY_MAX_PER_DAY)} 次/天`,
                    "persistent-hint": "",
                    variant: "outlined",
                    density: "comfortable",
                    "onUpdate:modelValue": _cache[6] || (_cache[6] = (value) => patchMaxPerDay(String(value ?? "")))
                  }, null, 8, ["model-value", "max", "hint"]),
                  _createVNode(_component_v_text_field, {
                    "model-value": String(props.policyMinInterval || _unref(POLICY_MIN_INTERVAL_MIN)),
                    label: "检查间隔下限（分钟，只读）",
                    variant: "outlined",
                    density: "comfortable",
                    readonly: "",
                    disabled: ""
                  }, null, 8, ["model-value"])
                ]),
                _cache[27] || (_cache[27] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mb-1" }, "资源源顺序（前一级没命中才找后一级）", -1)),
                _createElementVNode("div", _hoisted_2, [
                  (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(sourceItems.value, (item, index) => {
                    return _openBlock(), _createElementBlock("div", {
                      key: item.id,
                      class: "avh-sources__row"
                    }, [
                      _createElementVNode("span", _hoisted_3, _toDisplayString(index + 1), 1),
                      _createElementVNode("span", _hoisted_4, _toDisplayString(item.label), 1),
                      _createVNode(_component_v_spacer),
                      _createVNode(_component_v_btn, {
                        icon: "mdi-arrow-up",
                        size: "x-small",
                        variant: "text",
                        disabled: index === 0,
                        "aria-label": "上移",
                        onClick: ($event) => moveSource(item.id, -1)
                      }, null, 8, ["disabled", "onClick"]),
                      _createVNode(_component_v_btn, {
                        icon: "mdi-arrow-down",
                        size: "x-small",
                        variant: "text",
                        disabled: index === sourceItems.value.length - 1,
                        "aria-label": "下移",
                        onClick: ($event) => moveSource(item.id, 1)
                      }, null, 8, ["disabled", "onClick"])
                    ]);
                  }), 128))
                ]),
                _cache[28] || (_cache[28] = _createElementVNode("p", { class: "text-caption text-medium-emphasis mb-3" }, " 逐级早停：某一级找到合格候选就不再往后找。把「Avdb 本地库」拖到最前 = 优先用你自己的 40w 磁力库（纯本地检索，最快）。 ", -1)),
                _createVNode(_component_v_switch, {
                  "model-value": props.rule.avdbEnabled,
                  color: "primary",
                  "hide-details": "",
                  inset: "",
                  label: "启用 Avdb 本地磁力库",
                  class: "mb-2",
                  "onUpdate:modelValue": _cache[7] || (_cache[7] = (value) => patch("avdbEnabled", value === true))
                }, null, 8, ["model-value"]),
                _createElementVNode("div", _hoisted_5, [
                  _createVNode(_component_v_text_field, {
                    "model-value": props.rule.avdbUrl,
                    label: "Avdb 地址",
                    placeholder: "http://192.168.1.173:9010",
                    variant: "outlined",
                    density: "comfortable",
                    clearable: "",
                    "hide-details": "",
                    "onUpdate:modelValue": _cache[8] || (_cache[8] = (value) => patch("avdbUrl", value ?? ""))
                  }, null, 8, ["model-value"]),
                  _createVNode(_component_v_text_field, {
                    "model-value": props.rule.avdbApiKey,
                    label: "Avdb API 令牌",
                    type: "password",
                    placeholder: "Avdb 后台 → 令牌管理生成",
                    variant: "outlined",
                    density: "comfortable",
                    clearable: "",
                    "hide-details": "",
                    "onUpdate:modelValue": _cache[9] || (_cache[9] = (value) => patch("avdbApiKey", value ?? ""))
                  }, null, 8, ["model-value"]),
                  _createVNode(_component_v_text_field, {
                    "model-value": props.rule.avdbToken,
                    label: "Avdb 登录令牌（JWT，BT 广场用）",
                    type: "password",
                    placeholder: "粘一次即可，长期有效；账密可留空",
                    variant: "outlined",
                    density: "comfortable",
                    clearable: "",
                    "hide-details": "",
                    autocomplete: "off",
                    "onUpdate:modelValue": _cache[10] || (_cache[10] = (value) => patch("avdbToken", value ?? ""))
                  }, null, 8, ["model-value"]),
                  _createVNode(_component_v_text_field, {
                    "model-value": props.rule.avdbPass,
                    label: "Avdb 密码（兜底自动登录）",
                    type: "password",
                    placeholder: "没给令牌时用密码现登换 token",
                    variant: "outlined",
                    density: "comfortable",
                    clearable: "",
                    "hide-details": "",
                    autocomplete: "new-password",
                    "onUpdate:modelValue": _cache[11] || (_cache[11] = (value) => patch("avdbPass", value ?? ""))
                  }, null, 8, ["model-value"])
                ]),
                _cache[29] || (_cache[29] = _createElementVNode("p", { class: "text-caption text-medium-emphasis mb-3" }, " 地址 + API 令牌供资源源（候选注入）使用；「BT 广场」的最新采集列表要**登录 JWT**： 优先填登录令牌（浏览器 F12 → 应用 → localStorage 里的 token，或填密码让插件自动 登录换取）——Avdb 的 JWT 无过期时间，粘一次长期有效；账号留空即可（默认单密码模式）。 全部只存本地、日志不回显。 ", -1)),
                _createVNode(_component_v_switch, {
                  "model-value": props.rule.btFallback,
                  color: "primary",
                  "hide-details": "",
                  inset: "",
                  label: "javdb 磁力兜底",
                  class: "mb-3",
                  "onUpdate:modelValue": _cache[12] || (_cache[12] = (value) => patch("btFallback", value === true))
                }, null, 8, ["model-value"]),
                _cache[30] || (_cache[30] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mb-1" }, "破解关键字词表", -1)),
                _createElementVNode("div", _hoisted_6, [
                  _createVNode(_component_v_text_field, {
                    modelValue: crackInput.value,
                    "onUpdate:modelValue": _cache[13] || (_cache[13] = ($event) => crackInput.value = $event),
                    label: "加一个关键字（如 LTX、ExoticaZ 组名）",
                    variant: "outlined",
                    density: "comfortable",
                    "hide-details": "",
                    clearable: "",
                    class: "flex-grow-1",
                    onKeyup: _withKeys(addCrackKeyword, ["enter"]),
                    "onClick:clear": _cache[14] || (_cache[14] = () => {
                      crackInput.value = "";
                    })
                  }, null, 8, ["modelValue"]),
                  _createVNode(_component_v_btn, {
                    color: "primary",
                    variant: "tonal",
                    size: "small",
                    "prepend-icon": "mdi-plus",
                    class: "ms-2",
                    onClick: addCrackKeyword
                  }, {
                    default: _withCtx(() => _cache[21] || (_cache[21] = [
                      _createTextVNode("添加")
                    ])),
                    _: 1
                  })
                ]),
                (props.rule.crackKeywords || []).length ? (_openBlock(), _createElementBlock("div", _hoisted_7, [
                  (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(props.rule.crackKeywords, (word) => {
                    return _openBlock(), _createBlock(_component_v_chip, {
                      key: word,
                      closable: "",
                      size: "small",
                      variant: "tonal",
                      color: "primary",
                      class: "me-2 mb-1",
                      "onClick:close": ($event) => removeCrackKeyword(word)
                    }, {
                      default: _withCtx(() => [
                        _createTextVNode(_toDisplayString(word), 1)
                      ]),
                      _: 2
                    }, 1032, ["onClick:close"]);
                  }), 128))
                ])) : _createCommentVNode("", true),
                _createVNode(_component_v_switch, {
                  "model-value": props.rule.requireCrackKeyword,
                  color: "primary",
                  "hide-details": "",
                  inset: "",
                  label: "必须命中关键字（硬门槛，词表非空才生效）",
                  class: "mb-3",
                  "onUpdate:modelValue": _cache[15] || (_cache[15] = (value) => patch("requireCrackKeyword", value === true))
                }, null, 8, ["model-value"]),
                _cache[31] || (_cache[31] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mb-1" }, "命中之后", -1)),
                _createVNode(_component_v_btn_toggle, {
                  "model-value": props.rule.trigger,
                  mandatory: "",
                  density: "comfortable",
                  variant: "outlined",
                  color: "primary",
                  class: "mb-4",
                  "onUpdate:modelValue": _cache[16] || (_cache[16] = (value) => value && patch("trigger", value))
                }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_btn, { value: "notify" }, {
                      default: _withCtx(() => _cache[22] || (_cache[22] = [
                        _createTextVNode("仅通知")
                      ])),
                      _: 1
                    }),
                    _createVNode(_component_v_btn, { value: "auto" }, {
                      default: _withCtx(() => _cache[23] || (_cache[23] = [
                        _createTextVNode("自动下载")
                      ])),
                      _: 1
                    })
                  ]),
                  _: 1
                }, 8, ["model-value"]),
                _createElementVNode("div", _hoisted_8, [
                  _cache[25] || (_cache[25] = _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "搜索范围", -1)),
                  _createElementVNode("div", _hoisted_9, _toDisplayString(scopeText.value), 1),
                  _createVNode(_component_v_btn, {
                    size: "small",
                    variant: "tonal",
                    color: "primary",
                    "prepend-icon": "mdi-checkbox-multiple-marked-outline",
                    onClick: openPick
                  }, {
                    default: _withCtx(() => _cache[24] || (_cache[24] = [
                      _createTextVNode("选择站点")
                    ])),
                    _: 1
                  })
                ])
              ]),
              _: 1
            })
          ]),
          _: 1
        }),
        _createVNode(_component_v_dialog, {
          modelValue: pickOpen.value,
          "onUpdate:modelValue": _cache[19] || (_cache[19] = ($event) => pickOpen.value = $event),
          "max-width": "640",
          scrollable: "",
          attach: "body"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card, null, {
              default: _withCtx(() => [
                _createVNode(_component_v_card_title, { class: "d-flex align-center" }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_icon, {
                      icon: "mdi-checkbox-multiple-marked-outline",
                      color: "primary",
                      class: "me-2"
                    }),
                    _cache[32] || (_cache[32] = _createTextVNode(" 选择站点 "))
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_card_subtitle, null, {
                  default: _withCtx(() => [
                    _createTextVNode("不勾任何站点 = 搜索全部已配置站点（" + _toDisplayString((props.siteOptions || []).length) + " 个）", 1)
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_card_text, null, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_text_field, {
                      modelValue: pickQuery.value,
                      "onUpdate:modelValue": _cache[17] || (_cache[17] = ($event) => pickQuery.value = $event),
                      label: "按名字筛选",
                      "prepend-inner-icon": "mdi-magnify",
                      variant: "outlined",
                      density: "compact",
                      clearable: "",
                      "hide-details": "",
                      class: "mb-3"
                    }, null, 8, ["modelValue"]),
                    _createElementVNode("div", _hoisted_10, [
                      _createVNode(_component_v_btn, {
                        size: "small",
                        variant: "text",
                        onClick: pickAll
                      }, {
                        default: _withCtx(() => _cache[33] || (_cache[33] = [
                          _createTextVNode("全选（当前筛选）")
                        ])),
                        _: 1
                      }),
                      _createVNode(_component_v_btn, {
                        size: "small",
                        variant: "text",
                        onClick: pickNone
                      }, {
                        default: _withCtx(() => _cache[34] || (_cache[34] = [
                          _createTextVNode("全不选（当前筛选）")
                        ])),
                        _: 1
                      }),
                      _createVNode(_component_v_spacer),
                      _createElementVNode("span", _hoisted_11, "已选 " + _toDisplayString(pickDraft.value.length), 1)
                    ]),
                    _createVNode(_component_v_divider, { class: "mb-1" }),
                    _createElementVNode("div", _hoisted_12, [
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(filteredOptions.value, (item) => {
                        return _openBlock(), _createBlock(_component_v_checkbox, {
                          key: item.name,
                          "model-value": pickDraft.value.includes(item.name),
                          label: item.name,
                          density: "compact",
                          "hide-details": "",
                          color: "primary",
                          "onUpdate:modelValue": () => pickToggle(item.name)
                        }, {
                          append: _withCtx(() => [
                            _createElementVNode("span", _hoisted_13, _toDisplayString(item.adapterLabel || item.adapter || ""), 1)
                          ]),
                          _: 2
                        }, 1032, ["model-value", "label", "onUpdate:modelValue"]);
                      }), 128)),
                      !filteredOptions.value.length ? (_openBlock(), _createElementBlock("div", _hoisted_14, _toDisplayString(props.sitesLoaded ? "没有匹配的站点。" : "站点清单尚未读到。"), 1)) : _createCommentVNode("", true)
                    ])
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_card_actions, null, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_spacer),
                    _createVNode(_component_v_btn, {
                      variant: "text",
                      onClick: _cache[18] || (_cache[18] = ($event) => pickOpen.value = false)
                    }, {
                      default: _withCtx(() => _cache[35] || (_cache[35] = [
                        _createTextVNode("取消")
                      ])),
                      _: 1
                    }),
                    _createVNode(_component_v_btn, {
                      color: "primary",
                      variant: "flat",
                      onClick: pickConfirm
                    }, {
                      default: _withCtx(() => _cache[36] || (_cache[36] = [
                        _createTextVNode("确定")
                      ])),
                      _: 1
                    })
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"])
      ], 64);
    };
  }
});

const RulePanel = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-b261ea15"]]);

export { RulePanel as default };
