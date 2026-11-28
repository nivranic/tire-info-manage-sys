# 胎迹 Agent 接手入口

更新于2026-11-28晚，决策已裁定、推送与交接完成。用户要求从长期、全局视角更新交接文档、推送全部改动，并给出下一接手可直接执行的提示词；本轮完成后暂停推进。

先读[全局交接卡](AGENT-HANDOFF-2026-11-28-GLOBAL.md)，其中汇总用户裁定、V1记分牌、风险债务、待用户裁决的事项和接手提示词。需求以[原始规格](requirements/2026-09-26-tire-intelligence-original.md)为准。2026-11-15及以前的细节见[上一张汇总卡](AGENT-HANDOFF-2026-11-15-GOLDEN-PDF.md)。

## 先看这三件事

1. **`.artifacts` 于 2026-11-27 被整体清空，关键原件已按冻结摘要恢复。** 官方车型 PDF（3,240,150 B）、R74 论文 PDF（3,302,848 B）与 2017 论文 PDF（2,413,872 B）重新取得后逐字节一致，放回原冻结路径并登记为 `AGENTS.md` 禁删清单；Dunlop 规范页内容已变（640,633 B 对冻结 520,023 B），R74 两份 JSON 回执是历史工具输出，均不可恢复。清空前的历史回执与三套 QA 工装仍不在磁盘上。
2. **测试对私有原件有硬依赖。** `apps/api/tests/test_vehicle_pdf_runtime.py` 与 `test_vehicle_raw.py` 断言官方车型 PDF 必须位于 `.artifacts` 下的冻结路径，缺失时失败或报错而不是跳过；沿 import 链共 13 个默认清单模块。原件恢复后该族已通过。
3. **"全量通过"只能来自受管 runner 的默认清单**（214 个文件、6114 项，约 3–3.5 小时）。`776119f` 上已取得并归档整体通过：6047 通过、0 失败、67 跳过。随后用当前官方页面捕获关闭 6 项 canary 跳过，`1bc6521` 全量实测 6048 通过、5 失败、61 跳过；5 项失败逐 nodeid 隔离复跑 12/12 通过，属机器非独占的时序噪声，不能作为新材料下的整体通过。洁净复跑待执行。

## 当前工程状态

- 合同与数据：数据库迁移为036，PG运行合同为postgres-runtime-schema@4，派生检索索引为accepted-heads-fts@7。最新阶段支持同场混合尺寸，SKU桥、关注、FTS、Web和离线消费者使用逐参测胎尺寸。
- 真实材料：许可论文完整捕获及22条真实转录值已验；AI显式成绩选择及两组真实报告已验；独立PDF引用和出版物角色合同已落地。官方车型 PDF、R74 论文 PDF 与 2017 论文 PDF 已按冻结摘要恢复；Dunlop 规范原件与 R74 两份 JSON 回执不可恢复，相关用例保持条件跳过或外部核验未验。
- 回归基线：2026-11-21首次运行默认全清单，暴露16项潜伏失败，根因是迁移033至036落地时配套断言没有同步，已在fbe502b修复。2026-11-28原件恢复后两轮复跑：首轮（af23156）6045通过、1失败（测试自身的 30ms 截止时间竞态）、68跳过；修复竞态后第二轮（776119f）6047通过、0失败、67跳过，runner 与 pytest 退出码均为 0，详见[全清单回归验收](assurance/evidence/full-manifest-regression-2026-11-28.md)。
- 待验补记：2026-11-28 晚用当前官方页面捕获关闭 6 项 canary 跳过（品牌 4、Pirelli 2），全量复跑（`1bc6521`）实测 6048 通过、5 失败、61 跳过；5 项失败隔离复跑全部通过，属机器非独占的时序噪声，仍需安静机器复跑才能声明新材料下的整体通过。剩余阻塞与下一步见[失败与待验登记](assurance/evidence/pending-and-next-2026-11-28.md)。
- 平台E2E：Native桌面宿主真实E2E九项与桌面到Web跨设备三项通过（[Native宿主验收](assurance/evidence/native-desktop-host-e2e-2026-11-15.md)）；Android应用与Web双向跨设备九项通过，使用模拟器（[移动端跨设备验收](assurance/evidence/mobile-cross-device-2026-11-16.md)）；模拟器offlineQa变体175项通过（[Android验收](assurance/evidence/android-instrumentation-2026-11-15.md)）。三套工装原先只存在于`.artifacts`，需要重建。
- WCAG 2.2 AA：自动审计两轮共21项通过，修复了车库与车型适配的标题层级；读屏与全部交互状态的人工核对仍待验，见[WCAG验收](assurance/evidence/wcag-core-flows-2026-11-20.md)。
- 真实SKU：两条真实Dunlop SKU经生产解析器核对并冻结同尺寸错合并陷阱，转录未经真人复核，见[真实SKU验收](assurance/evidence/professional-tire-identity-2026-11-15.md)。规范原件页面已变、不可按字节重得，相关身份用例现为 5 项条件跳过。
- 外部条件：首个真实AI采用用户指定的OpenAI Responses API，EPREL尚无Key；真人Golden、macOS／Linux／iOS硬件、生产部署与长周期运行均未具备。

