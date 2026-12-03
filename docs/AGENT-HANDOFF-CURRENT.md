# 胎迹 Agent 接手入口

## 当前状态（2026-12-01）

- 交付提交 `efb0512`（`main` ＝ `origin/main`，工作区干净）。默认全量 R28 在 `adc1ff0` 上、R27 在 `b18e2b0` 上均为 **6,077／0／61／0**（两轮零失败，运行时带未提交诊断、产品代码未改；失败诊断钩子已验证可写）；R26 **6,075／2**、R25 **6,073／4**、R24 **6,074／3**（三轮 9 项 `OSError` 全部落在 `<external>:615`／`:623`，与 R22 相同；失败模块每轮不同，单模块复跑 0 失败）；R23 在 `efb0512` 上为 **6,077／0／61／0**（2 小时 36 分，`result.json` 52,598 B `4a4597f0…`）；此前 R22 在 `02f1253` 上为 **6,075／2／61／0**（2 项 `OSError` 在解析运行时模块，单独运行 49／49 全绿，R23 未复现）；零失败全量 R21 在 `f17ddcb` 上为 **6,075／0／63／0**（runner／pytest 均 0，3 小时 25 分，全程无并发命令）；此前 R20 `a124f69` **6,070／5／63／0**、R19 `d447550` **6,071／4／63／0**，两轮的失败模块单独运行全绿（25／25、57／57），属时序／负载敏感的环境抖动，根因未定位。跳过 63 项比 R18 多 2 项，为 Pirelli 独立实时捕获回放；该捕获已从一份早前 QA 运行的副本逐字节恢复（`.artifacts/pirelli/research/`，589,650 B `ed008f76…`、598,355 B `62ad2512…`，与 `scripts/su7_candidate_qa.py` 的字节钉死一致），模块 114／114、SU7 核心链路 9／9、Windows／Web 桌面核心链路 12／12、Android 16／API 36 模拟器 instrumentation 177／177、与 Web 双向车库 9／9 通过；2026-12-02 同 URL 重抓已是 590,511／599,216 字节，官网页面已变，夹具仍以原始字节为准。该目录不入库，但和冻结原件一样不要随 `.artifacts` 一起清理。（runner／pytest 退出码 3／1，3 小时 18 分），4 项失败全在车身二进制边界用例，已在联合复跑中复现但未定位根因，详见[全量记录](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-12-01-r19-默认全量车身二进制边界-4-项失败d447550)；上一个零失败全量是 R18 在 `f872b42` 上的 6,077／0／61／0，此前 R17 在 `009582e` 上同为 6,077／0。
- 客户端：`apps/web`、`apps/desktop`、`apps/mobile`、`packages` 自 `a9f411c` 起 **0 行改动**。2026-12-03 在 `bc18456` 的当前构建上复验 WCAG 双浏览器各 **29／29**（Chrome `158.0.8127.89`、Edge `158.0.4370.45`，均带 `--browser-zoom --su7-fixture`）、SU7 核心 **9／9**、Windows／Web 桌面核心 **12／12**（离线包 12,471 B）；Safety Gate 周报自动化停在 `index_consent_required`（实时来源需人工同意，未绕过），Android 侧本轮新建 AVD `ti-qa-36` 复跑 instrumentation **177／177**（JUnit 142.228 s）与 Android／Web 双向车库 **9／9**，物理设备未操作。工作区类型检查 4/4 通过，JS 单元测试 **123／123**（web 69、desktop 22、mobile 24、pwa 8）。
- 已知边界：两个轮胎 SKU 的证据包为 82,445 B，超过 44,000 B 上限；单 SKU 42,385 B（96.3%），其中字段分辨材料占 80.5%。界面只发单个轮胎引用；`report_acceptance.py` 与 `knowledge_acceptance.py` 已改为单变体成包并显式断言两变体 422。
- 分发封存：新封存解析包经 `verify_bundle` 接受（18 个解析器、`limits` 10 s／2 并发），改动限额的旧式清单被拒（`parser_bundle_integrity_failed`）；[回执](assurance/evidence/parser-bundle-reseal-2026-12-01.md)。正式安装包布局与签名仍需部署验收。
- 主要阻塞：正式部署与目标平台验证、获准来源许可、真人 Golden（0／6，解析器评估批准亦返回 `golden_set_required`）、真实 OpenAI Responses 与 EPREL 凭据、分发重新封存解析包。另建议正式 Windows 主机配杀毒排除基线：本机带实时防护且并发负载时，解析前置一度约 9 秒、只剩约 1 秒余量，PDF 正文索引会 503 `parser_timeout`（[实测](assurance/evidence/v1-parser-copy-timing-2026-11-29.md#2026-12-03-前置拷贝为何变慢新文件首次读取被扫描)）；2026-12-03 起执行副本按需裁剪，PDF 索引只复制 2 个模块、整体 0.7 秒，轮胎类来源 199／208 个文件、约 3.5 秒，R32 默认全量 **6,072／3／61／0**（3 项在 `test_vehicle_binary_reparse.py`，单模块复跑 21／21）（[裁剪记录](assurance/evidence/v1-parser-copy-timing-2026-11-29.md#2026-12-03-执行副本按需裁剪r32)）。
- 以下按轮次保存现场记录；以本节为准，细节见各轮与 [全局交接](AGENT-HANDOFF-2026-11-30-GLOBAL.md)、[发布验收表](assurance/v1-release-status.md)。

## 2026-11-30 R12 最新 main 接手轮（本轮已归档）

09:42 香港时间接手。`HEAD`、本地 `origin/main` 与 GitHub `main` 均为 `a9f411c381a5dddc9e6ec6b85bb3a6eca535f659`，工作区干净。GitHub 直连需 `git -c http.version=HTTP/1.1`，默认 HTTP/2 握手被重置，本轮两次 `fetch` 仍被重置。三份冻结 PDF 字节与摘要均匹配；R74 复核 JSON 与 Dunlop 冻结页按登记缺失。

09:43–12:44 以当前源码执行默认全量，槽 `.artifacts/v1-31d427/`，未传 `--targets`。214 个模块收集 **6,138 项**（比 R11 多 3 项，均为 Safety Gate `1.0.1` 新增用例），`nodeids.json` 为 1,110,733 B、SHA-256 `25c6d45126b1d8f0eedbdafe6c07dd43adf15305fb60e0d3b1863e675532d5a1`。终态 **6,069 通过、8 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 3／1，分类 `raw_verdict_preserved`。874 项受管源码首尾一致（`12e2ec63…`），只读备份未变，资源关闭，守卫意外拒绝与真实 Provider／接收端调用均为 0。8 项失败（3 项在 PDF 索引段，4 项停在解析监督出口 `parser_runtime.py:368`，另 1 项为同族调用阶段断言）在并发负载停止后孤立复跑 **13／13 通过**，归为负载／并发敏感，未修改产品源码。[R12 终态](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-30-r12-最新-main-默认全量终态) · [PDF／解析隔离／车型映射追踪](assurance/evidence/full-manifest-regression-2026-11-28.md#pdf-索引解析隔离与车型映射)

- 当前 `main` 生产构建（BUILD_ID 21 B，SHA-256 `8bda820a0ce17be148267975fdb7a9ca19122138d00805ee156b4e274c656c8a`）在 Edge `158.0.4370.45` 与 Chrome `158.0.8127.38` 各 **29／29**，含实际 200% 缩放、登录错误焦点和 SU7 原件焦点。[R12 Web](assurance/evidence/wcag-core-flows-2026-11-20.md#2026-11-30-r12-最新-main-双浏览器复验)
- Safety Gate 周报索引在并行负载下三次 `parser_timeout`：8.0 s 预算实测 8,172–9,453 ms，其中两次子进程已退出码 0 并产生完整 282,500 B stdout；同一 393,312 B 索引纯解析仅 113.4 ms。负载回落后同一构建从正常界面完成索引、`Report-2021-15`、45 条告警日期与原件面板 **8／8**。[超时与复验回执](assurance/evidence/safety-gate-2026-11-13.md#2026-11-30-全量并行期间的周报索引解析超时)
- 同负载下 NHTSA `23T001000` 正常入口返回 `live`、1 条记录，原件 1,331 B 摘要一致。[NHTSA](assurance/evidence/v1-nhtsa-source-2026-11-29.md#2026-11-30-全量并行负载下的正常入口复验)
- 真实 AI：专用 `TI_OPENAI_MODEL`／`TI_OPENAI_API_KEY` 缺失，冒烟退出 2、`ai_configuration_required`，未发起 Provider 请求；用户级环境配置为 `anthropic`，与指定的 OpenAI Responses 不一致。EPREL 仍缺 Key。真人 Golden 前三次原件摘要复核一致，复核仍 0／6。

10:19–10:54 已完成其余客户端复验。Windows debug 打包宿主与 Web **12／12**（EXE 25,682,432 B／`2b2cee6a…`）；Android 16／API 36 模拟器 instrumentation **177／177**（143.606 s，`INSTRUMENTATION_CODE -1`）并与 Web 双向车库 **9／9**；SU7 核心链路 **9／9**（两轴、原件 3,240,150 B 与摘要、车库、两条同尺寸 SKU 比较、关注、尺寸兴趣与 1 条受控通知）；Safety Gate 周报 **8／8**（1,126 份索引、`Report-2021-15`、45 条告警日期、原件面板与 CC0 证据）。新增工装 `scripts/su7_core_browser_qa.mjs` 与 `scripts/safety_gate_weekly_browser_qa.mjs`。

产物：本轮自产 25.22 GB、242,792 个文件（回归与客户端槽、Web 构建、Tauri debug target、Android APK 与前端 dist）已全部清理，保留 0。三份冻结 PDF 与 G02 倍耐力原件复核仍匹配，`AGENTS.md` 私有清单未动。

## 2026-11-30 R13 同源复跑（外部并发负载）

13:05–16:20 在 R12 的同一 `main` `a9f411c` 上再跑一次默认全量（未传 `--targets`，槽 `.artifacts/v1-1504c0/`），`nodeids.json` 与 R12 字节一致。终态 **6,058 通过、19 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 3／1。19 项失败全部落在车型二进制与 PDF 运行时模块：17 项为 `not_started`／`vehicle_source_fetch_failed`（隔离解析抛错后被 API 归一化，无回执），1 项停在监督器出口 `parser_runtime.py:368`，1 项为 PDF 错误码断言。期间同机另有独立项目的 pytest 并发（进程快照 14,465 B／`0c4e6df8…`），桌面 CPU 占用约 19%。

失败收敛到同一根因：R13 内 282 条已完成解析回执的 `elapsed_ms` 中位 **4,813 ms**、P95 **7,578 ms**、最大 8,516 ms，而预算固定 8.0 s；空闲机器上单次解析的前置拷贝／校验为 **2.06–2.17 s**（107 个文件、三次树扫描），子进程启动 0.18–0.22 s。逐文件 `fsync` 仅约占 3%，耗时集中在树扫描与路径检查。[前置开销与分布](assurance/evidence/v1-parser-copy-timing-2026-11-29.md#2026-11-30-r13-解析前置开销与-elapsed-分布)

并发停止后单独复跑本轮失败的 5 个模块，**136／136 通过**、退出码 0（`result.json` 23,137 B／`80b55438…`）。本轮未修改产品源码；可选处置为「取槽等待与拷贝／校验单独设限」「按封存包摘要缓存已核验执行副本」或「提高 `TIMEOUT_SECONDS` 并同步调整超时用例」，需决定后实施并重跑默认全量与 Parser 专项。

产物：本轮自产 14.44 GB、278,253 个文件（两轮默认全量槽及其测试库）已清理，保留 0。

## 2026-11-30 R14／R15 解析预算修订与复验

按 R13 的收敛结论修订解析监督：`TIMEOUT_SECONDS` 8.0 → **10.0**（发布表「来源超时 每源 5–10 s」的上限），新增 `QUEUE_SECONDS = 10.0`，取槽等待不再消耗执行预算；同步更新 `test_parser_runtime.py` 的常量断言与队列用例、七个验收脚本的 `wall_seconds` 期望，以及 `scripts/regression_children.py` 的 `REVIEWED` 摘要。解析专项 99／99、`test_reparse.py` 34／34 通过。

R14（18:48–21:00）**6,076／1／61／0**：唯一失败是 `test_reparse.py:145` 仍期待 8，修正后该模块 34／34；R12／R13 记录的解析失败面全部未复现，全程比 R13 缩短约一小时。R15（21:02–23:50）**6,076／1／61／0**：唯一失败是 `test_recall_parser_releases.py:160` 部署切换后的 `data_state` 断言（57.6 s），单独复跑 **16／16** 通过，归为负载敏感，未定位到产品缺陷。

既有 15 个封存包在修订后返回 `parser_bundle_policy_incompatible`，分发打包阶段需重新封存；本机已用 `seal_deployed_bundle()` 验证新策略可正常封存与复验。

产物：本次自产 25.33 GB、475,330 个文件（两轮默认全量槽、三个专项槽与测量回执）已清理，保留 0。

## 2026-12-01 R16 提交后默认全量全绿

00:20–02:32 在 `d9903f3` 上执行默认全量（槽 `.artifacts/v1-bc2451/`），终态 **6,077 通过、0 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 0／0，`raw_verdict_preserved`、`not_a_full_suite_pass = false`，输入稳定、资源关闭、备份未变、意外拒绝与真实 Provider 调用 0。这是 R8（6,072／0）之后第一轮零失败默认全量。

同轮 1,398 个测试库的 309 条解析执行记录中，308 条完成回执的 `elapsed_ms` 中位 **2,969 ms**、P95 **3,110 ms**、最大 **5,000 ms**，无 ≥7,000 ms 样本；R13 对应为 4,813／7,578／8 条 ≥8,000（两轮负载不同，非受控对比）。NHTSA 生产入口复核返回 200、1,331 B，与既有原件一致；`recall_parser_acceptance.py` 的 403 已定位为脚本未注册管理员会话（权限批次后的评审要求），补注册后 8／8 通过，6 条真实解析回执 3,922–5,093 ms，均在 10 s 预算内。[实时验收](assurance/evidence/v1-nhtsa-source-2026-11-29.md#2026-12-01-预算修订后的实时验收修复脚本后)

R17 交付前复跑：03:14–05:10 在 `009582e` 上执行默认全量，**6,077／0／61／0**（runner／pytest 均 0，1 小时 56 分，1,398 个测试库 309 条解析记录中 308 条完成回执中位 2,657 ms、最大 3,187 ms），连续第二轮零失败。[R17](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-12-01-r17-交付前源码上的零失败默认全量)

离线验收巡检：`test_event`、`vehicle_quality`、`garage`、`object_store`、`research` 五项通过；`report_acceptance.py` 与 `knowledge_acceptance.py` 曾因证据包 **44,000 B 上限**在 2 个 SKU 时返回 422；已改为单变体成包并断言两变体 422，两脚本复跑通过（报告三种导出与知识检索）（单 SKU 42,385 B 已占 96.3%，字段分辨材料占 80.5%；界面为单引用路径，未触发）。已记录为待产品决策的边界，未改产品上限。[巡检回执](assurance/evidence/v1-acceptance-sweep-2026-12-01.md)

来源管理工装修复：`source_settings_acceptance.py` 的目录总数硬编码 11（现为 18）与匿名会话（写路径已要求管理员）两处陈旧假设已修，`369dde5` 上合成夹具复跑 **6／6** 通过，无外部请求、无真实子进程。[回执](assurance/evidence/source-settings-acceptance-2026-12-01.md)

受控负载复验：02:41–03:11 在 4 个忙循环（20 逻辑处理器，CPU 59%–72%）下复跑 R12／R13 的 5 个车型二进制模块加 `test_parser_runtime.py`，**185／185 通过**；179 条解析回执中位 2,891 ms、P95 3,312 ms、最大 3,969 ms，无 ≥7,000 ms 样本。[受控负载](assurance/evidence/v1-parser-copy-timing-2026-11-29.md#2026-12-01-受控-cpu-负载下的解析预算复验)

产物：本轮自产 **14.57 GB、289,945 个文件**（R17 槽 12.31 GB／216,889 与受控负载槽 2.26 GB／73,056）已清理，保留 0。

接续：在正式部署与目标平台验证 P0／P1 与接入缺口；按发布表补获准来源、真人 Golden 与正式验收；解析执行副本的进一步降耗（缓存已核验副本）待定。OpenAI Responses 与 EPREL 仍缺凭据。

## 2026-11-30 交接与接续

R8 已通过本机候选验收，最近一次通过的默认全量为 **6,072／0／61／0**，同版 SU7 正常应用界面 **8／8**。固定 R11 续跑终态为 **6,070／4／61／0**，用例顺序和源材料一致，四项失败已归档。本轮工程提交为 `77eaa7045f0c2b59ec14c49912a4057bc87d0154`，包含其后的 Safety Gate 修订、回归观测和客户端改动，默认全量仍待验。[R8 全量](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r8-本机候选默认全量通过) · [R8 SU7](assurance/evidence/v1-local-candidate-2026-11-29.md#r8-su7-浏览器复验) · [R11 终态](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-30-固定-r11-默认续跑终态)

本会话交接后按用户要求暂停。收到接手提示词的新会话直接从当前 `main` 核对源码和材料，开新短槽运行默认清单，随后先做 WCAG，再做 Windows／Web 与 Android 模拟器／Web 复验。业务试点和正式发布依赖在全局交接与发布验收表维护。[全局交接与启动顺序](AGENT-HANDOFF-2026-11-30-GLOBAL.md) · [10 项发布门槛与 13 项 SLO](assurance/v1-release-status.md) · [15 项已采纳决策](plans/2026-11-28-v1-decision-sheet.md)

Safety Gate `1.0.1` 的官方周报、日期与原件在正常 API 入口通过，生产 Chrome 通用 WCAG 实际 200% **27／27**。周报专项浏览器止于索引选择，日期、原件交互和最新 Native 待验。以下保留各轮现场记录。[来源与浏览器验收](assurance/evidence/safety-gate-2026-11-13.md#同一生产构建的浏览器复验)

## 2026-11-30 三轮中断与固定 R11 续跑

01:32 香港时间核对本机进程和原槽。R9、R10、R11 均已停止，未产生 `result.json`。Windows 记录了 01:27 的非正常关机与重启，关机根因及各 runner 的精确停止时刻仍待证。已归档各轮完成数、未完成数及 `progress.jsonl` 摘要，原槽保留供追查。R8 的 **6,072／0／61／0** 仍是本机候选通过回执。[中断回执](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-30-三轮默认回归中断与-r11-续跑) · [R8 终态](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r8-本机候选默认全量通过)

01:33 逐项核对 R11 的 874 项受管源码、11 份材料及候选 ZIP 后，以同一固定副本另开 `.mimosa/rb0/.artifacts/r11b/`。新轮按默认清单收集 **6,135 项**，`nodeids.json` 与原 R11 字节一致。工作区在启动检查时有 82 项变更，63 项封存覆盖和 874 项受管文件均匹配 R11，其余 19 项均位于 `docs/`。本轮随后单独修订工作区 runner，将原有脱敏失败位置和跳过原因同步写入进度文件，该修订有专项回执，仍待默认全量纳入。[续跑与工装回执](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-30-三轮默认回归中断与-r11-续跑)

01:40，固定 R11 重建生产 Web 后，Edge 与 Chrome 在实际 200% 缩放下各 **29／29**，含登录错误和 SU7 原件焦点。浏览器与环回服务已退出。R11 默认续跑第 5 项已通过，原轮的失败继续留在原回执。[R11 Web 复验](assurance/evidence/wcag-core-flows-2026-11-20.md#r11-重启后生产-web-复验)

R11 续跑第 7–9 项通过原有拒绝、实际用量和一次模型调用断言。第 10、11 项在文档索引阶段分别出现 `parser_timeout`、`parser_cleanup_failed`，未进入后续证据损坏注入。原始审计已按只读方式核对，默认全量保留失败并继续执行。[PDF 审计](assurance/evidence/v1-pdf-diagnostics-2026-11-29.md#r11-重启后默认顺序的原始审计)

R9 曾失败的分页检索第 50、51 项在 R11 续跑通过。同期复核了四个市场的监管来源许可，EU Safety Gate 的 CC0 周报 XML 和 NHTSA 的公开结构化召回可列入试点样本。中国与英国仍有各自的来源许可或分发缺口，见发布表。[监管来源的试点范围](assurance/v1-release-status.md#监管来源的试点使用范围)

01:56，保留原顺序的 R11 前 15 项分段诊断 **15／0／0／0**。113 次解析正常退出并回收，监督耗时 P95 为 4,656 ms。四种 PDF 变更在诊断中全部到达模型后的拒绝断言。默认全量仍保留第 10、11 项原失败并继续。[分段诊断回执](assurance/evidence/v1-pdf-diagnostics-2026-11-29.md#r11-续跑期间前-15-项分段诊断)

02:15，监管试点发现 Safety Gate 一条空告警日期导致整份周报拒绝。工作区 Parser `1.0.1` 已通过原字节重放及同周报正常线上查询，45 条告警完整保留，空告警日期为 `null`。九个受管模块 **202／202**，Web 单测 **69／69**，四个 TypeScript 项目通过。固定 R11 默认全量仍用原输入。[原件与修订回执](assurance/evidence/safety-gate-2026-11-13.md#2026-11-30-试点周报中的空告警日期)

## 2026-11-30 R11 解析准备与复验

R10 的默认前十项分段诊断为 **3／7／0／0**。四项 PDF 变更用例中，前三项停在模型派发前，第四项验证拒绝、600 token 用量及一次模型调用。R11 减少写执行副本时对同一父目录的重复创建，并纳入 Edge 实际缩放工装修订。R11 已封存，先跑 Parser 路径和封存专项，再按实际回执登记结果。R9、R10 的原默认全量继续独立运行。[PDF 分段诊断](assurance/evidence/v1-pdf-diagnostics-2026-11-29.md#r10-默认前缀分段诊断) · [R11 封存](assurance/evidence/v1-local-candidate-2026-11-29.md#r11-执行副本目录与浏览器工装)

00:26，R11 的 Parser 受管专项为 **99／3／0／0**。三项失败汇合在监督器报错出口，批次收尾活跃子进程为 0。已启动 R11 前十项的进程启动分段诊断。[Parser 专项](assurance/evidence/v1-parser-copy-timing-2026-11-29.md#r11-路径封存与进程专项)

00:35，R11 同序诊断 **5／5／0／0**。进程启动与 Job 绑定均没有重现 R10 的长延迟。五次失败记录到副本准备、子进程结果等待及退出后的完整性核验耗尽端到端解析预算，进程均已回收。R11 继续作为待验版本。[R11 PDF 诊断](assurance/evidence/v1-pdf-diagnostics-2026-11-29.md#r11-默认前缀与子进程阶段)

00:58，固定 R11 的 Android Release AAB 已出包。测试证书签名和严格签名检查通过，DEX 中实际包含测试 HTTPS origin。本轮无设备操作。正式签名、商店分发和正式端点继续待验。[Android AAB](assurance/evidence/android-instrumentation-2026-11-15.md#2026-11-30-r11-release-aab-本机签名检查)

01:01，固定 R11 的默认全量已启动，收集 6,135 项，与 R10 同序。三轮默认清单均保留原输入、原顺序和独立回执。[R11 默认全量](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-30-r11-锁定默认全量)

## 2026-11-29 R10 SAMR 修订

R9 的 SAMR 首次自然调度因上游 304 的 ETag 与请求值不同而拒绝复用。R10 对该冲突尝试一次限速下的无条件读取，受管专项 **159／159**。真实来源独立诊断观察到冲突 304 后无条件请求 200，原件校验通过。R10 的两个实际到期周期均成功并释放租约，原件摘要一致，通知数 0。[真实回执与修订](assurance/evidence/samr-cn-source-2026-11-14.md#2026-11-29-samr-条件验证与自然调度)

R10 已从 63 项封存覆盖文件的固定副本启动默认全量，收集 **6,135** 项。R9 原默认清单仍独立运行。两轮以各自终态回执判定。[R10 源码](assurance/evidence/v1-local-candidate-2026-11-29.md#r10-samr-条件响应修订) · [R10 默认全量](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r10-锁定默认全量)

11 月 30 日 00:04，R10 默认序号 6–15 已记录调用阶段失败，保留原轮继续运行。另修正 Edge 实际缩放工装，生产 Web 在 Edge 与 Chrome 各通过 28 项，SU7 原件检查均停在解析阶段。正在按冻结材料复查失败阶段。[R10 默认进度](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r10-锁定默认全量) · [Edge 与 Chrome](assurance/evidence/wcag-core-flows-2026-11-20.md#2026-11-30-r10-edge-实际缩放复验)

## 2026-11-29 R9 Web 无障碍修订

R9 修复实际 200% 缩放下的登录报错焦点和车型原件焦点。Chromium 工装 **29／29**，稳态专项 **8／8**，Web 单测 **69／69**，生产构建以及各工作区类型检查通过。R9 ZIP 已封存，当前工作区的 874 项默认清单输入与 R8 相同。R8 本机候选的回执仍有效，R9 同版本的 SU7、Windows／Web 和 Android 16 模拟器／Web 已通过，默认全量终态待归档。[R9 源码](assurance/evidence/v1-local-candidate-2026-11-29.md#r9-web-无障碍修订) · [浏览器回执](assurance/evidence/wcag-core-flows-2026-11-20.md#2026-11-29-r9-实际缩放焦点修复)

23:12 香港时间，锁定 R9 副本启动默认全量，已收集 6,133 项，与 R8 同序。运行槽为 `.mimosa/r9a/.artifacts/full/`，本轮先归档终态再清理。上一轮五份 WCAG 回执摘要已重新核对，临时槽及 Web 构建共回收 411,562,817 B。[R9 固定输入](assurance/evidence/v1-local-candidate-2026-11-29.md#r9-web-无障碍修订) · [WCAG 清理记录](assurance/evidence/wcag-core-flows-2026-11-20.md#2026-11-29-r9-实际缩放焦点修复)

23:21，锁定 R9 生产 Web 的 SU7 核心流程 **8／8**。官方 PDF、前后轴、车库、同尺寸不同 SKU 比较、精确关注和受控通知均从应用界面核验。另已构建 R9 Windows 打包宿主及 Android OfflineQa 应用和测试包，Android Java 单测 **157／157**。原生端运行回执待验。[R9 SU7 浏览器复验](assurance/evidence/v1-local-candidate-2026-11-29.md#r9-su7-浏览器复验)

23:23，R9 Windows 11 打包宿主与 Web **12／12**，已核对测试凭据、目录和端口回收。默认全量第 7–10 项 PDF 拒绝用例 **4／4**，最初两项不稳定失败的触发原因仍待原始证据。随后启动 Android 16 模拟器，应用运行回执待验。[R9 Windows](assurance/evidence/native-desktop-host-e2e-2026-11-15.md#2026-11-29-r9-打包宿主与-web-复验) · [R9 PDF](assurance/evidence/v1-pdf-diagnostics-2026-11-29.md#r9-默认顺序阶段观察)

23:31，R9 Android 16 模拟器 **177／177**，与 Web 双向车库 **9／9**，已核对 APK 字节、卸载、ADB 映射、模拟器和端口关闭。默认全量第 50、51 项分页检索均已记录失败，仍按原顺序运行。两项已启动独立脱敏诊断，完整回执仍待终态。[Android 16](assurance/evidence/android-instrumentation-2026-11-15.md#2026-11-29-r9-android-16-模拟器) · [Android／Web](assurance/evidence/mobile-cross-device-2026-11-16.md#2026-11-29-r9-android-16-与-web)

## 2026-11-29 R8 本机候选通过

R8 已通过本机候选验收。19:29–22:42 香港时间的独立默认全量为 **6,072 通过、0 失败、61 条件跳过、0 未完成**。6,133 项默认顺序、874 项源码、11 件材料和各终态回执均已核对。同步验收版本时核对 R6 工作区原字节，只更新 R8 的七个差异文件。其后工作区 874 项受管源码和 ZIP 中 57 个覆盖文件均与本轮候选逐字节一致。验收时 `HEAD`、本地 `origin/main`、直连查询的 GitHub `main` 均为 `1f737b6e254598330d859fada5c41b5615818e7b`，工作区有 75 项变更，暂存区为空。[默认全量终态](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r8-本机候选默认全量通过) · [源码与重建核对](assurance/evidence/v1-local-candidate-2026-11-29.md#字节级重建核对)

- 同版本 SU7 完整浏览器流程 8／8，覆盖前后轴、车库、官方原件、同尺寸不同 SKU 比较、关注和受控通知。年款与精确原配 SKU 仍按材料范围留待核实。Golden 的 3 项受控反例通过，首批 6 组真实样本等待独立真人复核。[SU7](assurance/evidence/v1-local-candidate-2026-11-29.md#r8-su7-浏览器复验) · [真人复核包](assurance/evidence/v1-human-golden-review-2026-11-29.md#真人复核与记账)
- PDF 安全拒绝四项均通过，最初第 8、9 项失败的触发原因仍待原始证据。R7 的 SDK 路径、子进程恢复与车型审批失败在 R8 默认顺序均通过。R6 的 72 项、R7 原目录的 10 项、更正目录的 33 项原始失败均独立归档。[PDF 诊断](assurance/evidence/v1-pdf-diagnostics-2026-11-29.md#r8-默认顺序阶段观察) · [各轮终态](assurance/evidence/full-manifest-regression-2026-11-28.md)
- Web 键盘、无障碍树及 200% 缩放焦点专项 8／8。Safety Gate 两个实际到期周期均成功，验证官方 XML 字节变化时 110 条未变告警保持去重。人工读屏、真实变化后的通知送达和生产观测仍待验。[Web 专项](assurance/evidence/wcag-core-flows-2026-11-20.md#2026-11-29-web-键盘焦点和无障碍树) · [自然调度](assurance/evidence/safety-gate-monitoring-2026-11-13.md#2026-11-29-r8-自然调度观测)

真人试点待独立复核人与首发来源许可。真实 OpenAI Responses、Embeddings、EPREL、正式平台签名与系统验收、正式部署权限和灾备，以及长周期 SLO 继续按实际证据入表。R6、两轮 R7 和 R8 的回执均已归档，四个默认运行槽均已回收。R8 槽回收 13,162,875,194 B，保留源码 ZIP 和固定输入副本供复验。[清理记录](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r8-本机候选默认全量通过) · [发布验收及外部依赖](assurance/v1-release-status.md)

### 接续工作

1. 以 R8 ZIP 与源码清单核对工作区候选字节。需要更新候选时，记录源码与材料变化，按影响范围先补 WCAG，再复验原生端与跨设备流程。新的回执使用默认全量清单和独立短槽。[源码重建](assurance/evidence/v1-local-candidate-2026-11-29.md#字节级重建核对) · [默认清单](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r8-本机候选默认全量通过)
2. 真人试点先核对可重开的 G01、G02、G05，横滨与 Dunlop 按复核包记录官方新捕获摘要，Toyo 补采以用途许可为前提。独立复核完成后再统计经复核样本的错合并数。首发按地区登记采集、展示和分发的许可及覆盖，EPREL 等待 Key 期间继续推进其他来源。[真人复核包](assurance/evidence/v1-human-golden-review-2026-11-29.md#真人复核与记账) · [来源与地区覆盖](assurance/v1-release-status.md#来源与地区覆盖)
3. 正式环境到位后按发布门槛表逐项记录版本、环境、样本窗口和回执。人工读屏、平台签名及安装升级、真实 AI 和外部通知、生产权限及灾备都需要各自的验收证据。[发布门槛与 SLO](assurance/v1-release-status.md)

22:55 补齐米其林 US、UK、FR、DE、CN 五站的公开条款核对。已在 R8 隔离 API 和 Worker 验证停用配置，五站共 10 次查询及 5 个已到期任务均无外部连接或规格落库。试点数据用途许可和许可获准后的实际规格回执继续待验。[五站试点准入](assurance/v1-release-status.md#米其林五站试点准入)

23:01 取得英国倍耐力摩托车轮胎召回的公开样本，并在 R8 正常入口验证对应的 NHTSA 公告、Safety Gate 索引和周报 3／3，三份监管原件均可查回。DVSA 批量文件已定位，当前 HTTP 403，英国监管记录和数据许可继续待验。[跨市场回执](assurance/v1-release-status.md#轮胎召回跨市场核对)

## 2026-11-29 17:51 历史快照

`main` 与本地 `origin/main` 同为 `1f737b6e254598330d859fada5c41b5615818e7b`，核对时有 70 项工作区变更，暂存区为空。工作区运行 R6，R7 的四个延迟导入变更保存在独立源码副本和预览 ZIP。三轮使用同一默认清单的 214 个模块、6,133 项同序用例。[候选源码与输入](assurance/evidence/v1-local-candidate-2026-11-29.md#r6-源码与默认全量)

| 运行 | 17:51 香港时间状态 | 回执位置 |
| --- | --- | --- |
| R6 默认全量 | 5,316 通过、29 失败、61 跳过，进入第 5,407 项 | `.artifacts/v1f629/` |
| R7 原目录默认全量 | 2,557 通过、1 失败、2 跳过，进入第 2,561 项。SDK 已确认受源码目录影响 | `.artifacts/v1r7qa/.artifacts/full/` |
| R7 更正目录默认全量 | 同字节 SDK 对照通过，默认全量完成收集并进入第 1 项 | `.mimosa/r7c/.artifacts/full/` |
| NHTSA 固定源码自然轮询 | 两次到期均为 `live`，执行摘要一致，租约已释放 | [双轮结果与摘要](assurance/evidence/v1-nhtsa-source-2026-11-29.md#固定的延迟导入副本) |

全量的中途计数来自 `progress.jsonl` 中已经结束的用例。接手后沿现有进程继续采集。终态应首先核对 `result.json`、`classification.json`、`test-reports.json`、`source-before.json`、`source-after.json` 和 `nodeids.json`。按各版记录四项计数、退出码、资源关闭、输入一致性、每项跳过来源及失败阶段和断言位置，将字节数和 SHA-256 写进[全量验收](assurance/evidence/full-manifest-regression-2026-11-28.md)。R7 两轮另核对 11 个材料摘要及默认用例顺序。原目录失败保留在该轮结果中。归档和确认进程退出后，仅清理对应自产槽，保留候选 ZIP 及冻结原件。在此之前维持 R6 工作区源码和两份 R7 隔离输入。

R7 已完成 SU7 浏览器全流程。首代 Max 两轴、车库、官方 PDF、同尺寸不同 SKU 比较、关注及受控通知均有本轮回执。本机候选待同一版本默认清单达到 0 失败、0 未完成。[SU7 流程记录](assurance/evidence/v1-local-candidate-2026-11-29.md#r7-完整-su7-浏览器复验) · [发布门槛与外部依赖](assurance/v1-release-status.md)

17:55 补齐欧洲业务试点样本 G06。R7 直连 Dunlop 新版目录，两个同尺寸料号保持独立，并从正常证据入口回读原件。两条 EPREL 公开记录已对照。真人复核为 0／6，旧 Dunlop 冻结原件仍缺失。[新版 Dunlop 与 EPREL 回执](assurance/evidence/v1-human-golden-review-2026-11-29.md#dunlop-新来源版本与-eprel-独立核对)

18:08 已归档 R7 本机结构化查询和 Web 性能样本。两轮 R7 默认回归第 7 至 10 项均通过，覆盖四种 PDF 变更拒绝、真实用量保留及一次合成模型调用。默认全量仍待终态。[性能回执](assurance/v1-release-status.md#slo-观测) · [PDF 默认顺序对照](assurance/evidence/v1-pdf-diagnostics-2026-11-29.md#r6-与-r7-默认顺序对照)

18:25 三轮默认清单仍在写进度。R6 已结束 5,515 项，其中 45 项失败。R7 原目录已结束 3,889 项，已有 1 项 SDK 路径失败。R7 更正目录已结束 164 项，其中 21 项失败，前四项 PDF 变更用例的通过记录保留。两个隔离诊断槽复现了本机执行环境的对象存储硬链接限制，也在直接 PDF 子进程测试中捕获两次实际超时。候选源码保持固定，终态以各轮回执为准。[PDF 分段诊断](assurance/evidence/v1-pdf-diagnostics-2026-11-29.md#r7-更正目录的-pdf-分段诊断)

18:39 在途计数为 R6 **5,447／51／61**，R7 原目录 **4,087／3／61**，R7 更正目录 **1,067／29／1**，依次为已结束用例的通过、失败、跳过数。三个 `result.json` 均未生成。本机权限的 R7 PDF 对照 **7／0／0／0**，两组受限结果同时归档。Windows x64 MSIX 已完成未签名打包和解包核对。已归档并清理诊断与打包自产槽，三个默认全量槽仍在使用。[PDF 对照](assurance/evidence/v1-pdf-diagnostics-2026-11-29.md#r7-更正目录的-pdf-分段诊断) · [Windows MSIX](assurance/evidence/native-desktop-host-e2e-2026-11-15.md#2026-11-29-windows-x64-msix-构建与解包)

19:00 三轮默认全量仍在推进，在途计数为 R6 **5,517／51／61**，R7 原目录 **5,344／3／61**，R7 更正目录 **2,620／29／2**。更正目录的默认第 1,829 项 SDK 用例已通过。另一项 SDK 与解析子进程故障用例已有隔离对照，原目录默认失败继续保留。终态回执尚未写出。[SDK 与子进程对照](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r7-源码目录对照)

19:30 R6、R7 原目录、R7 更正目录的在途计数分别为 **5,777／72／61**、**5,446／10／61**、**3,837／32／61**。车型复核在 R7 捕获一次实际的后置解析超时。R8 的独立受管专项 55／0／0／0，已在 `.mimosa/r8a/.artifacts/full/` 启动默认全量。同序 6,133 项的 `nodeids.json` 为 1,109,836 B，SHA-256 `ff477cd16865c761feea6727468865b5719675855eee9bdc9d16fdcabddfa161`。目前四个默认槽继续保留，终态回执都待归档。另已补一个 Chrome 离线检索小包样本，40 次搜索 P95 为 10.9 ms。[R8 固定输入](assurance/evidence/v1-local-candidate-2026-11-29.md#r8-独立候选与全量输入) · [车型解析阶段](assurance/evidence/v1-parser-copy-timing-2026-11-29.md#r7-车型复核前置阶段超时) · [离线实测](assurance/v1-release-status.md#本机离线检索取样)

19:38 R6 默认全量终态 **6,000 通过、72 失败、61 跳过、0 未完成**，874 项输入稳定、资源已关闭。失败位置、跳过来源与回执摘要已归档。下表记录当时仍在运行的槽，终态与清理见本页顶部。

| 剩余默认运行 | 回执槽 |
| --- | --- |
| R7 原目录 | `.artifacts/v1r7qa/.artifacts/full/` |
| R7 更正目录 | `.mimosa/r7c/.artifacts/full/` |
| R8 | `.mimosa/r8a/.artifacts/full/` |

[R6 默认全量终态](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r6-默认全量终态)

## 前序进展

2026-11-29 R6 封存 53 个源码与工装变更。R7 封存 57 个变更，独立受管专项 49／4／0／0，原失败四项补齐基线字体后复跑 4／0／0／0。SU7 在 R7 恢复 Web 核验、官方原件和车库路径。两个版本的默认全量均在运行，收集 6,133 项且顺序相同。Firefox 27／27，iOS Xcode 工程底稿已生成。[R6 源码](assurance/evidence/v1-local-candidate-2026-11-29.md#r6-源码与默认全量) · [R7 与全量](assurance/evidence/v1-local-candidate-2026-11-29.md#延迟导入副本的-web-复验) · [发布验收](assurance/v1-release-status.md)

2026-11-29 R5 已归档 52 个源码与工装变更，包括 Parser 复制优化、横滨 HL、受管子进程源码绑定和 Edge 工装。合入后的专项为 **93 通过、18 失败、0 跳过、0 未完成**。SU7 在 Web 正常入口两次复跑均出现 `parser_timeout`，历史回退维持显式选择。NHTSA 正常应用返回 `live`，自然轮询已启动。[R5 源码](assurance/evidence/v1-local-candidate-2026-11-29.md#r5-源码增量) · [专项与 SU7 回执](assurance/evidence/v1-local-candidate-2026-11-29.md#r5-合入后的专项与-su7-回执) · [NHTSA](assurance/evidence/v1-nhtsa-source-2026-11-29.md#r5-正常应用复验)

2026-11-29 已归档 R4 的 47 个源码与工装变更。SU7 完成官方原件核对、车库保存、独立同尺寸 SKU 比较及受控站内通知。R4 默认清单终态为 **6,005 通过、63 失败、61 跳过、0 未完成**，874 项受管输入稳定。原四个 PDF 参数均通过，其他失败按测试编号和断言位置登记。Chromium 和 Edge 核心流程各 27／27，Chromium 实际缩放 200%。本机数据库与对象恢复 10／10，Parser 版本回退 1／1。首批真人 Golden 登记 5 组，真人复核 0／5。[本机候选验收](assurance/evidence/v1-local-candidate-2026-11-29.md) · [全量回执与失败](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-29-v1-本机候选默认回归) · [发布验收表](assurance/v1-release-status.md)

2026-11-29 接续更新。Toyo 前的默认全清单为 6053 通过、0 失败、61 跳过。固化 WCAG、Windows 桌面与 Web、Android 模拟器与 Web 工装后，为 Toyo 官方目录的 12 条 HL 新规格加入领域及三端离线支持。Toyo 后的 API 专项、真实来源链路及重建的 Native 应用已复验。当前源码的默认全清单为 6065 通过、2 失败、61 跳过，两项 PDF 失败在四参数隔离复跑中均未重现。[全清单回归验收](assurance/evidence/full-manifest-regression-2026-11-28.md#toyo-hl-后续默认回归与-pdf-隔离复验) · [Toyo HL 验收](assurance/evidence/toyo-hl-2026-11-29.md)

更新于2026-11-28晚，决策已裁定、推送与交接完成。用户要求从长期、全局视角更新交接文档、推送全部改动，并给出下一接手可直接执行的提示词；本轮完成后暂停推进。

本节为 2026-11-28 交接及前序工程记账。需求以[原始规格](requirements/2026-09-26-tire-intelligence-original.md)为准。[11 月 28 日全局快照](AGENT-HANDOFF-2026-11-28-GLOBAL.md) · [11 月 15 日汇总卡](AGENT-HANDOFF-2026-11-15-GOLDEN-PDF.md)

## 先看这三件事

1. **`.artifacts` 于 2026-11-27 被整体清空，关键原件已按冻结摘要恢复。** 官方车型 PDF（3,240,150 B）、R74 论文 PDF（3,302,848 B）与 2017 论文 PDF（2,413,872 B）重新取得后逐字节一致，放回原冻结路径并登记为 `AGENTS.md` 禁删清单。Dunlop 规范页内容已变（640,633 B 对冻结 520,023 B），R74 两份 JSON 回执是历史工具输出，均不可恢复。三套 QA 工装已在 `scripts/` 重建。
2. **测试对私有原件有硬依赖。** `apps/api/tests/test_vehicle_pdf_runtime.py` 与 `test_vehicle_raw.py` 断言官方车型 PDF 必须位于 `.artifacts` 下的冻结路径，缺失时失败或报错而不是跳过；沿 import 链共 13 个默认清单模块。原件恢复后该族已通过。
3. **全量验收以受管 runner 的默认清单为准。** 每轮使用新输出槽和固定测试输入，机器正常响应时可并行其他工作。当前 R8 默认清单为 6,072／0／61／0。前序版本的失败回执按轮次归档。[全量验收](assurance/evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r8-本机候选默认全量通过)

## 当前工程状态

- 合同与数据：数据库迁移为036，PG运行合同为postgres-runtime-schema@4，派生检索索引为accepted-heads-fts@7。最新阶段支持同场混合尺寸，SKU桥、关注、FTS、Web和离线消费者使用逐参测胎尺寸。
- 真实材料：许可论文完整捕获及22条真实转录值已验；AI显式成绩选择及两组真实报告已验；独立PDF引用和出版物角色合同已落地。官方车型 PDF、R74 论文 PDF 与 2017 论文 PDF 已按冻结摘要恢复；Dunlop 规范原件与 R74 两份 JSON 回执不可恢复，相关用例保持条件跳过或外部核验未验。
- 回归基线：2026-11-21首次运行默认全清单，暴露16项潜伏失败，根因是迁移033至036落地时配套断言没有同步，已在fbe502b修复。2026-11-28原件恢复后两轮复跑：首轮（af23156）6045通过、1失败（测试自身的 30ms 截止时间竞态）、68跳过；修复竞态后第二轮（776119f）6047通过、0失败、67跳过，runner 与 pytest 退出码均为 0，详见[全清单回归验收](assurance/evidence/full-manifest-regression-2026-11-28.md)。
- 新捕获回归：`1bc6521` 全量为 6048／5／61，5 项失败隔离复跑全过。随后在 `1f737b6` 加召回并发测试修订的全量取得 6053／0／61。缺失原件与仍待验范围见[失败与待验登记](assurance/evidence/pending-and-next-2026-11-28.md)。
- 平台 E2E：当前源码重建后，Windows 桌面宿主与 Web 共 12／12；Android 14 模拟器 instrumentation 177／177，与 Web 双向车库 9／9。[桌面宿主验收](assurance/evidence/native-desktop-host-e2e-2026-11-15.md) · [移动端跨设备验收](assurance/evidence/mobile-cross-device-2026-11-16.md)
- WCAG 2.2 AA：最新候选 Web 27／27，14 次 axe 扫描无自动违规，实际 Chromium 页面缩放 200% 已验证查询与车库。仍需人工核对对比度、读屏及完整交互。[WCAG 验收](assurance/evidence/wcag-core-flows-2026-11-20.md)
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
4. 已完成：默认全量复跑、验收归档和槽清理。按 WCAG、Native／跨设备顺序固化并复验工装，随后落实 Toyo HL 支持和专项验证。
5. 已完成 R8 本机候选。后续依照本页[接续工作](#接续工作)与[发布验收](assurance/v1-release-status.md)推进真人试点和正式发布。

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
