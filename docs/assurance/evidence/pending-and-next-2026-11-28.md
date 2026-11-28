# 失败与待验登记及下一步建议（2026-11-28）

## 结论

- 默认清单最近一次归档结果（HEAD `776119f`）是 6047 通过、0 失败、67 跳过，见[全清单回归验收](full-manifest-regression-2026-11-28.md)。
- 本轮用当前官方页面捕获关闭 6 项条件跳过，受管复验 `canary1` 为 155 通过、0 失败、1 跳过、exit 0；**全量清单尚未在新材料下复跑**，因此不声明新基线。
- 剩余 61 项跳过中，60 项受不可恢复材料或历史回执约束：54 项 R74 actual 目录、5 项 Dunlop 身份、1 项 Round 38 备份；1 项是 Toyo A/S 来源 schema 漂移。
- 10 项发布 Gate 与外部条件仍未验；本文件同时给出下一步的优先顺序和需要用户裁决的事项。

## 本轮关闭的 6 项跳过

材料由官方站点直接 HTTPS 取得，未使用代理；Pirelli 同目录的 `.http.json` 记录 `sha256`、`http_status`、`source_url` 与 `observed_at`。这些是可在正常网络下再抓取的 canary，不属于 `AGENTS.md` 的禁删原件清单。

| 测试参数 | 捕获文件 | 字节数 | SHA-256 |
| --- | --- | ---: | --- |
| Toyo Proxes Sport（预期 9 条） | `.artifacts/canary/toyo-proxes-sport-specs.json` | 7,407 | `8aaed003f316fdac65296d189b3b11d0c2b5c5fd3108e13b8bee3f829c7ee44e` |
| Hankook Ventus S1 evo3（25） | `.artifacts/canary/hankook-ventus-s1-evo3.html` | 914,629 | `edeef2f489dba663be621c4c5585153ee6349ddea25ecbeb07426caef9e28936` |
| Hankook Ventus S1 evo3 SUV（18） | `.artifacts/canary/hankook-ventus-s1-evo3-suv.html` | 885,888 | `bb00b021d8d62ab7a8df2b26f8077faa5812e71db472b0d4e1a46878f5a2fb44` |
| Hankook Ventus S1 evo3 EV（8） | `.artifacts/canary/hankook-ventus-s1-evo3-ev.html` | 277,911 | `02c34a72d9d1ef088ce70f2b4490f002168ec81617db037ca897e94b80815891` |
| Pirelli P ZERO 265/40R20（3） | `.artifacts/pirelli/research/round31-us-new-p-zero-265-40-r20.body` | 589,650 | `ed008f7664024f3495739f883ec666249fcb098bf91c7d525beb98779a069e61` |
| Pirelli P ZERO 265/40R21（8） | `.artifacts/pirelli/research/round31-us-pz4-265-40-r21.body` | 598,355 | `62ad2512ebde4a05e1089292f937896adec758c8814ee261825a7343003542bd` |

受管复验：`--targets apps/api/tests/test_brand_adapters.py apps/api/tests/test_pirelli.py`，槽 `canary1`，收集 156 项、155 通过、1 跳过、runner 与 pytest 退出码均为 0；`result.json` 22,132 B，SHA-256 为 `9ec63b2785770fe269adf7eebf945f66721e4995d676d14912626b68509ef2e3`。跳过的是下节的 Toyo A/S。

## Toyo Proxes Sport A/S 的来源漂移

现抓 JSON 为 67,424 字节，`parse_html` 在 `toyo.py:150` 抛 `parser_schema_changed`。该捕获**没有保留**，避免把条件跳过变成失败；预期 77 条需要按新 schema 重新核对后才能恢复覆盖。本轮不改适配器，也不调整预期值。

## 剩余失败与待验登记

| 项目 | 数量 | 原因 | 本机能否关闭 | 阻塞依赖 |
| --- | ---: | --- | --- | --- |
| 专业 Golden 复核（`R76_REVIEW_ACTUAL_DIR`） | 34 | 未设置显式私有 HTTP actual 目录 | 否 | R74 的 `capture-response.json` 与 `findings.json` 缺失，`scripts/run_professional_golden.py` 在 `corpus.verify_external(ROOT)` 处无法通过 |
| 私有 HTTP actual 目录 | 20 | 同上 | 否 | 同上 |
| 品牌 canary（Toyo A/S） | 1 | 实时 JSON schema 与解析器不兼容 | 需适配器维护 | 来源漂移；预期值待重核 |
| Dunlop 身份用例 | 5 | 规范页已变（现 640,633 B 对冻结 520,023 B），不可按字节重得 | 否 | R2 |
| Round 38 只读备份 | 1 | 历史备份不可再生 | 否 | 材料 |
| 真实 AI／EPREL／平台矩阵／长周期／WCAG 人工／真人 Golden | — | 凭据、硬件、人力或授权未具备 | 否 | 外部条件 |

34 项与 20 项指向同一个 `actuals` 目录：该目录只能由 `scripts/run_professional_golden.py` 生成，而脚本会先校验收录清单的全部外部引用，包括 R74 的两份 JSON 回执。两份回执是历史捕获工具输出，字节级不可再生，因此这 54 项在材料层面被锁死；除恢复原件外没有合规的关闭路径，也不得用合成回执替代。

## 下一步建议

| 优先级 | 事项 | 预计代价 | 前置条件 |
| --- | --- | --- | --- |
| P0 | 带本轮新捕获重跑默认全清单，更新整体基线（预计 6053 通过、0 失败、61 跳过） | 约 3.3 小时，独占机器 | 用户同意后启动；运行期间不改仓库 |
| P0 | 审查并决定是否推送 5 个本地提交（`1bbc171`、`af23156`、`0153cb6`、`776119f`、`83d6ad5`） | 数分钟 | 用户明确“推送” |
| P1 | 确认 15 项产品决策，优先首发地区、Offline Pack 范围、用户与 Tenant 体系、Native 分发、私有部署 | 一次对话 | 用户逐项裁定 |
| P1 | 把 Native 宿主、跨设备、WCAG 三套 QA 工装固化为 `scripts/` 脚本并重新验证 | 每个工装半天到一天量级 | 用户裁决范围；沿用模拟器 |
| P2 | 按新 schema 维护 Toyo A/S 解析器并重核 77 条预期 | 视差异而定 | 来源策略复核 |
| P2 | 真实 OpenAI Responses、EPREL Key、macOS／Linux／iOS 硬件、生产部署与长周期监控 | 外部条件 | 凭据与硬件 |

15 项决策的规格建议见全局交接卡；若按规格建议整体采纳，可直接确认“按规格建议”，需要改动的项单独列出即可。

## 未验证范围

- 全量清单没有在新捕获材料下复跑；`canary1` 只覆盖 `test_brand_adapters.py` 与 `test_pirelli.py` 两个模块。
- 未运行 Web／桌面／移动构建、E2E、真实 Provider、EPREL、生产数据库或长周期监控。
- 本地提交未推送；推送前仍需按仓库规则审查待推序列。
