# 胎迹 V1 发布验收

2026-11-30 工程内容基线为 `77eaa7045f0c2b59ec14c49912a4057bc87d0154`，其后的默认全量跑了两轮：R12（与客户端复验并行）**6,069／8／61／0**，R13（同机另有独立项目并发）**6,058／19／61／0**。两轮失败项互不相同，单独复跑分别 13／13 与 136／136 全绿；共同边界是 8.0 s 解析预算与每次解析 2.4–2.6 s 的前置拷贝／校验。据此把预算改为 **10.0 s**（发布表 5–10 s 的上限）并把取槽等待拆为独立 `QUEUE_SECONDS`，R14 首轮 **6,076／1／61／0**（2026-12-02 的 R23 在 `efb0512` 上回到 **6,077／0／61／0**，零失败）（唯一失败为未同步的目录断言，已修正，该模块复跑 34／34），R15 干净全量 **6,076／1／61／0**（唯一失败为 A→B→A 切换后的 `data_state` 断言，单独复跑 16／16），R12／R13 的解析失败面两轮均未复现；提交后的 `d9903f3` 上 R16 为 **6,077／0／61／0**，runner／pytest 均为 0，是 R8 之后第一轮零失败默认全量；`009582e` 上 R17 与 `f872b42` 上 R18 同为 **6,077／0／61／0**；`d447550` 上 R19 为 **6,071／4／63／0**、`a124f69` 上 R20 为 **6,070／5／63／0**，两轮失败面不同且失败模块单独运行全绿（25／25、57／57），属间歇性环境抖动，详见 [R19](evidence/full-manifest-regression-2026-11-28.md#2026-12-01-r19-默认全量车身二进制边界-4-项失败d447550) 与 [R20](evidence/full-manifest-regression-2026-11-28.md#2026-12-02-r20-默认全量两模块-5-项间歇失败a124f69)；`f17ddcb` 上无并发负载的 R21 为 **6,075／0／63／0**（runner／pytest 均 0），是当前交付提交的零失败记录（其中 2 项 Pirelli 独立捕获回放跳过已于 2026-12-02 用原始字节恢复，模块 114／114；R22 已回到 61 项跳过。客户端同日复验：WCAG 双浏览器各 29／29、SU7 核心链路 9／9、Windows／Web 桌面核心链路 12／12（Tauri debug，离线包 12,471 B；NSIS 安装包仍未验）；Android 16／API 36 模拟器 instrumentation 177／177、与 Web 的双向车库 9／9，见[客户端复验](evidence/client-reverification-2026-12-02.md)），详见 [R21](evidence/full-manifest-regression-2026-11-28.md#2026-12-02-r21-无并发负载下的干净默认全量f17ddcb)。代码改动见[解析前置开销与修订](evidence/v1-parser-copy-timing-2026-11-29.md#2026-11-30-r14-解析预算与取槽边界修订)、[R14](evidence/full-manifest-regression-2026-11-28.md#2026-11-30-r14-解析预算修订后的默认全量)、[R15](evidence/full-manifest-regression-2026-11-28.md#2026-11-30-r15-修订后的干净默认全量) 与 [R16](evidence/full-manifest-regression-2026-11-28.md#2026-12-01-r16-修订后的默认全量全绿) 终态。

以最新 `main` 生产构建的 WCAG 双浏览器复验各 **29／29**（R12），交付提交 `eeb3ae7` 上 R120 再次各 **29／29**，2026-12-03 在 `bc18456` 的构建上 Chrome `158.0.8127.89` 与 Edge `158.0.4370.45` 再各 **29／29**；同夹具 SU7 核心链路 9／9（2026-12-03 复跑同样 9／9），覆盖实际 200% 缩放、登录错误焦点及 SU7 原件焦点。Safety Gate 周报索引在并行全量期间三次 `parser_timeout`：8.0 s 预算下实测 8,172–9,453 ms，而同一 393,312 B 索引的纯解析仅 113.4 ms，开销集中在封存 bundle 复制、并发槽等待与子进程启动／复核。周报索引、日期和原件交互已在负载回落后从正常界面复验通过（索引 1,126 份、45 条告警、空日期与已知日期、原件面板与 CC0 证据）；2026-12-02 在 `b4a9d76` 的当前构建上用 Chrome `158.0.8127.89` 与 Edge `158.0.4370.45` 各复验 **8／8**，解析耗时 5,516–8,984 ms，仍在 10.0 s 预算内；[界面回执](evidence/safety-gate-index-2026-12-01.md#界面复验03090311)。[R12 Web 复验](evidence/wcag-core-flows-2026-11-20.md#2026-11-30-r12-最新-main-双浏览器复验) · [索引超时回执](evidence/safety-gate-2026-11-13.md#2026-11-30-全量并行期间的周报索引解析超时)。同一隔离 API 在同一负载下完成 NHTSA `23T001000` 正常入口查询，返回 `live`、1 条记录，原件 1,331 B 与来源摘要一致。[NHTSA 复验](evidence/v1-nhtsa-source-2026-11-29.md#2026-11-30-全量并行负载下的正常入口复验)。客户端静态检查（`c00143c`）：`npm run typecheck` 四个工作区全过，web／desktop／mobile／pwa 单元测试 **123／123**；[回执](evidence/client-static-checks-2026-12-01.md)。下表 10 项门槛均待发布级回执，样本窗口和环境见本页各专项。真实来源与平台证据按各自版本登记。[全局交接](../AGENT-HANDOFF-2026-11-30-GLOBAL.md)

以 Git `1f737b6` 和 57 项封存覆盖文件组成的 R8 已通过本机候选验收。R9 已完成同版本 WCAG 工装、SU7、Windows／Web 和 Android 16 模拟器／Web 复验。R9、R10、R11 的原默认回归中断，固定 R11 独立续跑为 6,070 通过、4 失败、61 条件跳过、0 未完成。正式矩阵为 Web、Win10、Win11、macOS、iOS、Android。Linux 后续纳入兼容测试。真人业务试点和正式发布仍需本表所列证据。[R8 终态](evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r8-本机候选默认全量通过) · [R9 SU7](evidence/v1-local-candidate-2026-11-29.md#r9-su7-浏览器复验) · [R11 终态](evidence/full-manifest-regression-2026-11-28.md#2026-11-30-固定-r11-默认续跑终态)

R10 为 SAMR 条件响应冲突增加一次限速下的无条件读取，受管专项 159／159。真实冲突诊断最终为 `live`，同一真实公告的两个自然到期周期均成功并释放租约，原件摘要一致。[SAMR R10](evidence/samr-cn-source-2026-11-14.md#r10-专项与真实来源复验)

R10 默认前段已记录 PDF 失败。R11 的 Parser 独立专项为 99 通过、3 失败，同序 PDF 诊断为 5 通过、5 失败，已归档解析超时和退出证据。R11 续跑使用与原轮同序的 6,135 项，本机候选通过结论仍以 R8 的完整回执为准。[前缀诊断](evidence/v1-pdf-diagnostics-2026-11-29.md#r11-默认前缀与子进程阶段) · [R11 续跑](evidence/full-manifest-regression-2026-11-28.md#2026-11-30-三轮默认回归中断与-r11-续跑)

Android Release AAB 已在 R11 用测试 HTTPS origin 出包，经一次性测试证书签名并完成严格签名验证。正式证书、服务端点和商店分发待验。[AAB 本机回执](evidence/android-instrumentation-2026-11-15.md#2026-11-30-r11-release-aab-本机签名检查)

Safety Gate `1.0.1` 通过正常 API 捕获、45 条告警解析和官方 XML 原件回读。九个受管模块 **202／202**，Web 单测 **69／69**，Chrome 通用实际 200% 核心流程 **27／27**。周报专项已在最新构建上从索引选择 `Report-2021-15`，日期与原件交互通过；高负载时同一查询仍会间歇 `parser_timeout`，解析预算边界待修订。最新共享客户端的 Native 运行待复验。[来源修订与各轮回执](evidence/safety-gate-2026-11-13.md#2026-11-30-试点周报中的空告警日期)

2026-11-30 接续时复核了本机进程、用户和系统环境的正式 OpenAI Responses 与 Embeddings 配置，只检查存在性。专用密钥、Responses 模型和 Embeddings 模型均缺失，未发起 Provider 请求。EPREL 正式访问仍缺 Key，公开详情的核对结果见地区表。真人 Golden 仍待独立复核人。[OpenAI 冒烟入口](../../scripts/ai_real_provider_smoke.py) · [复核包](evidence/v1-human-golden-review-2026-11-29.md)

## 发布门槛

| 项目 | 当前证据与环境 | 发布级状态与依赖 |
| --- | --- | --- |
| P0 来源可追溯率 100% | 本机已有来源快照、原件 SHA、Parser 身份和证据浏览专项 | 待对首发范围逐来源复验并审核许可。见[来源与地区覆盖](#来源与地区覆盖) |
| 未经授权的本地回退 0 次 | 本机 API 合同及离线授权专项。Windows／Web、Android 模拟器／Web 有既有核心流程回执 | 待正式矩阵同版本复验授权、拒绝、旧授权及断网路径。[跨端验收](evidence/pending-and-next-2026-11-28.md#2026-11-29-接续状态) |
| 真人 Golden 错合并 0 次 | 复核包有 6 组真实候选。3 项受控反例已在 R8 通过，包括 SU7 后轴与美国同尺寸 SKU 的地区冲突。Dunlop 新版欧洲样本已有 R7 正常查询与证据回读 | 真人复核 0／6，错合并计数未确定。Toyo 原件待获准补采，其余样本待独立裁定。[真人复核包](evidence/v1-human-golden-review-2026-11-29.md#r8-工程观察) |
| AI 事实回答引用覆盖 100% | 合成 Responses 验证协议与引用合同；2026-12-01 巡检发现两个轮胎 SKU 的证据包超过 44,000 B 上限（82,445 B，2 引用 422），单 SKU 已占 96.3%（42,385 B），字段分辨材料占 80.5%；当前界面为单轮胎引用路径，未触发该边界；两个验收脚本已改为单变体成包并断言两变体 422，报告三种导出与知识检索均通过，多 SKU 支持待产品决策 | 待按许可范围验证真实 OpenAI Responses、报告与真实 Embeddings，并由复核人评定事实与引用。[Responses 冒烟合同](../plans/2026-11-12-responses-smoke-grounding.md) · [巡检与证据包上限](evidence/v1-acceptance-sweep-2026-12-01.md) |
| 高危 AuthZ／SSRF 问题 0 项 | 本机 PG 非拥有者、业务角色、入站请求权限及来源传输保护已有专项 | 待在正式权限配置审查账户与数据归属、API Key、BYOK、Webhook 和发布依赖。[PG 权限验收](evidence/postgres-runtime-permissions-2026-11-14.md) |
| P0／P1 未处理故障 0 项 | R23（`efb0512`）、R27（`b18e2b0`）、R28（`adc1ff0`）均为 **6,077／0／61／0**（三轮零失败；R27／R28 运行时带未提交诊断、产品代码未改）；九项 `OSError` 集中在 10:16–18:10 的三个轮次，19 点后恢复全绿；`15dc212` 上 R24 **6,074／3**、R25 **6,073／4**、R26 **6,075／2**（三轮共 9 项 `OSError` 全部落在 `<external>:615`／`:623`，与 R22 相同；失败模块每轮都不同，单模块复跑 0 失败，说明是环境相关抖动而非功能缺陷）；此前 R22 在 `02f1253` 上 **6,075／2／61／0**，R21 在 `f17ddcb` 上 **6,075／0／63／0**；再前 R19 **6,071／4**、R20 **6,070／5** 的失败模块单独运行全绿，属时序／负载敏感抖动。R18 `f872b42`、R17 `009582e`、R16 `d9903f3` 均为 **6,077／0／61／0**，R14／R15 各 **6,076／1／61／0**（唯一失败分别为断言遗漏与负载敏感，均已修正或复跑通过）；R32 在 `33a0d07` 上 **6,072／3／61／0**（3 项失败集中在 `test_vehicle_binary_reparse.py`，单模块复跑 21／21，空载 R34 全过），R34 在 `dba53ba` 上 **6,075／0／61／0**（188.4 分钟，`result.json` 52,598 B `d6cc66f4…`） | 在正式部署和目标平台验证 P0／P1 故障及接入缺口；解析执行副本已按需裁剪（R32 起 PDF 索引前置 0.02 秒、整体 0.7 秒，轮胎类来源 199／208 个文件、约 3.5 秒，见[计时](evidence/v1-parser-copy-timing-2026-11-29.md#2026-12-03-执行副本按需裁剪r32)）；本机已连续四轮零失败默认全量（R23／R27／R28／R34）。[R23](evidence/full-manifest-regression-2026-11-28.md#2026-12-02-r23-默认全量零失败efb0512) · [R18](evidence/full-manifest-regression-2026-11-28.md#2026-12-01-r18-交付提交上的零失败默认全量) · [R14](evidence/full-manifest-regression-2026-11-28.md#2026-11-30-r14-解析预算修订后的默认全量) · [R8 默认全量](evidence/full-manifest-regression-2026-11-28.md#2026-11-29-r8-本机候选默认全量通过) |
| WCAG 2.2 AA 核心流程 | 2026-12-04 在 R34 全量之后用当日生产构建复跑：Chrome `158.0.8127.89` 与 Edge `158.0.4370.45` 各 **29／29**，同夹具 SU7 核心 **9／9**（回执 7,495／7,492／3,176 B）；2026-12-02 以当前 `main` 生产构建在 Chrome 158 与 Edge 158 各 **29／29**，同夹具 SU7 核心 **9／9**（回执 7,495 B／7,492 B）；交付提交 `eeb3ae7` 与 R12 同工装亦各 29／29。R9 稳态专项 8／8，三套配色各 11 个文字样本通过 | 待补人工读屏、完整视觉走查及其余交互状态；原生端读屏未覆盖。[2026-12-02 复验](evidence/client-reverification-2026-12-02.md#wcag-双浏览器) · [R120 Web 复验](evidence/wcag-core-flows-2026-11-20.md#2026-12-01-r120-交付提交上的双浏览器复验) · [R11 Web 复验](evidence/wcag-core-flows-2026-11-20.md#r11-重启后生产-web-复验) · [R9 焦点与对比度](evidence/wcag-core-flows-2026-11-20.md#2026-11-29-r9-实际缩放焦点修复) |
| 六类平台核心 E2E | 2026-12-04：Windows Tauri debug 宿主与 Web **12／12**（离线包 12,471 B，`result.json` 749 B `c1bdaa08…`）、Android 16／API 36 模拟器 instrumentation **177／177**（JUnit 126.473 s）与 Android／Web 双向车库 **9／9**；2026-12-02 当前 `main`：Windows debug 宿主与 Web **12／12**（离线包 12,471 B）、Android 16／API 36 模拟器 instrumentation **177／177**、与 Web 双向车库 **9／9**、SU7 核心 **9／9**。2026-12-03 在 `bc18456` 上复跑 Windows debug 宿主与 Web **12／12**（离线包 12,471 B）、SU7 核心 **9／9**，并新建 Android 16／API 36 模拟器复跑 instrumentation **177／177** 与 Android／Web 双向车库 **9／9**。R12／R9 同工装亦 12／12、177／177、9／9。R11 Release AAB 已完成测试 HTTPS 参数和测试证书签名检查，iOS 已生成 Xcode 工程底稿 | 待对 Android 和 Windows 正式端点、Win10／11、macOS、iOS 与目标浏览器补正式安装、升级和签名；2026-12-03 实测 release 构建通过、NSIS 打包卡在 GitHub 工具下载超时（[尝试记录](evidence/native-desktop-host-e2e-2026-11-15.md#2026-12-03-nsis-打包尝试与阻塞)）；iOS 还需原生桥接和模拟器验证。[Windows／Web](evidence/client-reverification-2026-12-02.md#windowsweb-桌面核心链路06410654) · [Android instrumentation](evidence/android-instrumentation-2026-11-15.md#2026-12-02-android-16-模拟器-instrumentation) · [Android／Web](evidence/mobile-cross-device-2026-11-16.md#2026-12-02-android-16-与-web-双向车库) · [SU7](evidence/client-reverification-2026-12-02.md#su7-核心链路) · [R11 AAB](evidence/android-instrumentation-2026-11-15.md#2026-11-30-r11-release-aab-本机签名检查) · [iOS 工程](evidence/v1-local-candidate-2026-11-29.md#ios-工程准备) |
| 适配器健康与回滚 | 有健康检查、Parser bundle 校验和回滚，个别来源有真实 HTTPS／PG 证据 | 待按发布范围逐来源演练探针、误采隔离与回退，连续记录自然运行。[发布接续](../AGENT-HANDOFF-2026-11-14-PUBLISH.md) |
| 数据库与 Parser 版本回退 | 本机 PostgreSQL 18.3 与文件对象一致恢复 10／10，受管 Parser A→B→A 回放 1／1。此次 RPO 1.891 秒，RTO 18.781 秒 | 待在发布拓扑演练正式数据库、远端对象、权限和联合回退。[本机恢复演练](evidence/v1-local-recovery-2026-11-29.md) |

## 对外接口与正式入口

- 本机已有账户与会话归属、独立 Bearer 作用域、API Key 轮换和 SDK 的 HTTP 回执。正式环境仍需以两个隔离账户分别核对跨账户拒绝、Cookie 和 Bearer 互不借权、撤销传播及反向代理配置。管理员引导和受控注册沿用部署密钥政策中的待验要求。[账户归属](evidence/session-data-ownership-2026-11-15.md) · [外部 API](evidence/round-79-external-api.md) · [部署密钥政策](../DEPLOYMENT-KEY-POLICY.md)
- R8 源码的 AI 流式与监控任务进度使用 SSE。规格中的 WebSocket 属于 P1，目标为实时监控控制台及长连接通知，当前 API、Worker 和共享客户端未找到该入口。公网 Webhook 接收端仍需独立核对签名、重投、幂等与实际送达。[AI SSE 路由](../../apps/api/tire_api/ai_stream_routes.py#L146) · [任务进度客户端](../../packages/api-client/src/index.ts#L543) · [协议优先级](../requirements/2026-09-26-tire-intelligence-original.md#L556) · [Webhook 本机 HTTPS 恢复](evidence/webhook-https-recovery-2026-11-14.md)
- 2026-11-29 核对当前进程、用户和机器环境，仅检查配置是否存在。当前未检测到 OpenAI 或 EPREL Key，也未检测到 Android Release HTTPS 目标。OpenAI Responses、Embeddings、BYOK 实际用量与正式来源调用待相应凭据和端点。已有额度与用量证据采用合成合同。[OpenAI 冒烟合同](../plans/2026-11-12-responses-smoke-grounding.md) · [用量规划](evidence/round-121-ai-price-planning.md)

## 来源与地区覆盖

下列历史日期指当前可定位的专项回执。正式采集、展示和再分发的用途应分别复核。日本和新加坡来源的本机解析证据按其地区记录。各产品事实随来源和地区独立保存。

| 来源 | 首发地区与权威字段 | 最近可定位的工程证据 | 许可与待验 |
| --- | --- | --- | --- |
| 小米／汽车 OEM | 中国。配置、轮毂、轴位、官方原配系列 | 首代 SU7 原件 3,240,150 B，已按摘要恢复。首代解析映射含 Max 前后异宽行。[PDF 验收](evidence/round-83-reviewed-vehicle-pdf-parser.md) | 首代本机研究。常规在线捕获、原件读取和结构化用途待批准。年款、胎侧 OE 与料号按原件留空 |
| Michelin | US 的厂商料号 MSPN、OE 和 Acoustic。英国、法国、德国的目录 CAI／EAN、地区规格及标签。中国的 CAI、尺寸、载重速度和原始标记 | 2026-11-29 五站 robots 均允许登记的两款路径。以 R8 正常 API 和 Worker 验证五站停用后均无出站。真实型号及字段仍引用 2026-09-26 适配记录。[五站核对](#米其林五站试点准入) · [区域配置](../../apps/api/tire_api/adapters/michelin_regions.py) · [来源注册](../../apps/api/tire_api/adapters/registry.py) | US、UK、FR 的试点采集与发布用途待许可。DE、CN 现有公开政策未确认规格使用许可。源和地区分别登记授权及获准后的真实规格回执 |
| Continental | 中国。SC7 规格 | 2026-11-13 官网接口，47 条规格。[专项](evidence/continental-cn-2026-11-13.md) | 商业用途与 EU／UK、US 范围待核 |
| Bridgestone | 中国、EU／UK、US。区域规格和系列 | 已定位的专项来自日本，2026-11-13。[专项](evidence/bridgestone-jp-2026-11-13.md) | 日本条款限制转载。首发地区各需对应适配和证据 |
| Goodyear | 中国、EU／UK、US。规格和产品系列 | 已定位的专项来自新加坡，2026-11-13，53 条普通版和 15 条 SUV。[专项](evidence/goodyear-sg-2026-11-13.md) | 首发地区的使用许可与在线适配待核 |
| Dunlop | 首发关注 EU／UK。厂家料号、GTIN、载重、XL、标签声明 | 2026-11-29 R7 直连欧洲现版目录，105 条目录规格。查询同尺寸两料号均独立，原件核对通过。两条欧委会公开类型识别码和标签与目录一致。[新版本验收](evidence/v1-human-golden-review-2026-11-29.md#dunlop-新来源版本与-eprel-独立核对) | 正式应用采集、商业复用与发布许可待核。UK 独立覆盖、EPREL 正式 API、GTIN 监管独立证据和真人裁定待验 |
| Yokohama | EU／UK。规格与页面标示的 EPREL 链接 | 2026-11-29 欧洲新捕获，114 条规格含 3 条 HL。R5 合入 `1.0.1`，三组 HL 适配样本通过。旧包受管执行出现一项失败。[原件与公开对照](evidence/v1-human-golden-review-2026-11-29.md) · [R5 专项](evidence/v1-local-candidate-2026-11-29.md#r5-合入后的专项与-su7-回执) | 待核旧包正常采集回放、EU 之外覆盖与发布许可 |
| Hankook | US。区域型号与规格 | 2026-11-28 官方三款目录捕获。[专项](evidence/pending-and-next-2026-11-28.md#本轮关闭的-6-项跳过) | 发布用途及其余地区待核 |
| Toyo | US。规格、HL、XL、来源声明指标 | 2026-11-29，87 条规格含 12 条 HL，实际 API 5／5。[专项](evidence/toyo-hl-2026-11-29.md) | 美国官网使用条款限制自动收集。试点自动采集及其他发布用途待许可，并跟踪历史解析超时。[条款记录](evidence/v1-human-golden-review-2026-11-29.md) |
| Pirelli | US。PZ4 地区规格、IP_CODE、GTIN、选装标记、技术旗标 | 美国目录用普通几何尺寸页。前两种 HL 前缀路径跳转到型号首页。三条可追溯的美国 SKU 已定位到明示 HL 的欧盟 EPREL 候选配对。[原件与三条配对](evidence/v1-local-candidate-2026-11-29.md#toyo-与倍耐力-hl) | 真人需复核跨地区身份配对及发布用途。美国来源的 SKU 投影保留其原文，HL 正例仍需在该来源取得明示字段 |
| EPREL | EU。注册号、规格、载重和速度标识、燃效、湿地、外噪及标签材料 | 公开详情已核对三条横滨 HL 与两条 Dunlop 记录，覆盖尺寸、等级、更正及独立 SL／XL 标记。正式接口文档要求 EU Login，Key 及实际响应待取得。[横滨样本与字段映射](evidence/v1-human-golden-review-2026-11-29.md#eprel-公开轮胎详情独立对照) · [Dunlop 样本](evidence/v1-human-golden-review-2026-11-29.md#dunlop-新来源版本与-eprel-独立核对) · [申请入口](https://eprel.ec.europa.eu/screen/requestpublicapikey) | 署名及来源链接随记录保留。验收本地副本更正、限制、删除及停用流程。按第 4 条核对汇总增值、数据销售与第三方权利边界。[API 条款](https://ec.europa.eu/assets/move-ener/eprel/EPREL%20Public/Public%20API%20Term%20and%20Conditions/API_TERMS_AND_CONDITIONS_EN.pdf) |
| NHTSA、SAMR、EU Safety Gate | 美国、中国、EU。监管召回与更正 | NHTSA 在固定源码完成两次到期轮询。R8 Safety Gate 完成两次自然调度，四项源核验均为 `live`。同一周报的 XML 字节变化，110 条告警内容保持一致，第二轮新增变更和通知均为 0。[NHTSA](evidence/v1-nhtsa-source-2026-11-29.md#固定的延迟导入副本) · [中国召回](evidence/samr-cn-source-2026-11-14.md) · [Safety Gate 自然调度](evidence/safety-gate-monitoring-2026-11-13.md#2026-11-29-r8-自然调度观测) | 生产连续运行、真实告警变更后的通知送达及发布拓扑待验 |
| DVSA、OPSS、英国厂商公告 | UK。监管召回编号、产品及批次，另有厂商更换说明 | DVSA 公共批量入口已定位，robots 与 CSV 可达性核对均遇 HTTP 403。Great Britain 历史统计确认单列轮胎和车轮。英国倍耐力召回公告已按批次字段与 US、EU 监管记录对照。OPSS 分类查询为 11 项，轮胎关键词命中 0 项。[批量入口与范围](#英国召回来源只读核对) · [跨市场实例](#轮胎召回跨市场核对) | DVSA 明细原件、覆盖地区、具体分发许可与更新节奏仍待核。厂商公告的商业存储与再分发待许可，当前仅登记官网引用。厂商上报 API 有独立用途。[DVSA 厂商接口](https://documentation.vehicle-recalls.api.gov.uk/recalls/vehicle-recalls-service/api-overview/) |

### 监管来源的试点使用范围

2026-11-30 按实际分发渠道复核公开条款。下表用于确定监管来源试点范围。实际接入、许可证明和生产自然观察分别入表。

| 地区与数据 | 官方许可观察 | 试点证据边界 |
| --- | --- | --- |
| EU Safety Gate 周报 XML | 欧盟数据目录的 XML 分发登记 CC0 1.0，地址与现有适配器一致。网站周报、搜索和年报另列 Commission reuse notice。目录 JSON 直连 HTTP 200，136,044 B，SHA-256 `0f95bb251d1f55fbec6c8c94f24ebea3a134a420bd3ea557a31c195e40e5cc04`。[官方目录 JSON](https://data.europa.eu/api/hub/search/datasets/rapex-rapid-alert-system-non-food) · [欧委会声明](https://commission.europa.eu/legal-notice_en) | 可把已验证的 CC0 XML 结构化记录纳入试点样本，保留原始记录、刊次和官方来源。另行核对官网页面、图片、标志及第三方附件的权利。 |
| 美国 NHTSA 公开召回 | 官网条款 Ownership 说明站内公开信息可分发或复制。联邦目录确认公开的 Recalls Data 包含轮胎类别，来源含厂商报告。NHTSA 另提示高频调用可能收到限制响应。[使用条款](https://www.nhtsa.gov/about-nhtsa/terms-use) · [联邦目录](https://catalog.data.gov/dataset/recalls-data) · [访问说明](https://www.nhtsa.gov/resources-investigations-recalls) | 试点可选公开结构化召回记录，保留公告号、来源时间和引用。按既有节奏采集。第三方附件和标志按各自权利核对。 |
| UK DVSA 明细 | GOV.UK 指南页标识 OGL v3。Vehicle Safety Branch Recalls Database 的官方目录条目标为 No Licence Provided，且未列数据资源。该条目与此前返回 403 的 DVSA CSV 入口分别记录。[指南](https://www.gov.uk/government/collections/vehicle-defects-and-recalls-guides) · [数据库目录](https://ckan.publishing.service.gov.uk/dataset/vehicle-safety-branch-recalls-database) | 英国官方明细入库仍待取得可用分发和对应许可。当前展示已核对来源链接及各市场适用范围。 |
| 中国 SAMR 召回 | 总局网站声明限制商业性原样转载，其他单位提供的内容须向提供单位获权。2025 年公告说明国家网络交易监管平台向电商平台经营者推送召回信息。[总局网站声明](https://www.samr.gov.cn/jg/wzsm/art/2021/art_c30de52ec3264bd29886479e5471dc72.html) · [召回监管公告](https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/zlfzs/art/2025/art_ff57cca6b0064e6896b38998e84115c3.html) | 当前适配源为缺陷产品召回中心站点。面向试点的持续采集、存档、字段展示和商业分发仍需核对该站点及内容提供方的适用许可。现有自然调度回执继续作为本机工程证据。 |

### 米其林五站试点准入

2026-11-29 香港时间 22:53–22:55，使用 R8 的 `SafeHttpClient` 直连各官网，检查 `robots.txt`、首页指向的法律页面及政策范围。记录的 robots 规则均允许登记的 Pilot Sport EV 和 Pilot Sport 4 S 固定路径。德国首轮 robots 连接超时，后续两轮取得 HTTP 200，其余四站首轮即成功。规格请求数为 0，实际 SKU 字段及入库后的证据链待使用许可明确后另验。

| 地区 | robots 回执 | 官方政策回执及试点条件 |
| --- | --- | --- |
| US | 723 B，`546e5ae1135eb1ca009e2673f04e98254ffa5729273f02dcdb8e68b95387d93e` | 使用条款 HTTP 200，970,151 B，`11d2422a96fd8b009d3dc4a67e38169ac08c901f31dafaa098707c948903b1b3`。用途说明限定信息性、非商业使用，第 3 节列明限制使用 robot、scraper 等方式访问及复制内容。自动采集、原件存储与试点展示需取得适用许可。[网站条款](https://www.michelinman.com/legal-privacy-center/terms-of-use) |
| UK | 654 B，`0ef810c02772e34e89176910f1adbe5d6ebf9d53f502b908415305160150a57a` | 条款 HTTP 200，1,060,015 B，`60133d5880fc946605b1eb70519a9bb0f87a3927f0513c2b9d6f7b2ab3c94edf`。允许个人参考下载摘录，商业使用须取得权利人或许可方许可。应确认自动采集、缓存、数据展示和导出是否在许可范围内。[网站条款](https://www.michelin.co.uk/terms-of-use) |
| FR | 1,152 B，`ae734c7e8e0cb32b7c07f985fafab2c4457fcb7438e6dde6bf2d72fa9423e724` | 首页链接指向 `/conditions-utilisation`，HTTP 200，1,130,713 B，`2289dbbdb03d6d0840db7f232e33b8f6369bf73763c74f788c7d710bd6995353`。第 3 条列明信息及数据的知识产权，下载和传播例外限定于网站提供下载、非商业及保留原署名等条件。试点待数据用途许可。[网站条款](https://www.michelin.fr/conditions-utilisation) |
| DE | 651 B，`5aaccc8125e821913ef0c1c5de40eb077aee3406bb88c8949d37fa51d70bf8bf` | 首页指向法律声明（HTTP 200，955,657 B，`a332c612eb5e4a232abe8ce2159e00789e710741ee2c68cc43531c668626bec7`）和一般交易条款（HTTP 200，959,238 B，`c0100556a6577acefe15030d1d0f488c7e27e114efee61c82a15f00ea2bcde21`）。需由有权方确认自动采集及规格复用许可。[法律声明](https://www.michelin.de/auto/impressum) · [交易条款](https://www.michelin.de/auto/terms) |
| CN | 182 B，`b8934e7232746b4a91fca25b8c4c6c3f4bad37de9a51de843dae3fe7d1801732` | 官网 `/general/terms-and-conditions` 返回个人信息政策，HTTP 200，35,541 B，`1b1e9cea342c87e785035745ee50e04c3e6f49940f39e48bcdb6a80264f64ff7`。公开规格脚本的采集、存储、展示与再分发需取得相应用途依据。[官网政策](https://www.michelin.com.cn/general/terms-and-conditions) |

同日 22:55 起，在隔离 SQLite 上使用 R8 的 API 路由和 Worker 调度入口验证现有 `TI_DISABLED_SOURCES` 配置。依次登记 5 条已到期的真实来源规则，再仅对该进程设置五站停用。状态接口 5／5 返回 `disabled`；查询 10／10 保留 `disabled` 原因，`never` 返回 `source_unavailable`，`ask` 返回 `consent_required`，均无规格或出处。新规则 5／5 返回 HTTP 422。既有任务 5／5 以 `source_unavailable`／`disabled` 结束并释放租约。DNS／外部套接字尝试为 0，原件、快照和 SKU 写入均为 0。作为对照，NHTSA 仍为 `ready`。[来源设置](../../apps/api/tire_api/source_settings.py) · [Worker 调度](../../apps/worker/monitor.py)

试点环境可用同一配置停用许可未确认站点的在线采集。该配置下 `ask` 仍保留现有授权提示；业务若同时需要停用历史回退入口，可用来源管理的暂停修订并复核工作区既有历史与对外可见范围。获准后仅对相应地区启用，记录授权范围和到期日，逐站重跑正常查询、原件回读、地区 SKU 比较和 Worker。2026-12-01 修复工装的两处陈旧假设（目录总数硬编码 11、夹具只建匿名会话）后在 `369dde5` 上复跑 **6／6** 通过，合成夹具无外部请求、无真实子进程、旧证据未变；部署配置及正式权限仍待验。[复跑回执](evidence/source-settings-acceptance-2026-12-01.md) · [来源管理回执工装](../../scripts/source_settings_acceptance.py)

| 本轮回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `entrypoints.json` | 8,027 | `10150dbce9261f0d85cde62dfa321a011c8ba3170058c45ea374df786a7c1c45` |
| `terms.json` | 17,746 | `f3645dd7cb7eff77533baf3e036a806e2387205547ec15a0fa058f3f4fb46bed` |
| `terms-scope.json` | 6,648 | `efb9882bcdd8c6cc79c21270f234ead76ee2e7376c8d0fd0c15d8d7967651bff` |
| `policy-result.json` | 2,632 | `adfb2aee0aaa80af35602251a9ca6211f4c137804a35ffc95e009d513aec20e1` |

核对回执后已回收本轮独立槽的 5 个文件，共 3,344,621 B。

### 英国召回来源只读核对

2026-11-29 从 GOV.UK 公共内容 API 直连取得零部件入口的官方说明，为 HTTP 200、21,312 B，SHA-256 `043641e4fac3688778215e454b90b5a161fa4854b93bae61247687d218821371`。说明中的 DVSA 零部件查询入口直连为 HTTP 403。[官方内容 API](https://www.gov.uk/api/content/check-vehicle-recall) · [DVSA 零部件入口](https://www.check-vehicle-recalls.service.gov.uk/recall-type/equipment/make)

OPSS 公告 schema 为 HTTP 200、7,563 B，SHA-256 `6387fd3ba4dfa21f31dceb0dd0b557e88f4e1fde9528194cd7120a707d6f8f13`。公开搜索以 `product_safety_alert_report_recall` 类型和 `motor-vehicles` 类别限制，HTTP 200、7,261 B，SHA-256 `9f26bff265a2e81c2cae33f147a1dcfd887a74a9a9d2ed8f134a454659c722bf`，返回全部 11 项。分开追加 `tyre` 或 `pirelli` 查询均为 0 项，两个回执同为 118 B，SHA-256 `fab7a5bec91fed14cf54a2998f1855834bdfe5d00df3df6a1b2e0e15568d0cee`。去除类别限制会返回充气泵、自行车等结果。此次仅核对公开索引的可达性和筛选行为，英国轮胎召回数据覆盖仍待验。[OPSS 公告 schema](https://www.gov.uk/api/content/product-safety-alerts-reports-recalls) · [受类别约束的搜索](https://www.gov.uk/api/search.json?filter_format=product_safety_alert_report_recall&filter_product_category=motor-vehicles)

22:58 定位到 DVSA 批量文件 `/documents/RecallsFile.csv`。本机生产 HTTPS 传输在同域 `robots.txt` 收到 HTTP 403，按现有行为在读取 CSV 前停止。公开网页查阅独立打开 CSV 地址也收到 HTTP 403。英国国家数据目录的旧数据集仅有元数据，许可栏写 UK Crown Copyright，未列下载资源。DVSA 厂商 API 用于上报、修订和按 VIN 查询。CSV 原件、实际覆盖地区、更新节奏与该分发的复用许可仍待取得。[DVSA 批量地址](https://www.check-vehicle-recalls.service.gov.uk/documents/RecallsFile.csv) · [国家数据目录](https://www.data.gov.uk/dataset/18c00cf3-3bb2-4930-b30d-78113113aaa7/vehicle-safety-branch-recalls-database) · [厂商 API](https://documentation.vehicle-recalls.api.gov.uk/recalls/vehicle-recalls-service/api-overview/)

22:59 直连取得 DVSA Great Britain 历史统计 `dvsa-saf-03-safety-recalls-launched.csv`，HTTP 200，1,879 B，SHA-256 `6aa88669a40c6ee00967757df2cd206764229c7117608fb5758be218108abb02`。40 行中有 4 行 `Tyres and wheels`，2013–14 至 2016–17 财年分别为 4、3、2、0 项召回。统计仅含财年、类别、召回数和涉及车辆数。预览页的通用声明为 OGL v3.0（另有说明除外），母页标记为已撤回，适用于历史类别核对。当前召回批次和北爱尔兰覆盖仍待实际名单取证。[统计原件](https://assets.publishing.service.gov.uk/media/5b30e606ed915d5876adedb9/dvsa-saf-03-safety-recalls-launched.csv) · [历史统计说明](https://www.gov.uk/government/statistical-data-sets/vehicle-safety-defect-investigations-recalls-and-collision-investigations-data-for-great-britain)

接续核对 DfT 交通数据目录，记录标签明确为 Great Britain、统计数据、OGL，链接至统计合集。DVSA 的数据说明另列公开召回清单和厂商提供的单车未完成召回，后者随 MOT History 在限定范围共享。GOV.UK 用户指南把轮胎明确列入 parts and accessories。上述证据可用于区分三种数据的覆盖和用途，当前轮胎批次 CSV 仍未取得，统计条目的 OGL 范围按该条目记录。[DfT 统计目录](https://findtransportdata.dft.gov.uk/dataset/vehicle-testing-enforcement-approval-and-safety-defect-data-17f1cae571f) · [DVSA 数据说明](https://movingon.blog.gov.uk/2024/10/14/using-dvsa-data/) · [GOV.UK 轮胎与零件指南](https://www.gov.uk/vehicle-recalls-and-faults)

### 轮胎召回跨市场核对

2026-11-29 香港时间 22:59–23:01，选择同一产品标记作对照。英国、美国、欧盟各自按原来源保留范围。`150/70R18 M/C 70V`、TIN `EB 2M X032` 是公告比较字段，精确 SKU、具体实物适用性和各市场补救进度仍独立核对。

| 市场与来源 | 观察结果 | 原件与验收 |
| --- | --- | --- |
| UK · 倍耐力 | 英国站公告含 Scorpion Trail II、上述规格、`(1)EB 2M X032`、DOT `0117–4024`，由英国服务点安排免费更换 | HTTP 200，124,554 B，SHA-256 `4d21e955f4a37fde9a21d5a196539b2b3039d425ed2fbfc7953989ac5c2d5a71`。本机只读核对保留摘要，原页批量归档、公开发布及再分发待授权。DVSA 编号仍待官方核验。[英国公告](https://www.pirelli.com/tyres/en-gb/motorcycle/tyre-recall) · [网站条款](https://www.pirelli.com/tyres/en-gb/learn/legal-information) |
| US · NHTSA | `24T011000` 有 3 条产品记录，含倍耐力该型号和两条 Metzeler 型号。Part 573 表列 `1EB`、`2M`、`X032`、DOT `0117–4024`，另记源生产日期范围 2017-01-01 至 2024-10-06 | R8 正常应用返回 `live`，原件入口 HTTP 200，3,377 B，SHA-256 `bfce18af4bf30cedabd580f8ef12bfd553169258921408fe379121343b459aff`，Parser 7,797 ms、退出 0 已回收。[公告 API](https://api.nhtsa.gov/recalls/campaignNumber?campaignNumber=24T011000) · [Part 573 第 2 页](https://static.nhtsa.gov/odi/rcl/2024/RCLRPT-24T011-6275.PDF#page=2) |
| EU · Safety Gate | 官方索引有 1,126 份周报。`Report-2024-50` 含 165 条告警，命中 `A12/03528/24`，原生 ID `10092379`，通报国德国，厂商批次公告编号 `24629`。源保留日期 `01.01.2017–30.09.2024` 及 `(1)EB 2M X032`，当前 XML 的告警日期为 2025-05-12，周报日期为 2024-12-13 | R8 索引与周报均为 `live`，两份 CC0 原 XML 走正常证据入口回读。索引 393,312 B，`360ac716ba779e69ac3d52400e75783d110400974ace8840e7e4dd6e9f32f5e4`，周报 338,836 B，`9b04ec80d145b343db2387252163a42a67315256a30c0ec3eb1b3dd2435e657f`。Parser 分别 6,968、6,391 ms，退出 0 已回收。[欧盟告警](https://ec.europa.eu/safety-gate-alerts/screen/webReport/alertDetail/10092379) · [官方周报](https://ec.europa.eu/safety-gate-alerts/api/download/weeklyReport/detail/xml/10000231?language=en&search=WEB_REPORT%7C:%7C10000231,) |

三个正常应用请求均未启用回退，耗时分别 14.141、14.094、13.812 秒。原文 SHA 与 Parser 身份在存储后回读一致，监管记录适用性均保持 `not_assessed`。隔离库写入 3 条来源原件，轮胎 SKU 与产品事实写入均为 0。真人复核可对照同一 TIN 在三市场的证明范围，特别是 US 和 EU 原文给出的不同生产日期上限。持续运行、生产时延和英国监管公告入库仍待验。

| 本轮回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `download.json` | 196 | `d0693850a88258e27349a3044779a058945b69480a14f8095863aaf5c1ebe60c` |
| `public-controls.json` | 2,744 | `3b811fcb3816184e0bf27c860e6c8bea8b935324cf781209b06401b8636d0734` |
| `regulatory.json` | 4,518 | `ebba65c3a8b245435605fc63b2a0f4081289fe1da5e4db3f15fcaf2579652eac` |

核对三份回执后已删除本轮独立测试槽，共 216 个文件、9,802,703 B。

## SLO 观测

正式环境的观测窗口和样本数均待取得。每次入表时登记候选版本、部署环境、起止时间、样本数及回执。已有样本列记录具备明确范围的本机观察。

| 指标 | 目标 | 已有样本及窗口 | 正式取证口径 |
| --- | --- | --- | --- |
| 结构化查询 P95 | ≤300 ms | R7 本机 SQLite，四条正常入口各 40 次。单 SKU 15.571 ms、两 SKU 比较 56.341 ms、授权快照筛选 77.844 ms、条件 304 复用 154.655 ms。[本机结构化查询取样](#本机结构化查询取样) | 发布环境按数据规模和并发分层。区分数据库直读、授权快照与缓存命中 |
| 设备本地检索 P95 | ≤200 ms | 本机 Chrome，0.01 MiB 离线包，断网后实际搜索 40 次，P95 10.9 ms，最大 18.4 ms。[本机离线检索取样](#本机离线检索取样) | 逐正式平台按实际 Offline Pack 大小采样，覆盖冷启动和大包 |
| 搜索输入反馈 | ≤100 ms | R7 本机无头 Chrome，两批各 20 次尺寸输入。P95 为 31.4／35.7 ms，最大 44.7 ms。[Web 性能取样](#本机-web-性能取样) | 正式客户端测量输入至界面反馈，覆盖移动输入法和不同负载 |
| 普通页面 LCP | ≤2.5 s | R7 本机无头 Chrome 模拟移动网络。两批首页／查询入口的浏览器 LCP 最大为 632／612 ms。目标页与 API 状态均出现的时点另测，最大为 2,149／2,219 ms。[Web 性能取样](#本机-web-性能取样) | 在正式环境和实际移动网络测量，记录页面、客户端与 LCP 元素 |
| Adapter 自身开销 | ≤300 ms | 2026-11-29，Toyo 2 个真实原件重放样本。纯解析 1.90–2.62 ms，完整隔离解析 4,812.63–5,090.77 ms。[分段计时](evidence/v1-local-candidate-2026-11-29.md#toyo-与倍耐力-hl) | 单列上游响应、排队、复制、启动及解析 |
| 权威源正常时在线查询 P95 | ≤3 s（2026-12-03 另记：本机带实时防护时解析前置拷贝约 10 秒，PDF 正文索引会 503 `parser_timeout`，[测量](evidence/v1-parser-copy-timing-2026-11-29.md#2026-12-03-前置拷贝为何变慢新文件首次读取被扫描)） | 2026-11-29，Dunlop 1 次完整正常查询为 11.500 秒，其中隔离 Parser 4.125 秒。倍耐力 2 次目录传输为 1,015 和 1,125 ms。P95 待取样。[Dunlop 回执](evidence/v1-human-golden-review-2026-11-29.md#dunlop-新来源版本与-eprel-独立核对) · [倍耐力传输](evidence/v1-local-candidate-2026-11-29.md#toyo-与倍耐力-hl) | 记录来源、完整应用时延及正常响应判定依据 |
| 来源超时 | 每源 5–10 s | 2026-11-29，NHTSA 1 次隔离解析用时 8,344 ms 并回收。[原始回执](evidence/v1-nhtsa-source-2026-11-29.md) 2026-11-30，R13 的 282 条已完成解析回执 `elapsed_ms` 中位 4,813 ms、P95 7,578 ms，空闲前置拷贝 2.06–2.17 s；据此把预算从 8,000 ms 修订为 **10,000 ms**（不再紧贴观测上界 8,516 ms），取槽等待改为独立上限。修订后 R16 的 308 条已完成回执中位 **2,969 ms**、P95 **3,110 ms**、最大 **5,000 ms**，无 ≥7,000 ms 样本（该轮基本空闲，非受控对比）；2026-12-01 实时 NHTSA 两种查询形态的 6 条真实回执为 **3,922–5,093 ms**；同日 4 个忙循环（CPU 59%–72%）下 179 条回执中位 2,891 ms、P95 3,312 ms、最大 3,969 ms，185 个相关用例全过。[分布与修订](evidence/v1-parser-copy-timing-2026-11-29.md#2026-11-30-r14-解析预算与取槽边界修订) · [R16 分布](evidence/full-manifest-regression-2026-11-28.md#2026-12-01-r16-修订后的默认全量全绿) · [实时验收](evidence/v1-nhtsa-source-2026-11-29.md#2026-12-01-预算修订后的实时验收修复脚本后) | 预算修订后按来源重测边界与子进程清理 |
| 正常队列通知 lag | ≤5 min | 2026-11-29，SU7 链路 1 次受控站内事件到送达为 0.045 秒。[本机证据](evidence/v1-local-candidate-2026-11-29.md#su7-与公开规格) | 从入队到送达，分别记录站内与外部接收 |
| 可用性 | P1 后 99.9% | 待长窗口取样 | 按生产窗口记录成功请求与测量规则 |
| RPO | ≤15 min | 2026-11-29，本机一致恢复 1 次，1.891 秒。[恢复演练](evidence/v1-local-recovery-2026-11-29.md) | 对照故障点与最近可恢复一致版本 |
| RTO | ≤60 min | 2026-11-29，本机正常鉴权与 PDF 读回 1 次，18.781 秒。[恢复演练](evidence/v1-local-recovery-2026-11-29.md) | 故障触发至正常入口恢复 |
| 未授权回退 | 0 次 | 正式矩阵的逐端授权样本待登记 | 逐端检查拒绝、沉默、旧授权 |
| 真人 Golden 错合并 | 0 次 | 截至 2026-11-29，已复核 0／6，错合并数待计算。[复核包](evidence/v1-human-golden-review-2026-11-29.md) | 记录复核样本总数及每个冲突裁定 |

### 本机离线检索取样

2026-11-29 香港时间 19:07:44–19:07:50，使用生产 Next.js Web 构建、Chrome 158.0.8127.38 与独立 SQLite 环回夹具。构建 ID 文件 SHA-256 `8c8a24045797d0140ccbbbaf5c55215100a454911b3a69b19c3e67a96b8a72db`。使用新合成账户在正常界面添加一条车库记录，经内容预览和明确授权保存为本机资料包。界面显示 0.01 MiB。Chrome 随后断网并确认 `navigator.onLine=false`。

可信键盘输入提交查询，浏览器从搜索表单提交计到实际结果数量和对应车库记录完成渲染。首个断网查询为 10.9 ms。6 次预热后，交替运行 20 次有匹配和 20 次无匹配查询。有匹配 P95 10.9 ms，无匹配 P95 10.0 ms。40 次合计 P50 8.6 ms、P95 10.9 ms、最大 18.4 ms。浏览器已退出，API 和 Web 端口均可重新绑定。`result.json` 为 839 B，SHA-256 `4f2cc23422bf4204e274c18bd46c73d6dd9eb7e2d891ba4059a5bdb25239e6b2`。

前五轮工装选择器也匹配设备同步面板的分钟数输入，分别在搜索结果期待与控件确认阶段失败。实际观察到目标输入长度为 2，工装试图输入的关键词长度为 13。将选择器限定到搜索表单后完成测量。五轮失败摘要为 528 B／`86e3362a7b8cd19fb737535e034da637257230be41660b73ce7ddda44b01a07c`、708 B／`72503941eb57caa975c0353e9e6e8191fc0cdeffb2d5427cc65b23665b597ffc`、508 B／`9358854531681fb3dbb63f5d4753c55bf640fc39b476df86f62f6ca0db174471`、574 B／`142d8844c9d06f35e7ea6b5d1979b9ce11635ec9ebb8c65084fd8257b632a20c`、591 B／`3d9df9971d4758db64b180b751a8c01209cbb8a3fad9fc31c50f171ea5048059`。样本覆盖本机 Chrome 的一个小包，原生端和生产规模继续待验。[离线搜索表单](../../apps/web/components/offline-library.tsx#L205) · [同步设置控件](../../apps/web/components/device-sync-panel.tsx#L48)

全部浏览器和服务退出后，已清理六轮独立浏览器配置、夹具和回执槽，共 359,086,888 B。

### 本机结构化查询取样

2026-11-29 香港时间 18:02:27 至 18:02:42，R7 更正目录使用隔离 SQLite 与 FastAPI 进程内 ASGI 客户端。固定受管源码摘要为 `b952df4b39a38831a61b9d27663d7f30396dcc20b3f68c593169460d3c0ec6f6`。通过正常查询写入一份含 32 条同尺寸合成 SKU 的快照，使用 XL 和耐磨指数两个条件得到 8 条匹配、24 条排除、0 条待定。数据库收尾体积为 3,895,296 B。

四条路径轮流串行发送，每条先预热 5 次，再计 40 次，从调用前计到 ASGI 响应体收齐。P95 使用最近秩法。三轮默认全量在本窗口并行。模拟源即时返回不可用或条件 304，计时不含授予一次授权所用的准备请求，授权消费、SQLite 读写及响应序列化均在计时内。

| 路径 | 样本 | P50 ms | P95 ms | 最大 ms | ≤300 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 历史单 SKU 查询 | 40 | 13.917 | 15.571 | 17.450 | 40 |
| 两 SKU 历史比较 | 40 | 49.350 | 56.341 | 64.547 | 40 |
| 一次授权后读取并筛选快照 | 40 | 69.614 | 77.844 | 78.414 | 40 |
| 条件 304 后复用并筛选快照 | 40 | 129.053 | 154.655 | 268.501 | 40 |

每次校验 HTTP 200 和目标 SKU，比较和筛选核对原件摘要。授权消费期间的上游调用增量为 0，条件 304 每次使用同一已验证原件。回执包含逐次耗时，`result.json` 为 4,224 B，SHA-256 `ab556bb555bf82ad9148589c4315a5872775ae96a8f703e0e86bd257ef0d891d`。生产 PostgreSQL、多并发、常见数据规模及网络路径仍待取样。

SQLite 连接关闭及摘要归档后，清理本轮 2 个文件，共 3,899,520 B。

### 本机 Web 性能取样

2026-11-29，使用 R7 验收所用的 Next.js 生产构建、隔离环回 API 和独立 Chrome `158.0.8127.38`。两批分别在香港时间 18:05:50 至 18:06:28 和 18:07:55 至 18:08:33 执行。视口 390×844 CSS px、DPR 3、CPU 降速 4 倍。DevTools 模拟延迟 150 ms、下行 4 Mb/s、上行 1 Mb/s，绕过 Service Worker 并禁用浏览器 HTTP 缓存。每页每批先预热一次，再进行 6 次完整导航。每批尺寸输入先预热 5 次，再从 20 次可信输入事件计到第二个动画帧，逐次确认控件可见且值正确。三轮默认回归与本次测试同时运行。

| 观察项 | 每批样本 | 首批 P95／最大 ms | 复核批 P95／最大 ms |
| --- | ---: | ---: | ---: |
| 首页导航的浏览器 LCP | 6 | 632／632 | 592／592 |
| 查询入口导航的浏览器 LCP | 6 | 612／612 | 584／584 |
| 首页标题与 API 已连接首次同时出现 | 6 | — | 2,149／2,149 |
| 查询标题与 API 已连接首次同时出现 | 6 | — | 2,219／2,219 |
| 查询尺寸输入至第二个动画帧 | 20 | 31.4／44.7 | 35.7／42.6 |

使用最近秩法。复核批的 LCP 元素均为标题区之外的段落，出现时间早于目标页面及 API 连接状态。正式环境需补目标设备、实际网络、首屏内容元素和输入法覆盖。首批 `result.json` 为 3,746 B，SHA-256 `a088a1802911d42acf16942f63459564cc5a512c7a2b7cb42d74eb4906fcbf97`。复核批为 4,980 B，SHA-256 `287118b683588070391859cc4b49c2d84f5e02234892a1a3955be0ed0161da6d`。两批 Chromium、Web 与 API 均已关闭。[仓库浏览器工装](../../scripts/wcag_core_flows_web_qa.mjs)

两批归档后已清理各自浏览器、API 与临时工装槽，共 1,114 个文件、132,186,359 B。
