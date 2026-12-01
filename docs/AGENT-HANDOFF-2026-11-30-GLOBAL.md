# 胎迹 V1 全局交接 · 2026-11-30

## 三个里程碑

| 里程碑 | 已验证 | 接续验收 |
| --- | --- | --- |
| 本机候选版 | 封存 R8 的默认全量为 **6,072 通过、0 失败、61 条件跳过、0 未完成**，官方 SU7 PDF 正常业务链路 **8／8**。R9、R10、R11 的原运行中断。固定 R11 独立续跑终态为 **6,070／4／61／0**。R12 以最新 `main` 运行默认全量为 **6,069／8／61／0**，8 项失败集中在 PDF 索引与解析监督出口，并发负载停止后孤立复跑 13／13 通过；R13 同源复跑为 **6,058／19／61／0**，失败集中在车型二进制采纳，孤立复跑 136／136 通过。两轮共同边界是 8.0 s 解析预算与每次解析 2.4–2.6 s 的前置拷贝／校验；据此把预算改为 10.0 s 并把取槽等待拆为独立上限，R14 **6,076／1／61／0**、R15 **6,076／1／61／0**，R16／R17／R18 三轮均为 **6,077／0／61／0**；当前提交 `d447550` 上 R19 为 **6,071／4／63／0**（4 项车身二进制边界失败，根因待定位），两轮唯一失败分别属断言遗漏与负载敏感，均已修正或单独复跑通过；提交后的 `d9903f3` 上 R16 为 **6,077／0／61／0**（runner／pytest 均 0），是 R8 之后首轮零失败默认全量；随后修复并跑通实时 NHTSA 解析验收 **8／8**（6 条真实回执 3,922–5,093 ms）；受控 CPU 负载下 185／185 通过（179 条回执 P95 3,312 ms）；交付前 `009582e` 上 R17 再次 **6,077／0／61／0**（连续第二轮零失败） | 工程提交 `77eaa7045f0c2b59ec14c49912a4057bc87d0154` 已包含其后增量。以最新提交运行默认清单，验收要求 0 失败、0 未完成、源码和材料稳定、每项跳过有出处；解析预算与执行副本前置开销消除前，默认全量仍会出现与负载相关的失败。[R12 终态](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-30-r12-最新-main-默认全量终态) · [R11 终态](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-30-固定-r11-默认续跑终态) · [候选与 SU7](assurance/evidence/v1-local-candidate-2026-11-29.md) |
| 真人复核业务试点 | 6 组 Golden 候选及来源定位已整理，真人复核 **0／6**。R8 验证同尺寸错合并反例及受控站内通知。EU Safety Gate CC0 XML 与 US NHTSA 公开结构化召回具备试点样本证据 | 独立复核轴位、地区、厂家料号、载重、XL／HL、OE 与原件位置，复核样本错合并目标为 0。补来源许可、真实 OpenAI Responses 与 Embeddings、正式 EPREL 和自然变化后的送达。[真人复核包](assurance/evidence/v1-human-golden-review-2026-11-29.md) · [来源与许可](assurance/v1-release-status.md#来源与地区覆盖) |
| 正式 V1 | 12 个模块均有实现和本机工程证据。各版本及环境见发布表 | 10 项发布门槛均需发布级回执。13 项 SLO 关联正式环境、观测窗口和样本量。完成六类平台、正式权限、分发、监控及灾备。[发布验收](assurance/v1-release-status.md) |

## 十二个模块的接续重点

| 模块 | 当前证据与余项 |
| --- | --- |
| 轮胎查询 | Toyo 验收 87 条，其中 12 条 HL。普通尺寸、HL 与 R／ZR 已贯通 API、查询及离线筛选；以同一组样本复核最新 Windows、Web 和 Android，并扩大获准的 P0 地区覆盖。[Toyo](assurance/evidence/toyo-hl-2026-11-29.md) |
| 精确 SKU | 倍耐力按几何尺寸页定位，再按 SKU 明示标记筛选；Dunlop 新版两条同尺寸料号已分立。继续复核地区差异、同尺寸异版本及身份冲突，记录每个来源的字段出处。[真人复核包](assurance/evidence/v1-human-golden-review-2026-11-29.md) |
| 车型适配 | 首代 SU7 Max W4 选配前轴 `245/40R20`、后轴 `265/40R20`，官方材料支持轴位和系列；年款与精确原配料号待核。延伸到更多车型、配置和原生使用场景。[SU7 验收](assurance/evidence/v1-local-candidate-2026-11-29.md#r8-su7-浏览器复验) |
| 比较 | 正常界面已验证同尺寸不同料号的独立列和出处。增加许可范围内的真实混合尺寸、跨地区、冲突及召回样本，复核保存和报告重开。[R9 SU7](assurance/evidence/v1-local-candidate-2026-11-29.md#r9-su7-浏览器复验) |
| 测评库 | 已有逐胎尺寸与 22 条真实成绩，精确身份未明的成绩按独立场次。补真人转录核验、许可和实际 SKU 证据。[G05](assurance/evidence/v1-human-golden-review-2026-11-29.md) |
| 信息监控 | 安排任务、版本差异、站内通知与 SSE 已有本机证据；NHTSA、Safety Gate、SAMR 各有实际到期观测。继续记录去重、延迟、自然变更送达和长周期成功率。[发布验收](assurance/v1-release-status.md#来源与地区覆盖) |
| CRUD | 来源、规则、账户、偏好、手工修订和 Provider 管理有本机实现。正式部署验收覆盖两个账户的实体权限、API Key 轮换、BYOK 账本与管理员审计。[正式入口](assurance/v1-release-status.md#对外接口与正式入口) |
| 证据浏览 | 原件 SHA、Parser、来源和授权回读已贯通；核验首发来源可追溯率，演练远端对象与数据库一致恢复。[本机恢复](assurance/evidence/v1-local-recovery-2026-11-29.md) |
| 个性化 | 车库、关注、兴趣与保存比较已有正常入口，R9 Windows／Web **12／12**、Android 16 模拟器 **177／177**、Android／Web **9／9**。对最新共享客户端复核授权、历史拒绝和跨端一致性。[平台矩阵](assurance/v1-release-status.md#发布门槛) |
| AI 研究 | 查询、比较、报告与引用冻结以合成 Provider 验过。用真实 OpenAI Responses 从界面验证事实、原文支持、冲突和用量，另测真实 Embeddings 的检索质量。[真实 AI 冒烟合同](plans/2026-11-12-responses-smoke-grounding.md) |
| 对外能力 | REST、SSE、SDK、Webhook 和 API Key 已有本机证据。完成正式 SDK 接入、公网接收端实际送达、幂等与重投，按 P1 补 WebSocket 实时路径。[正式入口](assurance/v1-release-status.md#对外接口与正式入口) |
| 管理后台 | 健康、回滚、隔离、审计及任务入口已实现。正式环境补 IAM、数据库权限、全 P0 来源健康和回退演练。[发布门槛](assurance/v1-release-status.md#发布门槛) |

## 接手后直接执行

1. 读[当前入口](AGENT-HANDOFF-CURRENT.md)、[发布表](assurance/v1-release-status.md)、[全量回执](assurance/evidence/full-manifest-regression-2026-11-28.md)、[待验登记](assurance/evidence/pending-and-next-2026-11-28.md)、[决策单](plans/2026-11-28-v1-decision-sheet.md)及[原始规格](requirements/2026-09-26-tire-intelligence-original.md)。在仓库根用 PowerShell 7 核对 `git status --short --branch`、`git rev-parse HEAD origin/main` 和 `git ls-remote --exit-code origin refs/heads/main`。记录实际运行提交、工作区增量及材料摘要。
2. 先启动下面的默认全量，约 3 小时。机器正常响应时可并行独立工作。每项跳过按实际输入记录，canary 或倍耐力捕获清理后对应场景会条件跳过。归档四项计数、退出码、输入首尾一致性、资源关闭、断言位置以及 `result.json` 的字节数和 SHA-256，然后清理该轮自产槽。显式 `--targets` 用于专项诊断。
3. 固定 R11 的四项失败涉及 PDF 索引第 10、11 项、解析环境隔离第 3230 项和车型映射入库第 5587 项。PDF 前两项分别为 `parser_timeout` 和 `parser_cleanup_failed`。同序前 15 项专项 **15／15**，113 次解析已回收，四种 PDF 变更都拒答、保留 600 token 且只调用一次合成模型。最初第 8、9 项触发原因仍未知。按失败实际阶段采集副本准备、启动、解析、退出回收或车型二次请求的脱敏回执，再决定修订。[四项失败与位置](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-30-固定-r11-默认续跑终态) · [PDF 原始审计](assurance/evidence/v1-pdf-diagnostics-2026-11-29.md#r11-重启后默认顺序的原始审计)
4. Web 重建后先跑 WCAG 工装，覆盖实际 200% 缩放、键盘、焦点和 SU7 原件。最新 Safety Gate Parser `1.0.1` 已从官方周报验证 45 条告警、空日期与原件回读；专项浏览器还需核对周报索引可选项、日期展示和原件交互。随后重建 Windows 宿主及 Android 应用，用现有工装复验各端和 Web 链路。人工读屏、视觉对比度与完整交互需另记正式证据。[WCAG 工装](../scripts/wcag_core_flows_web_qa.mjs) · [Windows 工装](../scripts/native_desktop_core_qa.mjs) · [Android 工装](../scripts/native_android_web_core_qa.mjs) · [Safety Gate](assurance/evidence/safety-gate-2026-11-13.md#2026-11-30-试点周报中的空告警日期)

QA 的服务、构建和模拟器租约参数见各工装回执。SU7 使用正常浏览器入口验证，两轴、车库、原件、SKU 比较、关注和受控通知沿既有流程执行。[Web 命令与回执](assurance/evidence/wcag-core-flows-2026-11-20.md) · [Windows 命令与回执](assurance/evidence/native-desktop-host-e2e-2026-11-15.md#2026-11-29-工装固化与复验) · [Android 命令与回执](assurance/evidence/mobile-cross-device-2026-11-16.md#2026-11-29-工装固化与模拟器复验)

```powershell
apps/api/.venv/Scripts/python.exe -X utf8 -B scripts/run_api_worker_regression.py --phase run --output-root .artifacts/<新短槽>
```

## 发布顺序与依赖

- 15 项产品决策均已按决策单建议采纳。首发范围为乘用车与 SUV，地区为中国、EU／UK、US。中国合规成为瓶颈时可先交付 EU／UK＋US 试点，逐地注明实际可用范围。当前 UK 轮胎召回批量入口返回 403，数据与再分发许可仍待确认。米其林五站试点用途待批准，已在本机验证停用配置。优先推进已获准来源、复核包和引文链。[决策单](plans/2026-11-28-v1-decision-sheet.md) · [地区覆盖与许可](assurance/v1-release-status.md#来源与地区覆盖)
- 真人复核优先从可重开的 G01、G02、G05 开始，再按新版本原件处理 G04、G06。G03 待获准补采。正式 EPREL Key、OpenAI Responses 和 Embeddings 配置到位后运行真实验证。等待期间推进独立工作，并记录各次真实请求与用量的证据范围。[真人复核包](assurance/evidence/v1-human-golden-review-2026-11-29.md) · [发布依赖](assurance/v1-release-status.md)
- 正式矩阵为 Web、Win10、Win11、macOS、iOS、Android，Linux 后续兼容。已有未签名 Windows x64 MSIX、R11 测试签名 Android HTTPS AAB、独立 iOS 工程底稿。补 iOS 桥接与模拟器、macOS 签名 DMG、Windows 正式签名安装升级和 App Store／Play 分发。[平台证据](assurance/v1-release-status.md#发布门槛)
- 正式环境逐项复验账户权限、授权回退、来源许可、适配器健康和 Parser、数据库、远端对象一致恢复。本机恢复测得 RPO 1.891 秒、RTO 18.781 秒，正式目标为 **RPO ≤15 分钟、RTO ≤60 分钟**。99.9% 可用性按后期目标持续观测。性能按队列、复制、子进程启动、解析及上游响应分别计时。[本机恢复](assurance/evidence/v1-local-recovery-2026-11-29.md) · [13 项 SLO](assurance/v1-release-status.md#slo-观测)

## 授权与材料

- PowerShell 使用 7。移动端只用模拟器，当前连接的物理设备不得安装、查询或操作。真机、Git 分支、worktree、代理与子代理各需当次授权。直连网络，推送前审查 `origin/main..HEAD`。
- 保护三份冻结 PDF 和对应目录。旧 Dunlop 原件与两份 R74 JSON 回执维持缺失及原有条件跳过。新网页或新转录以独立版本登记。[材料保全](../AGENTS.md)
- 源码与文档只用仓库相对位置或环境变量。测试产物、原件、账号、令牌和设备标识留在本机。归档后按产物卫生规则只清理自产目录。旧中断槽和独立候选 ZIP 的摘要见历史回执。[旧槽状态](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-30-三轮默认回归中断与-r11-续跑) · [候选 ZIP](assurance/evidence/v1-local-candidate-2026-11-29.md#r11-执行副本目录与浏览器工装)
