# EU Safety Gate官方周报与安全告警证据验收

本阶段从main的 `3abdc0952bd5c200e1f6b86ae3897cb284f152ca` 开始，接通原规格P0 Safety来源。正常API与生产Web支持英文周报索引、所选周报、原始XML、明确历史读取和单次授权回退。完整V1持续active。[实施计划](../../plans/2026-11-13-safety-gate-source.md)

## 官方材料与许可依据

官方robots允许固定XML入口。索引包含1124份周报，已核对2005、2019和2026年的四份完整周报。官方元信息的XML分发 `d932935c-3916-4421-a6a4-91efe196ef4b` 声明CC0，周报网页分发 `1c42bf60-98c1-4728-b8da-e3f152783068` 声明COM_REUSE。响应与快照保存XML分发身份、许可URI、元信息地址及署名。[周报索引](https://ec.europa.eu/safety-gate-alerts/api/download/weeklyReport/list/xml/en) [官方元信息](https://data.europa.eu/api/hub/repo/datasets/rapex-rapid-alert-system-non-food.jsonld)

元信息原始JSON-LD为176588字节，SHA256为 `2fea9003a728284a4964e9824df3692a0ebab3b08a720898a5b6b203266d3730`。当前免责声明PDF入口返回403，旧webgate地址返回307并指向官方sorry页面，原访问结果保留。具体商业、再分发与其他材料范围继续核对对应合同。本阶段保存并展示官方XML，图片地址作为来源字段保留。[免责声明入口](https://api.tech.ec.europa.eu/justools-content/buckets/saga/folder/menu/filename/New_disclaimer_EN.pdf)

| 官方reference | 原生report_id | 周报发布日期 | 完整告警条数 | 已核对内容 |
| --- | --- | --- | --- | --- |
| Report-2005-1 | 149 | 2006-01-20 | 8 | 负数告警及图片ID、较早DTO与缺失字段 |
| Report-2019-050 | 3712 | 2019-12-13 | 40 | 三位周号、缺图片节点及历史撤回补充声明 |
| Report-2026-19 | 10000305 | 2026-05-15 | 35 | Goodyear商用翻新轮胎告警SR/01396/26 |
| Report-2026-45 | 10000331 | 2026-11-13 | 75 | 当前完整周报及空值 |

SR/01396/26的原生告警ID为10098848，告警发布日期为2026-05-12。原文记录Goodyear商用翻新轮胎及五个受影响序列号，型号、生产字符串、风险和措施均按英文原值保存。具体SKU及实物适用性为 `not_assessed`。[官方告警](https://ec.europa.eu/safety-gate-alerts/screen/webReport/alertDetail/10098848)

## 正常业务链路

- `POST /v1/safety-gate/query` 分别查询reports与report，指定周报绑定report_id和reference。先核对整份XML的结构、顺序和身份，再提供完整结果。
- 周报编号、告警编号与发布日期分别保存。索引有9条周报年份与发布日期年份不同的记录，周号存在1、01和050等历史格式。负数告警及图片ID保持原值。
- 复用SafeHttpClient、robots、限速、熔断、隔离Parser、发布选择与执行记录。可信Parser目录增至15项，历史8至14项完整目录继续接受并执行。
- 新增两个只追加模型表，复用QueryRun、原件对象、来源管理代次、摄取锁与FallbackConsent。304核对在线验证器、原件及Parser身份，晚到304继续核对当前头。
- 在线失败返回空document与空provenance，单次授权绑定本人会话、来源及完整查询。明确history和evidence入口读取对应已保存证据。
- 共享SDK及Web安全公告工作区支持索引选择、当前周报内筛选与分页、英文原值、日期、适用性、原件和历史状态。关闭窗口、切换方式及来源代次变化会使旧请求失效。

官方端点出现两种XML序列化，分别采用CDATA／xsi:nil及转义文本／空节点。两份Report-2026-19原件的SHA256为 `7c084f273d718306752c86d288c61e076388b246d1218b0fd6c55dda1f47eacf` 与 `c9a9623e34d52ca728c811bff466948afca1f5cc0275368493ba67cf49b6d9fd`，规范化文档一致。原件字节变化分别形成快照，完全相同的原件和Parser身份重复核验复用快照。

## 已取得的验证

| 范围 | 结果与本机回执 |
| --- | --- |
| 十一模块受管回归 | 262通过、0失败、0跳过，809输入稳定、资源关闭、非自检拒绝0，`.artifacts/sg-r6/result.json` |
| 正常HTTP API与真实官网 | 52项通过，成功批次6次真实查询，包含索引与四份周报，`actual-api-result-final.json` |
| 生产Web与真实官网 | 60项通过，2次明确在线查询、原件SHA256、分页、历史及迟到原件取消，`browser-*.json` |
| 三种精确视口 | 1440／390／320像素下页面、弹窗和面板均无横向溢出，320像素截图已目视核对 |
| Web与类型 | Web55／55，Web／Desktop／Mobile类型均exit0，`frontend-validation.json` |
| 独立生产构建 | exit0，412输入稳定、生成文件原字节恢复，`.next-safety-gate-qa` |
| 关闭后数据库 | 34项通过，174表的列与逐表行指纹在WAL归并前后保持一致，原件对象与快照逐项核对，`closed-state.json` |
| 旧库副本升级 | 9项通过，旧172表及原行保留，仅增加2表至174，4份旧原件有效，原14项目录的Parser部署保留，新增来源为15项目录的修订1，`upgrade-validation.json` |
| 资源释放 | 自有API／Web及启动进程、8005／3065监听均缺席，项目页已释放至about:blank，`closure.json` |
| 交付静态复核 | 178项通过，重新绑定809个后端输入、412个构建输入、实际Parser包、原件与关闭后库，核对105个本地链接、31个交付文件及历史文档，`delivery-validation.json` |

本机验收根目录为 `.artifacts/p0-safety-gate-20261113/`，早期官方下载位于 `.artifacts/p0-official-20261113/`。关闭后的主验收库包含10次查询、9份捕获、1份拒绝观察、7份快照及8次成功核验。此前两次失败查询保留consent_required，采纳为0。轮胎事实、美国召回、AI请求及Embedding请求均为0，AI状态为openai_responses／ai_disabled。

主验收库SHA256为 `80db16f9e4d5ed57c531a680f7ab69c6867648c087d62748a933990a0870b96f`。升级验证使用此前关闭的固特异验收库副本，源库原字节保持一致。实际生产部署和PostgreSQL专项继续按具体发布目标验收。

交付时再次只读核对自有进程及8005／3065监听均缺席，OpenAI模型／Key与三个约定EPREL Key变量在Process／User／Machine作用域均为空。交接卡已补齐Safety Gate受管回归命令，并压缩可复制的接手指令。回归结果SHA256为 `9d5865520dd11b4aa80d38dc3ecf9bd9c9b51ee72b393766b911ede1c374098a`。

暂存的180个Parser包文件与本机已验收源码逐项核对，23个既有文件具有Git文本换行归一化差异，所有文件归一化后的字节均一致。原始回执和包哈希绑定当前工作区字节，新clone需封装自身Parser包并建立对应验收回执。核对记录为 `staged-source-binding.json`。

## 原始失败与修正记录

- 初次保护性启动因本轮已修改源码的受审哈希未更新而拒绝。核对三个源码变更后更新绑定，全部保护规则保留，记录在sg-r1。
- sg-r2取得28通过／1失败，定位到现有Recall Parser默认要求list输出。新增来源的完整文档使用dict，现已按固定source_id补齐监督器合同。
- sg-r3取得144通过／4失败，涉及旧包重建工装仍使用当前15项目录，以及三处旧当前目录断言。修正工装与断言后继续保留历史包执行。
- sg-r4在收集阶段发现新增参数组缺少对应ID。sg-r5取得199通过／1失败，定位到厂商测试仍将当前目录写为14项。三家厂商的当前目录断言已更新，最终sg-r6通过。
- 首次真实HTTP查询因upstream_timeout返回待授权状态。第二次取得原件后在Parser创建前失败，安全异常栈定位到验收启动环境缺少Windows架构变量。自有启动器使用系统API读取的X64／AMD64启动新进程后，真实来源链通过。
- 真实查询复核初版断言假定同一周报的原件字节固定。取得两种官方序列化后，改为核对规范化文档一致及原件变化对应独立快照，原件与原断言记录保留。
- Web首版启动方式在相对模块解析处退出，改用正常apps/web工作目录后正常启动。浏览器工具的文件输出受其工作区配置拒绝，已通过现有文件工具保存返回结果。
- 1440像素初始测量将页面宽度1425与innerWidth1440的滚动条差值判为失败。复核实际clientWidth1425后，以scrollWidth≤clientWidth核对，三个宽度均通过。原失败测量保留。
- 交付复核首轮误查sg-r1的最终结果文件，实际启动保护回执为runner-failure.json。核对原始ChildDenied后按启动回执验证。沙箱CIM读取拒绝的回执保留，授权执行通道的只读进程与端口复核通过。
- 暂存源码初查要求Git blob与本机包的原始哈希全部相等，取得23个差异。逐字节复核确认差异来自既有文本换行规约，归一化比较180个文件全部通过，原检查失败保留。

## 后续完整范围

逐告警跨周修订与事件、Safety Gate长周期监控、持久回退策略、外部Key权限、AI引用与Native消费继续实施。更多轮胎样本、完整许可治理、生产PostgreSQL／IAM、读屏、六类平台、13项SLO及10项发布Gate继续验收。[当前交接卡](../../AGENT-HANDOFF-2026-11-13.md)

## 2026-11-29 R6 官方原文复验

通过隔离应用的正常 `POST /v1/safety-gate/query` 查询 `Report-2026-19`，回退策略为 `never`。外层沙箱批次返回 HTTP 200 和 `source_unavailable / evidence_capture_failed`，原件数与解析子进程启动数均为 0。应用使用原有文件证据库，发布原件依赖原子硬链接。同机受管夹具已单独记录外层硬链接权限错误。初次 `result.json` 为 711 B，SHA-256 `f87d23eaa4247152c7784880c7ea0366e5b395004eb4606105f765f0a8c31e21`。[原件存储](../../../apps/api/tire_api/object_store.py#L55) · [路径专项](v1-parser-copy-timing-2026-11-29.md#r5-与-r6-的-su7-分段计时)

本机权限复验成功保存官方 XML 共 75,864 B，SHA-256 `c9a9623e34d52ca728c811bff466948afca1f5cc0275368493ba67cf49b6d9fd`，与前述历史捕获的一种序列化完全一致。正常入口最终返回 HTTP 200 和 `source_unavailable / parser_timeout`，总耗时 25.949 秒，隔离解析 8,984 ms，退出 125 且已回收。未生成周报声明、告警或成功证据链接。本机复验 `result.json` 为 1,044 B，SHA-256 `e2ef292ac7ad09cfc5495dc3ff8e0abc5287ebdb526f81296e7fcf166ada6cb6`。[R6 候选](v1-local-candidate-2026-11-29.md#r6-源码与默认全量) · [官方周报](https://ec.europa.eu/safety-gate-alerts/api/download/weeklyReport/detail/xml/10000305?language=en&search=WEB_REPORT%7C:%7C10000305,)

延迟导入源码副本使用同一正常入口返回 HTTP 200、`live`、完整 35 条告警。命中 `SR/01396/26` 和原始编号 `10098848`，实物适用性仍为 `not_assessed`。证据链接重读原 XML，长度及摘要与历史捕获和本次来源绑定一致，许可标记为 CC0。整次应用请求 17.266 秒，隔离解析 4,484 ms，退出 0 并回收。`result.json` 为 1,358 B，SHA-256 `bb8b9a1d09908ec3eb12b6e439cd1c5a762e4d5a544a26761e498df34e7e4920`。该样本用于本机来源及证据链复验，生产调用延迟和长周期监测仍待验。[延迟导入对照](v1-parser-copy-timing-2026-11-29.md#延迟导入的隔离候选)

## 2026-11-30 试点周报中的空告警日期

香港时间 02:10–02:11，在固定 R11 隔离库走正常应用入口。NHTSA `23T001000` 与 Safety Gate 周报索引均为 HTTP 200、`live`，各自原件读取为 HTTP 200，原件摘要与来源绑定一致。NHTSA 1 条乘用轮胎公告保持 `not_assessed`，耗时 10,829 ms。EU 索引共 1,126 份周报，耗时 8,562 ms。选择 `Report-2021-15` 后，周报明细返回 HTTP 200 的 `source_unavailable / parser_schema_changed`。该次原件已保存，3 次查询均未生成轮胎 SKU 或事实。详细周报分发为 CC0。[官方索引](https://ec.europa.eu/safety-gate-alerts/api/download/weeklyReport/list/xml/en) · [轮胎告警](https://ec.europa.eu/safety-gate-alerts/screen/webReport/alertDetail/10003404)

只读核对捕获库和文件证据库，周报 `10000042` 原件为 89,134 B，SHA-256 `0236269e627b032ff10f0053da8dcb2a3cba95c9b3feec32f34e204ff6d1f4ae`。旧 Parser 从同一字节重现 `safety_gate_required_field_missing`。第 44 条 `A11/00026/21` 的 `publicationDate` 节点存在且为空，其余 44 条有日期。轮胎告警 `A12/00490/21` 在第 19 条，告警日期为 2021-04-08，周报日期为 2021-04-16。[官方周报 XML](https://ec.europa.eu/safety-gate-alerts/api/download/weeklyReport/detail/xml/10000042?language=en&search=WEB_REPORT%7C:%7C10000042,)

`safety-gate-weekly-xml@1.0.1` 保留 45 条告警及周报日期，空告警日期投影为 `null`，Web 和 AI 证据视图显示「来源未标明」。缺少日期节点、非空无效日期和身份不一致继续拒绝。现有周报和已冻结的有效日期继续保留原值。查看原件及历史 AI 证据的正常接口均复验了空日期的绑定。

修订后用原字节通过隔离 Parser，耗时 3,203 ms、退出 0 且已回收。随后在独立 SQLite 通过正常在线查询及证据读取，均为 HTTP 200，查询状态 `live`，耗时 8,109 ms。官方本次返回 99,785 B，SHA-256 `dd22c880310439b1a52f9686f1d8be280d55eefc9e41fd23ebf925364a1b5caf`。两个原件版本结构化输出一致。均得到 45 条告警，只有第 44 条告警日期为 `null`。轮胎适用性仍为 `not_assessed`，原件回读保持 CC0，哈希与本轮来源绑定一致。

九个受管 Safety Gate 模块为 **202 通过、0 失败、0 跳过、0 未完成**。874 项受管源码首尾一致，清单 SHA-256 `12e2ec6388bb0c55af3318a5f50ba99733d49caccb1b743afb9cfe1f9c9411de`，资源已关闭，守卫意外拒绝和报告错误均为 0。Web 单测 69／69，Web、Windows 桌面、移动和共享 Native 客户端的 TypeScript 检查退出 0。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| 固定 R11 三项首次应用验证 | 1,490 | `0de4135d83b024b801d9408a2dd81f07aaa54955656e9b6938618381e9fc53c4` |
| 原件结构诊断 | 1,169 | `1d4cfd4223e690344066cb4ffc95e8b902197b08b35da9a61b9859c67ffe820a` |
| 新版本原件重放与线上查询 | 1,115 | `5c8c8b0eab218354c7d2629c822b538ec4309079937706be4931cb586823120d` |
| 九模块 `result.json` | 23,571 | `71f8362bfc341791b95539d4cdf164b7d01de221e5920db2be4f0c3017f11bfd` |

### 同一生产构建的浏览器复验

02:17–02:22 香港时间，Safety Gate `1.0.1` 的生产 Next.js 与 PWA 构建成功，Chrome 通用核心流程在实际 200% 缩放通过 **27／27**。周报专项先后止于召回标签入口、来源页入口和周报选择。第三次工装等待入口可操作后，已打开召回弹窗与 Safety Gate 周报页，未能从索引选择 `Report-2021-15`，错误为 `source_2021_week_15_not_available`。隔离数据库未记录该周报或索引的采集和查询。此次工装未保存足以确认原因的请求回执。45 条告警、日期渲染、周报原件和周报页的专项 axe 均待从正常浏览器入口验收。客户端修订后本轮未重跑 Native。

各轮的浏览器、隔离 API 与 Web 服务已退出，两个环回端口均可重新绑定。旧版与修订版非浏览器证据分别见上表。

| 浏览器回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| 核心流程 `result.json` | 6,442 | `c5d39c465ca60cce7efadbd80a33f6d81c338030a65339de3ee84210938a7704` |
| 周报第一次 `result.json` | 189 | `f1fc8ad296f08a3aa860ab6f6980abb9ae7f2d25e66435aa1409f2903e22470a` |
| 周报第二次 `result.json` | 327 | `8ec202d3909a48de68fdb4445dbeaf03e557228ef9170910e59ec700eac89ecc` |
| 周报第三次 `result.json` | 327 | `ebbc77ca98c510c34028826ce7cb86c403f9cbd58e4571998a07243576ec5be3` |
| 第三次协调 `result.json` | 325 | `6dab08f17c3d9a38e71ed76377e7f31df636a4734d24a7d648eeb3f164566e1a` |
| 浏览器应用源码绑定 | 1,199 | `5b35c62e23772a7e093c7f80949c4741d744e98f95d64a08c47713494b27c819` |

归档后仅删除本轮的三处 Safety Gate 槽和固定 R11 的试点验收槽，合计回收 978,820,743 B。

## 2026-11-30 全量并行期间的周报索引解析超时

香港时间 09:51–09:53，以当前 `main` `a9f411c` 的生产 Web 构建和独立 SQLite 环回 API 运行新增的 `scripts/safety_gate_weekly_browser_qa.mjs`。工装经正常界面完成来源页、召回弹窗与 Safety Gate 周报面板三步，随后在线读取周报索引时收到 `parser_timeout`，界面回退到单次授权提示。默认全量同时运行。两次浏览器运行均以同一错误结束，浏览器退出确认。

隔离 API 的 `parser_executions` 记录三次索引解析均为 `parser_timeout`。限额为 `wall_seconds` 8.0 s；实测 8,172、9,453、8,360 ms。其中两次子进程已以退出码 0 结束并产生完整 282,500 B stdout，仍被判为超时；一次在取得子进程前即到预算。同周报索引原件为 393,312 B，SHA-256 `360ac716ba779e69ac3d52400e75783d110400974ace8840e7e4dd6e9f32f5e4`（1,126 份周报）。只读取出该原件后，当前 Parser 的纯解析耗时为 **113.4 ms**，因此预算几乎全部消耗在封存 bundle 复制、子进程启动与回收核验，而不是 XML 解析。

按 `parser_runtime.py` 的监督顺序（`TIMEOUT_SECONDS = 8.0` 为第 32 行常量，`MAX_CONCURRENT = 2` 为第 33 行），8 秒预算自进入 `_run_sync` 起算，依次覆盖并发槽等待、`copy_verified`／`verify_bundle` 的整树哈希与逐文件 `fsync` 写入、子进程启动与 Job 绑定、10 ms 轮询与 stdout 收集，以及子进程退出后的整树复验和 bundle 复核。三份回执据此分成两类：`pid` 为 `null` 的 9,453 ms 回执停在子进程创建之前的槽等待或复制／校验阶段；`pid` 存在、退出码 0、stdout 282,500 B 的 8,172／8,360 ms 回执停在子进程结束之后的复核阶段（超时判定仍由第 330 行的 `check_budget` 抛出）。该阶段划分来自代码路径与回执字段的对应关系，未对各阶段单独埋点计时；同轮不据此修改预算或并发值。

该问题与既有 PDF 子进程超时属同一类边界；本轮未修改产品源码，保留为实际失败。失败后工装只有两处读取侧修正（证据正文长度字段、分页告警行的变化等待），不涉及上述失败路径；无并行负载时的复验见下节。下一次按 `parser_runtime` 的准备耗时与完成判定顺序单独诊断后再决定修订。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| 浏览器第一次 `result.json` | 1,006 | `61bdc729e99432ce942eb04ea969b1f572db62721a29085cd7c3216ce6843797` |
| 浏览器第二次 `result.json` | 1,006 | `5fc482c456a4246e36749c1cc2c183001a6a25314fe906545d6e1a8e03abc965` |
| 三次解析超时摘要 | 1,730 | `d522860a3e00b3596edaa7fc3ee8a20441474be774a06dc616bbd1974d93733b` |
| 浏览器工装（最终版本） | 22,368 | `b6dc358f94a37d6c47ff16ec7034660069dbaee017a75469ba08ee952bb72adc` |

超时轮运行的工装为 21,190 B、`764be2d97e58a285e93a106099d426b8994203e5ee188bc9806d70e8aa1f288c`，随后被上述两处修正覆盖且未保留副本，因此该摘要不能按现有文件复核，最终版本以上表为准。


### 浏览器周报索引、日期与原件交互

2026-11-30 香港时间 10:54，以当前 `main` 的生产 Web 构建和隔离 SQLite 环回 API，在 Chrome `158.0.8127.38` 经正常界面完成 **8／8** 检查。在线索引为 `LIVE`、共 1,126 份周报；从索引选择 `Report-2021-15`（界面显示 `2021-04-16`）后，所选周报为 `LIVE`、45 条告警。逐页收集 45 行告警日期：`A11/00026/21` 的空日期渲染为「来源未标明」，`A12/00490/21` 为 `2021-04-08`。随后打开「查看所选周报原始证据」，面板显示 Parser `safety-gate-weekly-xml@1.0.1`、观察时间、99,753 字符的官方 XML 与 CC0 许可标签；工装在该面板未取到 `raw_hash` 文本，该字段以同轮证据接口回执为准。

同轮直接读取该周报证据接口：HTTP 200、168 ms、响应 90,634 B，正文 89,134 B，`raw_hash` 与正文 SHA-256 均为 `0236269e627b032ff10f0053da8dcb2a3cba95c9b3feec32f34e204ff6d1f4ae`，许可为 CC0，含 European Commission 署名与分发标识。浏览器打开证据的交互耗时 1,388 ms。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| 浏览器 `result.json` | 2,689 | `cbb8e5117e8d975996ad06567145f8440b38086512019a07c5f97528e0cb46b5` |
| 证据接口摘要 | 830 | `63bdfaf90e46a7e1fe08a8e901848d7fd2db8eb09ecd6e196930bed43fcd409e` |

本轮 10:50–10:54 的多次尝试中，全量回归负载较高时索引与周报查询仍会间歇返回 `parser_timeout` 并要求历史回退；负载回落后同一构建、同一夹具完成上述通过回执。该来源的 8 秒解析预算边界问题保持开放。

同轮八次浏览器尝试的 `result.json` 均保留在归档摘要中：第 1、2 次与第 6、7 次为索引或周报 `parser_timeout` 后的历史回退提示，第 3–5 次为原件面板检查的工装迭代（先未展开折叠的原文树，后按树展开读取），第 8 次通过。

| 次数 | 状态 | 字节数 | SHA-256 |
| ---: | --- | ---: | --- |
| 1 | failed | 1,006 | `61bdc729e99432ce942eb04ea969b1f572db62721a29085cd7c3216ce6843797` |
| 2 | failed | 1,006 | `5fc482c456a4246e36749c1cc2c183001a6a25314fe906545d6e1a8e03abc965` |
| 3 | failed | 1,712 | `3aaba2d37d1263356279d50d34357560e2bff371156231e97d2a4120bec8a25b` |
| 4 | failed | 2,800 | `f68486b5dd49a683257166d7f3de9a37bee9acd323d15fc7a9311ec6d8de469f` |
| 5 | failed | 2,827 | `e6eb04fdc2df2267ae487d3d51abbfa4da0ee1c1f52262ee6188f57b20fb2d80` |
| 6 | failed | 1,331 | `084ad91aa560275d0c4c4eaa7f5800161c06ab5d3acf86fe3c9fa9a08fef362a` |
| 7 | failed | 1,005 | `02bd2e8be6d1999a4bca552b83ea16a67132068655cedc3d2e3aec1d50bedbc2` |
| 8 | passed | 2,689 | `cbb8e5117e8d975996ad06567145f8440b38086512019a07c5f97528e0cb46b5` |