## 长期有效的用户裁定

| 事项 | 裁定 |
| --- | --- |
| 真机验证 | 2026-11-20裁定：未经用户当次明确允许一律只用模拟器，任何真机操作都要先取得用户本人同意 |
| 分支、worktree与代理 | 须有当次明确授权；网络不通用直连加等待重试 |
| Shell | PowerShell一律使用7 |
| 产物卫生 | 按仓库[AGENTS.md](../AGENTS.md)执行，只删自己产生的目录，交付时写产物一行 |
| 私有信息 | 个人路径、设备序列号和账号不写进仓库文件 |
| 产品决策 | 2026-11-28：15 项全部按[决策单](plans/2026-11-28-v1-decision-sheet.md)的“建议”采纳 |

其余裁定与已落地的agent决策见全局交接卡。

## 已完成与后续顺序

1. 已完成：核对仓库与远端；两项材料裁定落地；三份 PDF 按冻结摘要恢复，私有材料禁删清单写入 `AGENTS.md`。
2. 已完成：`776119f` 默认全清单整体通过（6047／0／67）并归档；6 项 canary 跳过关闭；第三轮 5 项负载噪声已隔离归因。
3. 已完成：15 项产品决策按[决策单](plans/2026-11-28-v1-decision-sheet.md)的“建议”全部采纳；推送前审查并推送 `main`。
4. 下一接手优先：在安静机器上洁净重跑默认全清单（预期 6053／0／61），归档后删除槽目录；随后按“先 WCAG、再 Native／跨设备”固化 QA 工装。
5. 之后：推进 12 模块余项与 Toyo HL（领域级尺寸支持）；真实 AI、EPREL、平台矩阵、长周期监控、真人 Golden、部署恢复与 SLO 等外部条件到位后推进。

## 历史阶段

| 阶段 | 入口 |
| --- | --- |
| 决策裁定与交接（2026-11-28） | [决策单](plans/2026-11-28-v1-decision-sheet.md) |
| 失败与待验登记及下一步（canary 关闭 6 项） | [待验与下一步](assurance/evidence/pending-and-next-2026-11-28.md) |
| 材料恢复与默认全清单通过（776119f） | [全清单回归验收](assurance/evidence/full-manifest-regression-2026-11-28.md) |
| 默认全清单发现、配套断言同步及`.artifacts`清空后的现状 | [全局交接卡](AGENT-HANDOFF-2026-11-28-GLOBAL.md) |
| 真机验证冻结与WCAG自动审计 | [WCAG验收](assurance/evidence/wcag-core-flows-2026-11-20.md) |
| Android应用与Web跨设备 | [移动端跨设备验收](assurance/evidence/mobile-cross-device-2026-11-16.md) |
| Native桌面宿主E2E与桌面到Web跨设备 | [Native宿主验收](assurance/evidence/native-desktop-host-e2e-2026-11-15.md) |
| 首批PDF失败与浏览器409根因 | [根因确认](assurance/evidence/first-batch-pdf-failures-and-browser-409-2026-11-15.md) |
| 专业Golden PDF与真实Dunlop SKU | [Golden PDF交接](AGENT-HANDOFF-2026-11-15-GOLDEN-PDF.md) |
| AI显式成绩选择及两组真实报告 | [AI选择交接](AGENT-HANDOFF-2026-11-15-AI-SELECTION.md) |
| 捕获期限及真实滚阻论文 | [论文交接](AGENT-HANDOFF-2026-11-15-CRR2017.md) |
| 混合尺寸合同及三端离线 | [混合尺寸交接](AGENT-HANDOFF-2026-11-15-MIXED-SIZES.md) |
| 个人Garage及保存比较 | [个人资料交接](AGENT-HANDOFF-2026-11-15-PERSONAL-RECORDS.md) |
| 账户持久归属及会话轮换 | [账户归属交接](AGENT-HANDOFF-2026-11-15-ACCOUNT-OWNERSHIP.md) |
| 成绩PDF原件引用 | [测试PDF交接](AGENT-HANDOFF-2026-11-14-TEST-PDF.md) |
| 许可研究原件与捕获 | [材料交接](AGENT-HANDOFF-2026-11-14-MATERIAL.md) |
| 中国召回AI及监控 | [召回AI交接](AGENT-HANDOFF-2026-11-14-SAMR-AI.md) |
| 来源、PG权限、停机恢复与发布 | [阶段总览](AGENT-HANDOFF-2026-11-14-PUBLISH.md) |
| 更早实现总表 | [历史总表](AGENT-HANDOFF-2026-11-13.md) |

旧KIT C2沿封存状态和原始失败记录处理，细节保留在对应历史卡及验收中。旧卡中的`.artifacts/...`路径和发布回执均为清空前的历史记录。
