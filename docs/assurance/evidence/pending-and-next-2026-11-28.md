# 失败与待验登记及下一步建议（2026-11-28）

## 2026-11-29 接续状态

本节下列条目记录 Toyo HL 合入前后的阶段快照。R6、R7 和封存 R8 的默认回执、当前跨端范围与发布依赖见[当前接手入口](../../AGENT-HANDOFF-CURRENT.md)和[V1 发布验收](../v1-release-status.md)。

- 默认全清单在 `1f737b6` 加召回并发测试修订后完成，6053 通过、0 失败、61 跳过，回执已归档，槽已清理。首次启动因外层沙箱拒绝证据库硬链接而中断，复跑保留受管守卫。全量早于 Toyo HL 改动。[默认全清单回归](full-manifest-regression-2026-11-28.md#2026-11-29-默认全清单通过head-1f737b6-加召回并发测试修订)
- WCAG、Windows 桌面与 Web、Android 模拟器与 Web 工装已固化，分别为 27／27、12／12、9／9。Windows 与 Android 已用当前源码重建，Android 14 instrumentation 177／177。对比度、实际缩放、读屏、完整交互和发布平台矩阵继续待验。[WCAG](wcag-core-flows-2026-11-20.md) · [桌面](native-desktop-host-e2e-2026-11-15.md) · [移动端](mobile-cross-device-2026-11-16.md)
- Toyo 官方 87 条规格含 12 条 HL，领域、适配器和三端离线已支持。现抓 Toyo A/S canary 通过，捕获清理后按缺少材料条件跳过。真实来源 API 链的第二轮 5／5。Toyo HL 合入后的首次默认全量为 6065／2／61，两个 PDF 失败在隔离批未重现，触发原因仍待确认。[Toyo HL 验收](toyo-hl-2026-11-29.md) · [全量回执](full-manifest-regression-2026-11-28.md#toyo-hl-后续默认回归与-pdf-隔离复验)
- 15 项产品决策已裁定。真实 OpenAI Responses 与 EPREL 缺当前运行所需配置，真人 Golden、生产权限和恢复、长周期指标、发布平台矩阵仍待相应证据。[决策单](../../plans/2026-11-28-v1-decision-sheet.md)

## 2026-11-28 的观察

- 默认清单最近一次归档结果（HEAD `776119f`）是 6047 通过、0 失败、67 跳过，见[全清单回归验收](full-manifest-regression-2026-11-28.md)。
- 本轮用当前官方页面捕获关闭 6 项条件跳过：`canary1` 复验 155 通过、0 失败、1 跳过；随后的全量复跑（HEAD `1bc6521`）实测 6048 通过、5 失败、61 跳过，6 项新捕获全部执行并通过。5 项失败逐 nodeid 隔离复跑 12/12 通过，属机器非独占的时序噪声；因此仍不声明新材料下的整体通过，洁净复跑待安排。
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

现抓 JSON 为 67,424 字节、87 条（冻结预期 77 条）。逐行探针定位到根因：官方目录新增 12 条 HL 规格（如 `HL245/35R20`、`HL255/40R20`），领域 `parse_size` 不接受 `HL` 前缀，`toyo.py` 因此按 `parser_schema_changed` 失败关闭。该捕获**没有保留**，避免把条件跳过变成失败。

恢复覆盖需要领域级 HL 支持（尺寸解析、变体字段与相关合同），再把预期从 77 条重核到 87 条；这不是只改适配器的局部修补，本轮不擅自处理。

## 第三轮全量复跑（HEAD 1bc6521，含新捕获）

```powershell
apps/api/.venv/Scripts/python.exe -X utf8 -B scripts/run_api_worker_regression.py --phase run --output-root .artifacts/fm-1128c
```

开始 2026-11-28 16:12 前后，结束 19:35:07；214 个模块、6114 项；**6048 通过、5 失败、61 跳过、0 未完成**；自检 15/15、872 项源输入稳定、守卫拒绝 0。`result.json` 52,598 B，SHA-256 `2cf1a88e48e080f762793d32536f16c43996ebf19751846b9698594d8b6e736e`。

跳过数由 67 降到 61，与关闭 6 项捕获一致；6 项新捕获在本次全量里全部执行并通过（品牌 4、Pirelli 2）。

5 项失败及隔离结果：

| 用例 | 失败位置 | 隔离复跑 |
| --- | --- | --- |
| `test_parser_runtime.py::test_real_child_derives_architecture_when_launcher_omits_environment` | `tire_api/parser_runtime.py:370` | 通过 |
| `test_parser_runtime.py::test_child_failures_are_bounded_killed_and_reaped` | `test_parser_runtime.py:165` | 通过 |
| `test_parser_runtime.py::test_real_kernel_memory_and_cpu_limits` | `test_parser_runtime.py:180` | 通过 |
| `test_recall_parser_releases.py::test_actual_two_shape_a_b_a_and_historical_candidates` | `test_recall_parser_releases.py:160` | 通过 |
| `test_vehicle_binary_dispatch.py::test_provider_later_using_same_error_code_does_not_get_local_zero_token_accounting` | `test_vehicle_binary_dispatch.py:65` | 通过 |

隔离复跑用受管 runner、5 个 nodeid（展开 12 项），槽 `rerun1`，12/12 通过、exit 0，`result.json` SHA-256 `1c26873231d1bd52bed6e43da4edc8e0a20293053d56133aee37504dbdc9a065`。运行期间机器并非独占：20 逻辑核上有 ZCode、桌面宿主等重负载进程，`zusage` 服务累计数千秒 CPU；前三项是真实子进程/内核限制用例，第四项是 72 秒慢用例，第五项是 PDF 采用链的连带断言，形态与负载干扰一致。

第三轮证实 6 项新捕获可关闭对应跳过，61 项跳过与登记一致。5 项失败未在隔离复跑重现。后续默认全清单回执见本页接续状态。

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

## 2026-11-28 的安排

| 优先级 | 事项 | 预计代价 | 前置条件 |
| --- | --- | --- | --- |
| P0 | 重跑默认全清单，取得新材料下的整体通过（预计 6053 通过、0 失败、61 跳过） | 约 3.3 小时 | 第三轮出现 5 项时序型失败，隔离复跑均通过 |
| P0 | 审查并决定是否推送 5 个本地提交（`1bbc171`、`af23156`、`0153cb6`、`776119f`、`83d6ad5`） | 数分钟 | 用户明确“推送” |
| P1 | 确认 15 项产品决策，优先首发地区、Offline Pack 范围、用户与 Tenant 体系、Native 分发、私有部署 | 一次对话 | 用户逐项裁定 |
| P1 | 把 Native 宿主、跨设备、WCAG 三套 QA 工装固化为 `scripts/` 脚本并重新验证 | 每个工装半天到一天量级 | 用户裁决范围；沿用模拟器 |
| P2 | 按新 schema 维护 Toyo A/S 解析器并重核 77 条预期 | 视差异而定 | 来源策略复核 |
| P2 | 真实 OpenAI Responses、EPREL Key、macOS／Linux／iOS 硬件、生产部署与长周期监控 | 外部条件 | 凭据与硬件 |

15 项决策的规格建议见全局交接卡；若按规格建议整体采纳，可直接确认“按规格建议”，需要改动的项单独列出即可。

## 当时的未验证范围

- 新材料下的整体通过尚未取得：第三轮全量因机器负载出现 5 项失败（隔离全部通过），洁净复跑待安排；`canary1` 只覆盖 `test_brand_adapters.py` 与 `test_pirelli.py` 两个模块。61 项跳过与登记一致。
- 未运行 Web／桌面／移动构建、E2E、真实 Provider、EPREL、生产数据库或长周期监控。
- 本地提交未推送；推送前仍需按仓库规则审查待推序列。
