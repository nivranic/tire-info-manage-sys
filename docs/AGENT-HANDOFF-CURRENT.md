# 胎迹 Agent 接手入口

更新于2026-11-28。用户要求从长期、全局视角更新交接文档并给出交接提示词，本轮完成后暂停推进，后续实施等待用户明确接续。

先读[全局交接卡](AGENT-HANDOFF-2026-11-28-GLOBAL.md)，其中汇总用户裁定、V1记分牌、风险债务、待用户裁决的事项和接手提示词。需求以[原始规格](requirements/2026-09-26-tire-intelligence-original.md)为准。2026-11-15及以前的细节见[上一张汇总卡](AGENT-HANDOFF-2026-11-15-GOLDEN-PDF.md)。

## 先看这三件事

1. **`.artifacts`已被整体清空**（2026-11-27，不是接手agent所作）。旧卡和旧验收引用的`.artifacts/...`路径都已失效：历史回执、私有原件、QA工装和解析器bundle缓存不在磁盘上，回收站里没有对应条目。
2. **测试对私有原件有硬依赖。** `apps/api/tests/test_vehicle_pdf_runtime.py`与`test_vehicle_raw.py`断言一份官方车型PDF原件必须位于`.artifacts`下的冻结路径，采用路径上缺失时失败或报错而不是跳过。沿import链依赖它的共13个默认清单模块，2026-11-28实测421项中176通过、98失败、122错误、25跳过，分布见[全清单回归验收](assurance/evidence/full-manifest-regression-2026-11-28.md)。
3. **"全量通过"只能来自受管runner的默认清单**（214个文件、6114项，约3.5小时）。此前各轮的"243项"等数字是显式模块子集。默认清单在HEAD上目前不通过，原因就是第2条；修复后的整体通过从未被归档。

## 当前工程状态

- 合同与数据：数据库迁移为036，PG运行合同为postgres-runtime-schema@4，派生检索索引为accepted-heads-fts@7。最新阶段支持同场混合尺寸，SKU桥、关注、FTS、Web和离线消费者使用逐参测胎尺寸。
- 真实材料：许可论文完整捕获及22条真实转录值已验；AI显式成绩选择及两组真实报告已验；独立PDF引用和出版物角色合同已落地。原始材料已随`.artifacts`清空，重放条件见全局交接卡。
- 回归基线：2026-11-21首次运行默认全清单，暴露16项潜伏失败，根因是迁移033至036落地时配套断言没有同步，已在fbe502b修复。2026-11-28在HEAD上复验其中12个文件，11个通过，`test_vehicle_binary_review_boundary.py`有22项因官方PDF原件缺失失败；依赖该原件的13个模块共220项失败或错误，详见[全清单回归验收](assurance/evidence/full-manifest-regression-2026-11-28.md)。
- 平台E2E：Native桌面宿主真实E2E九项与桌面到Web跨设备三项通过（[Native宿主验收](assurance/evidence/native-desktop-host-e2e-2026-11-15.md)）；Android应用与Web双向跨设备九项通过，使用模拟器（[移动端跨设备验收](assurance/evidence/mobile-cross-device-2026-11-16.md)）；模拟器offlineQa变体175项通过（[Android验收](assurance/evidence/android-instrumentation-2026-11-15.md)）。三套工装原先只存在于`.artifacts`，需要重建。
- WCAG 2.2 AA：自动审计两轮共21项通过，修复了车库与车型适配的标题层级；读屏与全部交互状态的人工核对仍待验，见[WCAG验收](assurance/evidence/wcag-core-flows-2026-11-20.md)。
- 真实SKU：两条真实Dunlop SKU经生产解析器核对并冻结同尺寸错合并陷阱，转录未经真人复核，见[真实SKU验收](assurance/evidence/professional-tire-identity-2026-11-15.md)。规范原件已不在磁盘，相关身份用例现为条件跳过。
- 外部条件：首个真实AI采用用户指定的OpenAI Responses API，EPREL尚无Key；真人Golden、macOS／Linux／iOS硬件、生产部署与长周期运行均未具备。

## 长期有效的用户裁定

| 事项 | 裁定 |
| --- | --- |
| 真机验证 | 2026-11-20裁定：未经用户当次明确允许一律只用模拟器，任何真机操作都要先取得用户本人同意 |
| 分支、worktree与代理 | 须有当次明确授权；网络不通用直连加等待重试 |
| Shell | PowerShell一律使用7 |
| 产物卫生 | 按仓库[AGENTS.md](../AGENTS.md)执行，只删自己产生的目录，交付时写产物一行 |
| 私有信息 | 个人路径、设备序列号和账号不写进仓库文件 |

其余裁定与已落地的agent决策见全局交接卡。

## 用户明确接续后的顺序

1. 核对HEAD、origin/main和git status。
2. 先向用户确认两件事：清空前的私有原件有没有备份；私有材料以后放在哪里。得到答复前不重跑依赖原件的验收，不改动受保护路径。
3. 材料到位后在HEAD上重跑默认全清单，结果摘要写进验收文档后删除槽目录。在此之前不得声明全量通过。
4. 按用户裁决把QA工装固化为仓库脚本，处理私有材料的禁删清单。
5. 在不依赖外部条件的范围内推进12个模块的余项；真人Golden、真实AI、平台矩阵、长周期监控、WCAG人工项、部署恢复与SLO等外部条件到位后推进。

## 历史阶段

| 阶段 | 入口 |
| --- | --- |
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
