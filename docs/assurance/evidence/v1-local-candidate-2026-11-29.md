# 胎迹 V1 本机候选版验收

## 基线与材料

- `main` 与本地 `origin/main` 均为 `1f737b6e254598330d859fada5c41b5615818e7b`。开工时 46 项工作区变更由 Toyo HL、召回测试修订、QA 工装、依赖锁定及相应验收文档组成。本轮在该工作区继续验证，Git 暂存区保持空。
- 候选源码增量归档为 [v1-candidate-source-2026-11-29-r4.zip](../../../.artifacts/v1-candidate-source-2026-11-29-r4.zip)，287,576 B，SHA-256 `39c6b35059b7e88c5c04ab4b3e87e939bbfd79fd2bb834d24f1dd07295411d89`。在基线源码副本上按 `files/` 内相对路径覆盖 47 个文件，再按 `candidate.json` 验证每个文件的字节数和摘要。`managed-source.json` 保存默认 runner 启动时的 874 项输入。归档已逐文件读回校验，只包含源码、工装和摘要清单。原件须按项目保全清单与下列捕获清单准备。归档作为交付保留。[私有材料保全清单](../../../AGENTS.md#私有材料禁删不按可重建产物处理)
- 重新核对三份冻结 PDF。车型为 3,240,150 B，SHA-256 `0ab998099f84760224071ba9fbefee9c61650d44b994fc82979bed76e086c60f`。R74 为 3,302,848 B，SHA-256 `33471a0b0d0a8c2f172b61b034a8300c65e3ff2372c79782562048133606f635`。2017 论文为 2,413,872 B，SHA-256 `85d6850a21e912d345b9eda8b9ce18564a76a020ed2e4c2a201a15a9bd616a91`。
- 倍耐力使用已登记的 US PZ4 同尺寸页原始字节。可选 canary 继续按实际材料存在性执行。[捕获清单](pending-and-next-2026-11-28.md#本轮关闭的-6-项跳过)

## PDF 原失败组

两次均保留 `test_ai_original_text.py` 原有文件顺序，收集并执行 34 项。873 项受管源码输入首尾一致，`source-before.json` 的 SHA-256 为 `ed072ec3460a36a9573d7fefb2b7004d29fd81c30259bdf254a83c9ee3c1522c`。两批资源均已关闭，仓库程序隔离守卫在自检之外拒绝数为 0。

| 运行环境 | 通过／失败／跳过／未完成 | runner／pytest | `result.json` |
| --- | --- | --- | --- |
| 受外层沙箱限制 | 17／17／0／0 | 3／1 | 22,281 B，`90827104b941ca770cc1c0668577514f57bcb867829bc385999acd6d42a11119` |
| 本机原有受管隔离 | 34／0／0／0 | 0／0 | 22,534 B，`b5809f78fcbc8ce0733571de127c5f72f87b52fd1c680eb7676539aa53848c7d` |

沙箱批第 7 至 10 项停在测试准备阶段的上传断言 `test_document_text.py:37`，尚未进入请求发出后的拒绝逻辑。该批记录 0 个 Parser 子进程。独立探针确认沙箱对本轮私有文件的 `os.link` 拒绝并返回 WinError 5。同输入的本机复验通过。

本机复验第 7 至 10 项分别覆盖授权撤销、测评修订、原件变化及标记损坏。调用阶段分别用时 60.685645、58.471324、47.77、50.09 秒。四项均断言拒绝答案、保留 600 个用量 token、仅调用一次合成模型。上一轮默认全量第 8、9 项的原始触发原因仍未确认。[上一轮全量回执](full-manifest-regression-2026-11-28.md#toyo-hl-后续默认回归与-pdf-隔离复验)

默认全量的另三项 PDF 检索失败与定向复跑有交集。限定模块 42 项中 33 通过、9 失败。定向复跑三项原件捕获成功，后续索引返回 `503 / parser_timeout`。全量中前两项停在授权响应断言，第三项停在索引响应断言。对 208 文件执行副本做了三组对照，标准复制约 6.6–11.5 秒，其中三次树扫描占 87%–90%，实际 `fsync` 合计约 0.23–0.33 秒。[全量失败位置](full-manifest-regression-2026-11-28.md#2026-11-29-v1-本机候选默认回归) · [PDF 阶段诊断](v1-pdf-diagnostics-2026-11-29.md) · [复制计时](v1-parser-copy-timing-2026-11-29.md)

## SU7 与公开规格

使用隔离 SQLite、环回 FastAPI 和由当前源码生成的 Next.js 生产构建。首代车型输入为字节校验过的官方 PDF。QA 进程复用既有私有重放及用途夹具，准许本机原件和结构化读取。首代默认产品来源登记及用途审批需要单独完成。[重放工装](../../../scripts/su7_candidate_qa.py) · [首代用途合同](../../plans/2026-10-19-official-vehicle-pdf-contract.md#7-用途许可与能力状态)

- 浏览器选择首代 SU7 Max 和 20 英寸运动轮毂选配。前轴 `245/40R20`、后轴 `265/40R20` 与 PDF 印刷页 3 的 W4 行一致。年款、具体 SKU、OE 胎侧标记和载重／速度字段仍为未声明。
- 浏览器通过「将此配置存入车库」保存，得到 `copied_fitment`、修订 1，保存记录的车型原件摘要与官方 PDF 一致，前后轴当前轮胎均为空。
- 浏览器查看车型原始证据，元数据及内容均返回 HTTP 200。在浏览器内存中独立验证内容为 3,240,150 B，SHA-256 与冻结原件一致，映射版本为 `xiaomi-su7-first-generation-pdf@1`。
- 真人复核用的第二组样本独立来自倍耐力美国 PZ4 `265/40R21` 尺寸目录，料号 `3791000` 与 `3973300` 显示规格及 OE 标记相同。厂商字面量的位置为 `NextFlight.mainProps.sizeList.ipcodes[2].id` 与 `[3].id`。比较验证无需推断这两条规格适配中国首代 SU7。[官方尺寸页](https://www.pirelli.com/tires/en-us/car/catalog/product/new-p-zero/265_40-r21)
- 浏览器分别加入上述两个真实料号。规格比较表显示两列、分别列出料号，且两列均标为 `265/40R21`。精确规格关注另验证了料号 `2679200`。
- 私人兴趣使用 `265/40ZR21` 的精确尺寸条件。基线为真实厂家捕获，QA 工装随后在同一料号的回放中注入一个合成字段变更。两次应用查询均采用其输入并保存了不同原件摘要。站内通知从 0 增至 1，本次事件到送达时间差为 0.045 秒。浏览器重开通知，复核了 `facts_changed`、兴趣修订 1、前后两份冻结证据及当时的匹配条件。
- 环回诊断早期两次车型重放由解析器返回 `parser_timeout`。使用短槽及独立临时目录的后续回放通过，期间观察到一次文件复制用时约 1.56 秒及多次 bundle 校验。各次运行的文件访问耗时仍有波动，过往默认清单失败原因保持待查。

## Toyo 与倍耐力 HL

2026-11-29 直连 Toyo 官方 `PXAS` JSON 取得 HTTP 200，传输 1.589 秒，67,424 B，SHA-256 `2d46dce9843bfc018da6568f3d7df31aec2e955718efddf5bc5881558ec7850c`。同一份字节各作一次带封存 bundle 的查询及同进程纯解析对照。

| 查询 | 受限解析调用 | 同进程纯解析 | 等待可用槽 | 父进程校验 | 文件复制 | 启动子进程 | 料号 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `245/35R20` | 4812.63 ms | 2.62 ms | 0.01 ms | 371.70 ＋ 442.76 ms | 1297.75 ms | 123.23 ms | 214600、223600 |
| `HL245/35R20` | 5090.77 ms | 1.90 ms | 0.01 ms | 435.00 ＋ 410.99 ms | 1444.09 ms | 86.96 ms | 223600 |

两次受限解析均与纯解析输出一致，子进程退出码为 0 且已回收。各次总开销还包含序列化、子进程内部初始化和验证、协议收发及清理。此批 `timing.json` 为 1,267 B，SHA-256 `fd4423c7bc5d433f0d5f61a41a55025773c1973188ad800032aaf62d6830f6ae`。历史 8 秒超时的具体瓶颈待确认。

倍耐力 US PZ4 的普通尺寸路径实测 200，两种 HL 前缀路径均 308 至型号首页。适配器 `@1.2.0` 使用相同物理尺寸路径，并按额外的明示 HL 标记筛选 SKU，普通尺寸和 R／ZR 兼容查询沿用原行为。适配器测试 114 通过，涵盖真实捕获、无明确 HL 返回空和有明确标注的合成 HL 单行。正常 API 对固定原件的 `HL265/40R20` 查询返回 HTTP 200、`live` 和 0 条 SKU，保留尺寸页原件摘要。此处仍需找到并复核官网真实 HL 正例。

另直连 5 个美国官网规格页并重放 2 份历史官方捕获，共核验 38 条目录行，HL 限定查询均为空。`IP_CODE 4229800` 位于 `NextFlight.mainProps.sizeList.ipcodes[6].id`，目录显示 `245/35R21 99Y`、`POL`，同一行的 `ipcodeTechSpec.load` 为 `XL`。该规格页原件为 597,881 B，SHA-256 `b47c829f513d8649bd1b30f137f6c16872aaad83813f4039169f1eef2bc211b1`。全球官方文章确认 Polestar 2 BST Edition 270 的对应轮胎设计为 HL，文章缺少料号。当前目录记录保持 `xl=true`、`hl=null`。该批主回执 1,493 B，SHA-256 `17be86866cd2917989dbb094f11a119eadbd04a0dfd8cfd7be79a646b1d40865`。[美国规格页](https://www.pirelli.com/tires/en-us/car/catalog/product/new-p-zero/245_35-r21) · [倍耐力产品文章](https://www.pirelli.com/global/en-ww/road/cars/tyres/p-zero-elect-the-perfect-fit-for-the-polestar-2-bst-edition-270-58864/)

后续直连美国 `245_35-r21` 和 `265_35-r21` 规格页，HTTP 200，各得到 8 条目录行。两页均通过普通／HL 查询同 URL、普通 R／ZR 同结果的检查。纯解析的 HL 查询仍返回 0 条。前者与上述 597,881 B 捕获逐字节相同，后者为 597,989 B，SHA-256 `a89f5ef2036462d6067ef58d5dc7bc6fdda9e5064d4c8217eecabc81292ab0d7`。传输分别为 1,015 和 1,125 毫秒，局部回执 2,902 B，SHA-256 `e20c39a53d5f554c16a5dea9796fa92ed4ef93b8578b29ff38d1db12f6f3f8d5`。该批仅走实际 HTTPS 传输和目录解析。[前规格页](https://www.pirelli.com/tires/en-us/car/catalog/product/new-p-zero/245_35-r21) · [后规格页](https://www.pirelli.com/tires/en-us/car/catalog/product/new-p-zero/265_35-r21)

| 美国页 SKU／GTIN | 美国页原文字段 | EPREL 类型标识／公开规格 |
| --- | --- | --- |
| `4229800`／`8019227422986` | 前页 `ipcodes[6]`，`POL`，`245/35R21 99Y`，`XL` | `42298`，`HL245/35R21 99Y XL`。[EPREL](https://eprel.ec.europa.eu/qr/1221462) |
| `4531800`／`8019227453188` | 前页 `ipcodes[7]`，`LM2`，`245/35R21 99Y`，`XL` | `45318`，`HL245/35R21 99Y XL`。[EPREL](https://eprel.ec.europa.eu/qr/1986929) |
| `4531700`／`8019227453171` | 后页 `ipcodes[7]`，`LM2`，`265/35R21 103Y`，`XL` | `45317`，`HL265/35R21 103Y XL`。[EPREL](https://eprel.ec.europa.eu/qr/1986928) |

美国页逐行证据使用 `NextFlight.mainProps.sizeList.ipcodes` 下的 `id`、`ean_code`、`marking`、`description` 和 `ipcodeTechSpec.load`。EPREL 三条已打开浏览器详情，分别在标题和 General Information 读取类型识别码与尺寸。Inter Cars 逐条列出厂家料号、相同 GTIN 和对应 EPREL 链接，仅用作定位线索。美国目录与欧盟标签分开记录。三条是可独立复核的候选配对，后续由真人裁定跨地区证据关系。当前适配器维持美国目录的 `hl=null`，没有添加按料号猜测的规则。[POL 定位](https://www.intercars24.ee/products/g12mjc-summer-tyre-p-zero-pz4-245-35r21-99y-xl-fr-pol-245-35r21-lopi-99y-p-zpe) · [前 LM2 定位](https://ic24.lt/produktai/H11V87-pirelli-p-zero-pz4-padanga-lengv-autom-vasarine-245-35r21-lopi-99y-p-zl) · [后 LM2 定位](https://ic24.lt/produktai/H11VB0-pirelli-p-zero-pz4-padanga-lengv-autom-vasarine-265-35r21-lopi-103y-p-zl)

## 平台工装

- Web 生产构建退出 0。使用最新构建和本轮环回 API 验证 27 通过、0 失败，包含真正的 200% Chromium 默认页面缩放。独立浏览器已关闭。`result.json` 6,216 B，SHA-256 `6b6f7342c5f6ad734bf4e1d00d7070d9862a658c1033fbdd5297f26987c611b0`。读屏、人工对比度与完整交互继续待验。[缩放及原始失败回执](wcag-core-flows-2026-11-20.md#2026-11-29-实际-200-浏览器缩放)
- Windows MakeAppx 对现有 x64 QA 可执行文件生成 MSIX。校验包内可执行文件摘要与输入一致，清单、区块图及三个图标齐备。包为 7,721,529 B，SHA-256 `7bb896afc9d7c4755fa82a89c1e5e92e202a6dda846499b003c83586f1838c39`。正式验收需要正式构建、发布者证书及 Win10／11 安装升级实测。[打包工装](../../../scripts/build-desktop-msix.ps1)
- Android 移动端新增正式 HTTPS 构建配置及正常连接入口。构建使用 `TI_ANDROID_RELEASE_API_ORIGIN` 或 Gradle 属性 `tireReleaseApiOrigin`。有配置时原生状态报告 `release-https`，界面走原有安全会话及 API 健康检查。缺少配置时报告 `RELEASE_API_NOT_CONFIGURED`。Debug／OfflineQa 保持各自的环回命名空间。移动端 24 项测试、类型检查、157 项 Java 单测和未签名 Release 构建通过。Android 15、16、17 模拟器各通过 177 项 instrumentation。正式服务、签名与分发继续待验。[Android 验收](android-instrumentation-2026-11-15.md#2026-11-29-本机候选与-release-https)
- 最新 Android／Web 工装在 Android 15、16、17 各通过 9 项，两端车库互读、Chromium 退出、ADB 映射移除和 QA 包卸载均已确认。[跨设备回执及原始失败](mobile-cross-device-2026-11-16.md#2026-11-29-android-151617-候选复验)
- 最新候选的桌面前端 22 项测试通过，Web、Desktop、Mobile、Native Client 四个工作区的类型检查退出 0。

## 候选全量

R4 默认清单已完成 **6,005 通过、63 失败、61 跳过、0 未完成**。874 项输入一致，资源已关闭。已归档 63 项失败的编号、阶段和断言位置。[默认全量](full-manifest-regression-2026-11-28.md#2026-11-29-v1-本机候选默认回归)

### R5 源码增量

在同一 `1f737b6e254598330d859fada5c41b5615818e7b` 基线上归档 52 个变更。当前 [R5 ZIP](../../../.artifacts/v1-candidate-source-2026-11-29-r5.zip) 为 314,633 B，SHA-256 `d70b95b406a68aad8acf03f07896fc368a37ea40b83d72088dfadb45e113435d`。归档逐字节读回校验，`managed-source.json` 绑定本轮专项实际启动时的 874 项输入，SHA-256 `1a8319a9e8efb88ae3c997a8636c40925d518243e7229eb19888273600206efa`。应用方式与 R4 相同，覆盖 `files/` 后按 `candidate.json` 核验。默认全量需用 R5 或其后续固定版本完成。[发布验收](../v1-release-status.md)

| 相对 R4 更新的文件 | SHA-256 |
| --- | --- |
| `apps/api/tests/test_yokohama.py` | `b643025eb35e453dd8b44ad3e29a0a6106773038db4ccab9e429cd9a1e5e5a25` |
| `apps/api/tire_api/adapters/yokohama.py` | `3a1d8d71e8c4821869e363ca479ad162955ed6d11dd468f9cb4acd73b475199e` |
| `apps/api/tire_api/parser_bundles.py` | `ea626dfe5cc941d8e420678cf65e73d92e470df3a0265022b0d9d6058df73640` |
| `apps/api/tire_api/parser_runtime.py` | `4a62d429128544535d1a7db0e510a033390320dcde9516c6b7ac09715a120772` |
| `scripts/regression_children.py` | `b0ffa647dca335d83f0e227cfb4cbf8dd6f02faf9f44111f8482362a728b0e6f` |
| `scripts/wcag_core_flows_web_qa.mjs` | `0d660ad1d33514c08834e4a2b7141c0117fdbe8019c1721d5a6170282b473dd2` |

R5 复用封存档案首遍已核验的字节写入临时执行副本，运行准备少一次完整树读取，保留源、目的地及执行前后校验和 8 秒预算。横滨 `yokohama-eu-v107-tables@1.0.1` 复用领域尺寸匹配并增加三个 HL 回归样本。守卫绑定同步更新，Edge 识别由仓库工装直接复验。[复制诊断](v1-parser-copy-timing-2026-11-29.md) · [横滨原件](v1-human-golden-review-2026-11-29.md#横滨本批捕获与-hl-查询复现) · [Edge 复验](wcag-core-flows-2026-11-20.md#2026-11-29-edge-核心流程复验)

### R5 合入后的专项与 SU7 回执

受管专项在 12 个模块收集 111 项，**93 通过、18 失败、0 跳过、0 未完成**。111 项均完成 teardown，其中一项在 setup 失败。runner／pytest 退出码 3／1，874 项输入首尾一致，资源已关闭，守卫意外拒绝 0 次。`result.json` 为 26,263 B，SHA-256 `f240b317bea1f6202b8e30b2f7e289bff4e9d35c1458246958db1a8f7950bad6`。`test-reports.json` 为 63,222 B，SHA-256 `98f21043ffa1af11a5132b09b305e8c7daf02e9e347f9344d64726f54c1acd3e`。横滨新增 HL 样本通过，旧包执行有一项失败。候选默认全量仍待执行。

| 专项编号 | 失败位置 | 阶段与观察 |
| --- | --- | --- |
| 84 | `test_yokohama.py::test_old_fifteen_source_bundle_executes_after_new_install` | 调用在 `parser_runtime.py:370` 抛出异常 |
| 91、92 | `test_original_text_retrieval.py` 两条区域及授权用例 | 调用在第 311 行断言索引响应状态 |
| 93、94 | `test_original_text_retrieval.py::test_pdf_publication_uses_frozen_capture_policy_and_preserves_history` | 两参数调用在第 311 行断言索引响应状态 |
| 95 | `test_nhtsa.py::test_real_recall_child_and_legacy_eight_source_bundle_still_execute` | 调用在 `parser_runtime.py:370` 抛出异常 |
| 96 | `test_recall_parser_releases.py::test_actual_two_shape_a_b_a_and_historical_candidates` | 调用在第 138 行失败 |
| 97 | `test_golden_release_gate.py::test_legacy_relative_regression_is_readable_but_cannot_approve_or_publish` | 调用在第 36 行断言 |
| 100、101、103、104 | `test_test_events.py::test_pdf_measurement_rejects_wrong_original_or_location_without_an_event` | 四参数调用在 `test_document_text.py:44` 断言索引响应状态 |
| 106 | `test_vehicle_binary_approval.py::test_v2_review_is_metadata_only_and_post_cannot_parse_or_adopt` | 调用在第 55 行断言 |
| 107–110 | `test_vehicle_binary_approval.py::test_binary_review_requires_verified_baseline_query_and_fact_integrity` | 四参数调用在第 55 行断言 |
| 111 | `test_vehicle_binary_consumers.py::test_production_pending_rejects_list_detail_preview_and_new_revision` | setup 在第 80 行断言 |

R5 独立 Web 环境对冻结 SU7 PDF 发起两次在线核验回放，两次都在隔离解析返回 `parser_timeout`。第二次确认由界面重新发出请求，两次均看到历史回退选择。首次主动拒绝，界面确认本次未读取历史配置。两次完成 Windows Job 分配，进入运行阶段前的封存档案验证与复制分别为 3,266 和 2,781 ms。R5 未重走车辆配置成功后的步骤。以上 18 项专项在安全回执中只有断言位置和错误类型，共因尚未确认。

### R6 源码与默认全量

在同一 Git 基线上封存 53 个源码及工装变更。[R6 ZIP](../../../.artifacts/v1-candidate-source-2026-11-29-r6.zip) 为 317,677 B，SHA-256 `8c7ef33985f54a75372d5461c0c50928eb37e508519c9a499b8ab161cf52b854`，ZIP 条目全部逐字节读回。路径与环境专项使用的 874 项受管输入记录在 `managed-source.json`，SHA-256 为 `335d9436f8a27a1f5a211fa8c36a14bbf9f1ece660088937c5932648bfe12472`。

| 相对 R5 更新的文件 | SHA-256 |
| --- | --- |
| `apps/api/tire_api/parser_bundles.py` | `ec671fa7e87fabc9a46ef4806e21a4a910ea87a91c54e0847ac4b17032c8c39c` |
| `apps/api/tests/test_parser_tree.py` | `568a4490fd78118d96d9216d462dc3899a85860a0a8c1c58759be705e7535f37` |

Windows 减少逐文件重复的祖先元数据读取。文件路径、链接、打开后身份、内容及执行前后复验继续生效。平台相关专项在本机权限下 34 通过、0 失败、0 跳过、0 未完成。三个本机 SU7 隔离样本仍返回 `parser_timeout`，子进程均已回收。默认全量终态为 **6,000 通过、72 失败、61 跳过、0 未完成**。[分段证据](v1-parser-copy-timing-2026-11-29.md#r5-与-r6-的-su7-分段计时) · [R6 全量终态](full-manifest-regression-2026-11-28.md#2026-11-29-r6-默认全量终态)

### 延迟导入副本的 Web 复验

对已核 SHA 的官方 PDF，隔离源码副本在 Web 正常入口返回实时核验结果。选择首代 SU7 Max 和 20 英寸运动轮毂选配，显示前轴 `245/40R20`、后轴 `265/40R20`。保存后从我的车库重新看到同一配置和轴位，年款未知。配置页保留来源材料对精确 SKU 和 OE 的证据限制。原始证据面板打开后，浏览器以当前会话对关联的内容入口读取 `application/pdf`，HTTP 200。内存实测为 3,240,150 B，SHA-256 `0ab998099f84760224071ba9fbefee9c61650d44b994fc82979bed76e086c60f`，与元数据、响应头和冻结原件一致。本次保存使用隔离的匿名会话。对比与通知的成功证据仍来自之前的完整 R4 浏览器流程。[R4 完整流程](#su7-与公开规格) · [隔离对照](v1-parser-copy-timing-2026-11-29.md#延迟导入的隔离候选)

独立受管专项在保持 `test_ai_original_text.py` 模块顺序的条件下为 **49 通过、4 失败、0 跳过、0 未完成**。默认序号 7–10 的四种变更均通过，涵盖测评修订、授权撤销、证据标记损坏和原件变化。真实 SU7 PDF 与历史车型包、旧 NHTSA 包、Safety Gate 查询专项均通过。失败为模块前四项，三项在 `test_document_text.py:44` 的索引响应断言停止，一项在 `test_ai_original_text.py:71` 的准备响应断言停止。874 项受管输入稳定，意外拒绝 0，资源已关闭，runner／pytest 退出码 3／1。`result.json` 为 23,048 B，SHA-256 `5fdcc27b75a007eb976672b7f5ef123f3ed002f2bd76dd18471f1cfda8e20a36`。副本启动材料摘要为 `b952df4b39a38831a61b9d27663d7f30396dcc20b3f68c593169460d3c0ec6f6`。工作区的 R6 仍在执行默认清单。

[R7 预览源码](../../../.artifacts/v1-candidate-source-2026-11-29-r7-preview.zip)在同一 Git 基线上包含 57 个源码及工装变更，为 338,113 B，SHA-256 `547fd6d5836e735adcb6c39bab4b868f396697295126ee7c2c1f64e9c8920bbf`。完整 ZIP 已逐字节读回，对比运行的 874 项受管输入和报告字体摘要均登记在归档内。该版本尚在隔离验证，R6 默认全量期间保留工作区的 R6 源码。

四项原失败逐项采样复跑时，所有观测到的 PDF 索引均为 HTTP 200，所有观察到的解析均退出 0 并回收。该批 2 通过、2 失败，失败推进至报告导出断言 `test_ai_original_text.py:109`、`:152`。排查确认隔离复制清单未包含 Git 基线上的中文报告字体，已按程序中的冻结摘要补齐。`result.json` 为 23,150 B，SHA-256 `53c279ab7de7dece6ffd75ba852aca4e24c5cb2313c5d117695e0e0e8886cb08`。脱敏阶段轨迹为 6,466 B，SHA-256 `2fedf4116641ff3faaac2ede2856b8006816d77138dbde251ce35c261677894c`。原始四项中首次索引或准备失败的具体 HTTP 错误码未保留。

按基线文件补齐 10,595,948 B 中文报告字体，SHA-256 `fd9a4860d54eda9898638c275636ef45aad5dd04d83998269861a060d64910e3`。保持原顺序再复验为 **4 通过、0 失败、0 跳过、0 未完成**。52 次 PDF 解析成功，四次索引均为 HTTP 200。两组三种格式导出均为 HTTP 201，并确认无授权的一次返回 HTTP 403 `ai_original_text_use_not_allowed`。`result.json` 为 23,148 B，SHA-256 `0c394111a26f972050004e7174f826cb66a2c7776a45b190fbe2ae7203af3993`。阶段轨迹为 7,886 B，SHA-256 `4f1f6e315f3d28b5bdda52186bdbf6acaca09be23844f28c1b40d65e3f473e20`。R7 仍需完整默认清单。分批复验只证明相应路径。

香港时间 16:47 左右，R7 从独立测试目录启动默认全量，命令不传 `--targets`。该目录按候选 ZIP、Git 基线、874 项受管输入和 11 个材料文件逐字节复现。材料包含现有 canary、倍耐力原文与 HTTP 回执及三份冻结 PDF。测试目录没有 Git 分支或工作树元数据。开始前收集的 214 个模块及 6,133 项用例按顺序与 R6 的 `nodeids.json` 完全一致。收集 `result.json` 为 49,493 B，SHA-256 `1a1ab91840a0021003595269c041a5c3e871e06a7d5d2442f399288e2681586c`。材料和候选绑定 SHA-256 `b375d0a7a5d4043344c003b392d043e782f2ce2830718cad5487e02152dd7de6`。终态将在全量证据页归档。

### R7 完整 SU7 浏览器复验

以独立 Chromium 上下文、现有 Next.js 生产构建、隔离 SQLite 和 R7 环回 API 完成一条用户流程。环回 API 的 208 个 Python 文件与 R7 全量副本逐字节一致。Web 构建 ID 文件 SHA-256 为 `8c8a24045797d0140ccbbbaf5c55215100a454911b3a69b19c3e67a96b8a72db`。首代官方原件及目录采用固定字节重放，本机证据读取权限来自 QA 夹具。[工装](../../../scripts/su7_candidate_qa.py)

- 通过车型入口在线核验，选择首代 SU7 Max 和 20 英寸运动轮毂选配，核对前轴 `245/40R20`、后轴 `265/40R20`，保存并从我的车库重新看到同一配置。年款保留未知，精确 SKU、载重／速度与 OE 字段按原件证据范围保留待核。
- 通过车型原始证据面板取得 PDF。元数据和内容均为 HTTP 200，浏览器在内存中核对 `application/pdf`、3,240,150 B 与冻结 SHA-256 `0ab998099f84760224071ba9fbefee9c61650d44b994fc82979bed76e086c60f`。
- 从独立的倍耐力美国 PZ4 `265/40R21` 厂商页重放选择料号 `3791000`、`3973300`，两个料号分别出现在比较表和字段来源。规格关注使用第三个料号 `2679200`，回到关注页核对状态。
- 在浏览器新建并启用 `265/40ZR21` 精确尺寸兴趣。工装向下一次查询注入可控变更，用户通过查询按钮触发，两次结果分别绑定官方原件和合成变更。通知从 0 增到 1，事件至送达间隔 0.054 秒。重开冻结证据显示 `facts_changed`、兴趣修订 1、变化前后命中和两份不同的冻结原件指纹。变化路径包括耐磨字段及来源字段异常记录。

首次启动的 API 监听端口与 Web 构建时写入的代理目标不同，浏览器代理返回 HTTP 500。重启工装至该构建目标后完成全链路。一个独立的只读探针漏传历史模式参数，返回 HTTP 422，补齐后 HTTP 200。脱敏 `result.json` 为 1,924 B，SHA-256 `418914df6d72078ffeac5778f0d629a73d4698713dee83124632d89139e5289c`。此轮覆盖单一车型配置和受控站内通知，正式来源许可、自然变化及外部通知继续待验。

两个环回进程退出后，测量并清理本轮四个 QA 槽，共 227 个文件、21,577,146 B。浏览器离开测试页面，两个默认回归槽继续保留供在途任务使用。

### R8 独立候选与全量输入

Git 基线 `1f737b6e254598330d859fada5c41b5615818e7b`。R8 复用 R7 的 57 项源码和工装变更，其中 `parser_bundles.py` 做了两处重复读取优化。其余 873 项受管源码与 R7 的清单逐项一致。测试清单 SHA-256 `a9c5cfd118b18e13cb60e44f0b9afa99ac91c303013fa6bb7f5f2a059b26460c`。[解析专项](v1-parser-copy-timing-2026-11-29.md#r8-重复读取优化)

[R8 源码 ZIP](../../../.artifacts/v1-candidate-source-2026-11-29-r8-preview.zip)为 338,156 B，SHA-256 `9fcbfcd0959994f83e3c5c18276b4ef72fe8ff1d75e7d8a824f8a53e0cf3fd1f`。已逐项读回核对 ZIP 内容和 11 项材料。运行副本 `.mimosa/r8a` 的材料绑定为 1,643 B，SHA-256 `44904e7011d47b9456703a01b3ae96fb375c7df6080c2ddef5ecd65edc121113`。使用默认清单，运行槽为 `.mimosa/r8a/.artifacts/full/`。终态为 **6,072 通过、0 失败、61 条件跳过、0 未完成**，`result.json` 为 52,588 B，SHA-256 `576e8ae6709dfffd0eceb17b6bcbd055c44122ac4585d688af0cd316159b3b17`。[默认全量回执](full-manifest-regression-2026-11-28.md#2026-11-29-r8-本机候选默认全量通过)

接手时重读 ZIP，57 项覆盖文件在 R8 运行副本中全部逐字节相符。验收前，R6 工作区 53 项非文档变更均包含在覆盖范围，与 R8 的共同文件有 50 项字节相同。`parser_bundles.py`、`parser_runtime.py` 和 `regression_children.py` 有不同字节。R8 另含 `test_vehicle_pdf_runtime.py` 及 NHTSA、Safety Gate、Xiaomi 三个适配器文件。默认全量通过后确认工作区原字节仍匹配 R6 清单，仅将这七项换为验收字节。同步后 874 项受管输入和 57 项 ZIP 覆盖文件均逐字节相符。

#### 字节级重建核对

以 Git 基线对象导出普通目录，用 ZIP 中 `candidate.json` 校验并覆盖 57 个 `files/` 条目。重建时以 `managed-source.json` 的字节数与 SHA-256 为准。已从 Git 对象和 ZIP 在内存重建全部 874 项受管输入，其中 783 项使用 Git 对象原字节，53 项为 CRLF 文本，3 项保留混合换行，35 项来自 ZIP。三个混合换行文件规范化后与 Git 对象内容一致。下表序号按原 Git 对象中的换行出现次数从 1 计，保留末尾是否有换行。

| 文件 | 主换行 | 例外序号 |
| --- | --- | --- |
| `apps/api/tests/fixtures/brand_sources/hankook-runflat-pair-excerpt.html` | CRLF | 1–4、292、580 使用 LF |
| `apps/api/tire_api/adapters/registry.py` | LF | 324 使用 CRLF |
| `apps/worker/test_monitor.py` | CRLF | 11–13、103、135–168、301–346 使用 LF |

基线中文报告字体 `apps/api/tire_api/assets/fonts/TireEvidenceSC-Regular.ttf` 另从 Git 对象核对，为 10,595,948 B，SHA-256 `fd9a4860d54eda9898638c275636ef45aad5dd04d83998269861a060d64910e3`。源码 ZIP 只含清单和覆盖文件。两轮 R7 与 R8 的以下 11 项材料路径与摘要完全一致，工作区三份保护 PDF 也已按冻结摘要核对。创建复跑目录时只复制指定材料到对应相对路径。缺失材料及条件跳过按各轮真实情况记账。

| 材料路径 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `.artifacts/canary/hankook-ventus-s1-evo3-ev.html` | 277,911 | `02c34a72d9d1ef088ce70f2b4490f002168ec81617db037ca897e94b80815891` |
| `.artifacts/canary/hankook-ventus-s1-evo3-suv.html` | 885,888 | `bb00b021d8d62ab7a8df2b26f8077faa5812e71db472b0d4e1a46878f5a2fb44` |
| `.artifacts/canary/hankook-ventus-s1-evo3.html` | 914,629 | `edeef2f489dba663be621c4c5585153ee6349ddea25ecbeb07426caef9e28936` |
| `.artifacts/canary/toyo-proxes-sport-specs.json` | 7,407 | `8aaed003f316fdac65296d189b3b11d0c2b5c5fd3108e13b8bee3f829c7ee44e` |
| `.artifacts/pirelli/research/round31-us-new-p-zero-265-40-r20.body` | 589,650 | `ed008f7664024f3495739f883ec666249fcb098bf91c7d525beb98779a069e61` |
| `.artifacts/pirelli/research/round31-us-new-p-zero-265-40-r20.http.json` | 262 | `d6484a568f5179672b8a8739cc28d09b2daba78d8e74338562857432c51253d9` |
| `.artifacts/pirelli/research/round31-us-pz4-265-40-r21.body` | 598,355 | `62ad2512ebde4a05e1089292f937896adec758c8814ee261825a7343003542bd` |
| `.artifacts/pirelli/research/round31-us-pz4-265-40-r21.http.json` | 262 | `61f47362057e77e208aaa54c7ce547c4af6f761a802c108c1f06e6532251522c` |
| `.artifacts/r81-source-and-regression-1e21a0bd37e447c39c7b934ead5a299f/xiaomi-first-generation-2.pdf` | 3,240,150 | `0ab998099f84760224071ba9fbefee9c61650d44b994fc82979bed76e086c60f` |
| `.artifacts/r74-live-c726bf6f944a4e6fb094e7ec79188e23/review-original.pdf` | 3,302,848 | `33471a0b0d0a8c2f172b61b034a8300c65e3ff2372c79782562048133606f635` |
| `.artifacts/real-crr2017-20261115-r6/original.pdf` | 2,413,872 | `85d6850a21e912d345b9eda8b9ce18564a76a020ed2e4c2a201a15a9bd616a91` |

### R9 Web 无障碍修订

Git 基线仍为 `1f737b6e254598330d859fada5c41b5615818e7b`。在 R8 上修复账户报错后的焦点、车型证据打开和关闭的焦点，改动四个 Web 组件及一份 WCAG 工装。共享工作台也用于 Windows 和 Android 客户端，本轮已通过各 workspace 类型检查，原生端同版本 E2E 继续待验。[本轮 WCAG 回执](wcag-core-flows-2026-11-20.md#2026-11-29-r9-实际缩放焦点修复)

[R9 源码 ZIP](../../../.artifacts/v1-candidate-source-2026-11-29-r9-preview.zip)为 391,567 B，SHA-256 `ea19bf5ccce5688dfef65f58be8f9d2dcc315ee8454df477c80f5ba6d9dac81b`。共 61 项覆盖文件，已逐字节读回。重建沿用 R8 的 Git 对象、冻结材料和换行说明，再按本 ZIP 的 `candidate.json` 校验覆盖文件。相对 R8 实际改动的五项均在 API／Worker 默认清单的 874 项输入之外，受管输入哈希保持原值。本轮已复核原 R8 证据，R9 最终版本的默认全量继续待跑。

接续时从 R8 独立源码副本重建 R9，61 项 ZIP 覆盖文件、874 项受管输入、11 份材料及报告字体均通过逐字节或 SHA-256 核对。冻结材料的三项已知缺件保持缺失。新输入绑定为 1,782 B，SHA-256 `4d9e94f3ea78555ffd2ab6bd778fd756d06b1fef5732d8cfcdbf6fb797fe6205`。香港时间 23:12 启动默认全量，未传 `--targets`。收集到 6,133 项，顺序与 R8 相同。`nodeids.json` 为 1,109,836 B，SHA-256 `ff477cd16865c761feea6727468865b5719675855eee9bdc9d16fdcabddfa161`。终态待归档。

### R9 SU7 浏览器复验

香港时间 23:20:35–23:21:02，以锁定 R9 源码构建生产 Web，Chrome 158.0.8127.38 经独立环回 API 完成 **8／8**。确认首代 SU7 Max 20 英寸运动轮毂的前轴 `245/40R20`、后轴 `265/40R20`，原件 HTTP 200、`application/pdf`、3,240,150 B，SHA-256 `0ab998099f84760224071ba9fbefee9c61650d44b994fc82979bed76e086c60f`。保存后从车库读回两轴。独立厂商样本的 `3791000`、`3973300` 同尺寸 SKU 分别进入比较，`2679200` 可从关注页重开。显式启用精确尺寸兴趣后，本机受控变更产生 1 条私人通知并可打开冻结证据。年款、精确原配 SKU 和正式自然变更后的送达仍待复核。

生产构建 ID 文件 SHA-256 `67e88342ec9eadd815845c7d2ceaf52cf4ce98b336948edd6b830e326a9db948`。三个共享包、Web／移动／桌面前端以及锁文件合计 193 项，与构建时从工作区解析的对应源码逐字节一致。前端输入清单 21,997 B，SHA-256 `c2beca32ac9cd78a78f3d6de53d9559085011b293aa5979c37e38eb1c05870c0`。

| 轮次 | 通过／失败阶段 | `result.json` |
| --- | --- | --- |
| 受限环境，系统 Chrome | 0，DevTools 连接前退出 | 437 B，`90d53cae6f189394b58093571ed84e542407cd4a37ea61d1a3cbd8647be9663b` |
| 受限环境，Playwright Chromium | 0，DevTools 连接前退出。独立启动探针退出码 `-2147483645` | 437 B，`94925f3c0345818e418b0c4ba0d05e5df7fb6e76233a65190fc23fef4df641c6` |
| 正常桌面权限，首轮 | 3，PDF 读取通过。旧驱动在已自动导航后仍尝试手动打开车库 | 869 B，`2eb2f301570ee383db6ab72cb7959cbd02ff65056177a59e15345b04f95cbf1a` |
| 正常桌面权限，等待保存后的自动导航 | 8／8，浏览器及两项环回服务均关闭，端口可重新绑定 | 1,243 B，`84bf75704a5953835c2b5263c1708bd2284d923da220822ef5219b85d9291e99` |

核对四个回执和进程退出后，回收 SU7 相关四个浏览器槽、四个 API 槽及启动诊断配置，共 1,894 个文件、208,058,487 B。

R9 的 PWA、桌面、移动单测按仓库入口分别 **8／8、22／22、24／24**。PWA 覆盖 API、原件、会话和写入继续经网络处理，离线缓存仅使用构建白名单。独立副本直接运行 Node 测试时，相对导入和工作区包链接产生两个构造器实例并触发类型断言失败。正常工作区入口将两种导入解析到同一来源，且 193 项相关源码与锁文件已经核对与 R9 相同。三份测试回执依次为 1,836 B／`9d4cc5550a5deece3474062e9d6bdad69f3109ac503eaa7ef6910414ac17ea30`、5,494 B／`da6d204d3ddbe40c6cd5a712a2f1b6fdb5014babf527a1a3f54df3c5c582c7c6`、6,568 B／`de2ae3c9dfe4fb98f42024e332614835ed7a61ad4b10ad2091359967e26eff1b`。

R9 Android 模拟器、临时 Gradle 依赖和构建、跨端 API、Web 构建、单测及分页诊断临时产物共回收 32,494 个文件、5,450,519,323 B。默认回归独立运行槽和输入继续保留至终态归档。[R9 Android 回执](android-instrumentation-2026-11-15.md#2026-11-29-r9-android-16-模拟器) · [分页诊断](v1-pdf-diagnostics-2026-11-29.md#r9-默认顺序阶段观察)

### R10 SAMR 条件响应修订

R10 基于 R9 修复 SAMR 返回 304 且验证器冲突时无法由 Worker 完成在线核验的问题。改动两项受管文件 `apps/api/tire_api/adapters/samr.py` 与 `apps/api/tests/test_samr.py`。两个测试覆盖冲突后取回完整正文，以及无条件请求再次收到 304 时拒绝。R9 的其他 872 项受管源码、前端及 Native 源码和 11 项材料均已对照。[真实失败及修订](samr-cn-source-2026-11-14.md#2026-11-29-samr-条件验证与自然调度)

[R10 源码 ZIP](../../../.artifacts/v1-candidate-source-2026-11-29-r10-preview.zip) 为 402,711 B，SHA-256 `6addf7e4a53bbda4b0d15d79aba1c0667661e9afdda4956ecf77edc81be3ebee`。以 Git `1f737b6` 为基线，共 63 个覆盖文件，已逐字节读回。874 项受管源码清单 SHA-256 `18a52bf53fd7d9df54bf441c8dc9ccd0c4ce46de927c66bd9d27882254efb55a`，绑定为 1,763 B，SHA-256 `5e63b0bc6f85ca6c7011c97dd906cdbfc2165b9d0dcdca6fde18e346534878ee`。独立副本为 `.mimosa/ra0`。R9 默认运行仍保留原输入与原回执，R10 专项、真实自然调度及默认全量另行记录。

### R11 执行副本目录与浏览器工装

R11 在 R10 上更新 `apps/api/tire_api/parser_bundles.py` 和 `scripts/wcag_core_flows_web_qa.mjs`。执行副本对已有父目录复用创建结果，保留写入、核验与 8 秒预算。Edge 工装直接使用实际设置地址。两个修订分别来自本机复制对照和 Edge 设置探针。[复制对照](v1-parser-copy-timing-2026-11-29.md#2026-11-30-执行副本目录创建对照) · [Edge 实际缩放](wcag-core-flows-2026-11-20.md#2026-11-30-r10-edge-实际缩放复验)

[R11 源码 ZIP](../../../.artifacts/v1-candidate-source-2026-11-30-r11-preview.zip) 为 402,791 B，SHA-256 `927816941b2e51a165a9b879fdab3b7e8f83565fdba046a03599c1e21344229d`。仍以 Git `1f737b6` 为基线，63 项覆盖文件和 11 份材料已读回核对。874 项受管输入中有一项相对 R10 更新，清单 SHA-256 `e83d32b37939db3b3671c6ed5a4d35b3c923cbf8941fbca11d66dc6d2aa16030`。绑定为 1,763 B，SHA-256 `7b6839bcc23b94662e175b32744a50f864e62bc9d588a1b752cec8866b5ccae0`。固定副本位于 `.mimosa/rb0`。本版完整回归待验。

接续时逐项比较 R9 和 R11 的 ZIP 覆盖字节。两版基线相同，差异为 SAMR 适配器、SAMR 用例、Parser bundle 和 Web 无障碍工装四个文件。Web、桌面、移动、共享客户端及其配置均保持同字节。R11 已补生产 Web 环回复验，Windows 与 Android 的此前运行结果仍按 R9 归档，正式部署及安装升级继续待验。[R11 Web](wcag-core-flows-2026-11-20.md#r11-重启后生产-web-复验) · [R9 Windows](native-desktop-host-e2e-2026-11-15.md#2026-11-29-r9-打包宿主与-web-复验) · [R9 Android](android-instrumentation-2026-11-15.md#2026-11-29-r9-android-16-模拟器)

### R8 SU7 浏览器复验

香港时间 19:38:44–19:39:08，R8 独立源码启动正常 FastAPI 入口，使用隔离 SQLite 和 11 项封存材料中的车型 PDF 与倍耐力规格捕获。Chrome 158.0.8127.38 加载相同 Next.js 生产 Web 构建，构建 ID 文件 SHA-256 `8c8a24045797d0140ccbbbaf5c55215100a454911b3a69b19c3e67a96b8a72db`。

1. 以隔离合成账户从车型配置启动核验，选择首代 SU7 Max 的 20 英寸运动轮毂选配。确认前轴 `245/40R20`、后轴 `265/40R20`。年款与精确 SKU 保留各自的材料边界。
2. 从车型原始证据面板读取 PDF，浏览器核对 HTTP 200、`application/pdf`、3,240,150 B，SHA-256 `0ab998099f84760224071ba9fbefee9c61650d44b994fc82979bed76e086c60f`。保存所选配置，在车库重新读取同名记录和前后轴。
3. 在美国倍耐力 PZ4 `265/40R21` 厂商样本中分别比较 `3791000`、`3973300`，两条独立料号均显示。关注 `2679200` 后在关注页面回读该规格。
4. 创建并明确启用 `265/40ZR21` 尺寸兴趣。从受控变更前的 0 条通知开始，经正常查询按钮触发夹具变更，浏览器显示 1 条私人通知并打开冻结证据。

本轮八项界面检查全部通过，浏览器退出，隔离 API 与 Web 端口可重新绑定。`result.json` 为 1,243 B，SHA-256 `c06d7346523b9add3d1716ab7f63061a6f1e23b5445b9f29b5fcc9d813d25bed`。首轮依次通过注册、车型两轴和原件校验，车库等待失败，隔离 SQLite 核对到一条已保存的正确昵称记录。改用保存后的实际自动导航并等待车库卡片，第二轮通过。首轮回执为 869 B，SHA-256 `b558ed96b4cecaa4670d530ae869b678f3718a241e2cf35fdab2ee185ebde392`。正式来源自然变更、站外通知与真人复核继续待验。

### iOS 工程准备

用 Capacitor CLI 8.5.2 从当前移动配置在独立目录生成 Swift Package Manager 工程，命令为 `cap add ios --packagemanager SPM`。核对 `Info.plist` 可解析、统一应用标识、iOS 15.0 目标设置、内置 Web 入口和同版本 Swift 包锁定。抽取 20 个源文件，全部读回校验。[工程底稿](../../../.artifacts/v1-ios-scaffold-2026-11-29.zip)为 158,376 B，SHA-256 `6da900a953b0d9435d13b6def2d31369efd48e6d7d1695fcf17e89d60b3a0d4b`。

当前移动启动和 API 传输入口仅接受 Android。iOS 需要原生 `TireNative` 桥接、会话和 API 配置，以及离线、回退、导出、场景生命周期和 VoiceOver 验收。本机 Windows 未执行 Xcode 编译、iOS 模拟器、签名或分发。工程底稿目前留在独立 ZIP，待原生桥接验证后纳入移动工作区。[移动启动入口](../../../apps/mobile/src/main.tsx)

### R4 工作区代码与工装

以下 SHA-256 针对实际工作区文件字节。未列出的受管源码由 Git 基线与 runner 启动时的 `source-before.json` 绑定。默认回归启动时该清单为 874 项，清单 SHA-256 为 `889001cf8a9ebe07ff3b9cdf1d09b92b7549d6c2351b9b8f10b860e74094d397`。

| 路径 | SHA-256 |
| --- | --- |
| `apps/api/tests/test_brand_adapters.py` | a62df34c73950cdd41d135ec1ab2df7c720115b2a993a0693ca4b120de0d1f31 |
| `apps/api/tests/test_core.py` | 89e5559e989f67742ab5d3a28a1280086a34c2a09d2fb8f61a6a16c13d654364 |
| `apps/api/tests/test_garage.py` | 8ca91ead35029f1deb5cbd1e26fcd17922b51d316aeabb2cc0ef9cd28d856392 |
| `apps/api/tests/test_interest_events.py` | f78ce2dd6702d070fc3736ea91a731642beb68075deaa3cf3617b514a7871289 |
| `apps/api/tests/test_knowledge.py` | b9b7ca63db8b7cddceca7dda3f0fe18f5500a3c154e0898bfbf372cc922f14d0 |
| `apps/api/tests/test_monitor_conditions.py` | 7864113eaf0ee7370bdc42d5efeefdd350cd540e1e95062b12661d56c1c50271 |
| `apps/api/tests/test_pirelli.py` | af7be92a9cdd749f8604fc98c33757b75c168d4c6a5580af35e7527f7a5093ce |
| `apps/api/tests/test_query_filter_reference49.py` | 0ec42f47a92bfbdda6c91da1320d10f8ba0f3dd6d38c7e5f6974315c16efca08 |
| `apps/api/tests/test_query_filters.py` | 13be94712b5c70eba397f95435f5d2793494905e378bbf66db42ca828bd8663f |
| `apps/api/tests/test_recalls.py` | 38a81871f42c2fc1ddd798b47e035eb4d07985467b079bf3545ee47c05653485 |
| `apps/api/tire_api/adapters/pirelli.py` | d639bd32ad97759c0d141667011cceeda2fc5fb7c9bc9e31a3b24ca38ae8f826 |
| `apps/api/tire_api/adapters/toyo.py` | cd1b22e61cee214ad8dcbbf8e8757b2d84cae22b155e4a8e3bf4315915a8d437 |
| `apps/api/tire_api/domain.py` | 320c6f008ac50d1cbd234d8e152289a0ed231aa7280cb4fb18238a5548510ff4 |
| `apps/api/tire_api/garage.py` | 2d93a10cb04982c0ab472566a0e504e5e5e50556c0ed31ca9bda8194796f3f86 |
| `apps/api/tire_api/interest_matching.py` | 719a5e764bcbe93ad542789320e258283743b767a78cdab033547998e260fc67 |
| `apps/api/tire_api/knowledge.py` | 727a917d6aa9e52693c9fbfd45d047216bbf9df4e645c89bc79aaf09dc2f320e |
| `apps/api/tire_api/monitoring.py` | 3fe007aee035c6e69afcddae58fa62038ce688ab764ae531bb8c117a43bb478b |
| `apps/api/tire_api/query_filters.py` | 5c126d5a541b5e04de141785ac7c9f1cda52a99b8cb2002ee14d0e89505af3c7 |
| `apps/api/tire_api/service.py` | 833bb0a01acff753715dceee6022077af635522f7e750b11f7b23dc95fc42c2c |
| `apps/desktop/src-tauri/src/offline/criteria.rs` | 5b4a25ddf60828ae609d8a4e158b3050e090342da91a9f01c20a69375c9c9a41 |
| `apps/desktop/src-tauri/src/offline/criteria/tests.rs` | 39a10bcde6874f4e95799893143df86feaa00653a2381f3e4adc300dfc1ca965 |
| `apps/desktop/src-tauri/src/offline/store/fallback.rs` | 3438e5e7ebd3185262d97fa4d4a387bed15ec452754a20311681e44d7f4af7b5 |
| `apps/desktop/src-tauri/src/offline/store/fallback/tests.rs` | 6e2d604b847775f6582fa52b773391b7edf7dbd5044dbc66506f72532f4b8c2f |
| `apps/mobile/android/app/build.gradle` | a1b98e685e155d3ef3d850d1ea94df006d0b8126861b1fe0d7b4f4b5801d4449 |
| `apps/mobile/android/app/src/androidTest/java/org/taiji/tireintelligence/mobile/OfflineFallbackValuesTest.java` | 2797d1018205a78e22aad65a3a958f8eefaf4f92cbe340e0e51a630827c4f14b |
| `apps/mobile/android/app/src/androidTest/java/org/taiji/tireintelligence/mobile/OfflineTireCriteriaTest.java` | 1025507c38dda3b7ecf1c617874e530a44589905293b1a8d4165ce8c7693f296 |
| `apps/mobile/android/app/src/main/java/org/taiji/tireintelligence/mobile/OfflineFallbackGrant.java` | 956a438e55aeca38391a8e5e69c9e95de23c92530894d9b698563abf91f63abb |
| `apps/mobile/android/app/src/main/java/org/taiji/tireintelligence/mobile/OfflineFallbackValues.java` | b2b630dfab52ddafc1915e0279a509b81a767c06b90b549181e69d058942313a |
| `apps/mobile/android/app/src/main/java/org/taiji/tireintelligence/mobile/OfflineRuntime.java` | 92dbaf4d3b5a345ca7f441a8304605ff5097b8e14d8c8424469ce14babee2bca |
| `apps/mobile/android/app/src/main/java/org/taiji/tireintelligence/mobile/OfflineTireCriteria.java` | 82e3429636b8cda2bf2c15955c667a3d9c7c16a606b30c997c3ec31695a0c8f6 |
| `apps/mobile/android/app/src/main/java/org/taiji/tireintelligence/mobile/TireNativePlugin.java` | 752565a5b2bc45503d60c748056a6925c377ce90133ed5378e33c20b3df2cb41 |
| `apps/mobile/src/main.tsx` | 63fb39724378336f217c8ab1df9eb6ae6cd212a5d7931a1cc96334969c137633 |
| `apps/mobile/src/native-platform.ts` | 74afac886e62f84e7aa95e7a2e891372e154f354b1f88148eaaf876d0f7dc0bf |
| `apps/mobile/tests/native-platform.test.mjs` | 59cf1ed035b5dae6c53cf4cfcd0996e4d43cb7190fde19191bef27ef780de4b6 |
| `apps/web/components/local-fallback-values.ts` | e47bdc7573b8c6706b54b6a71bd147425720ddf702b1f7887745fdcee11f0e74 |
| `package-lock.json` | 21c0e816ec70fffc4bb015ddfdf8a8fc73257ccc96bf6bdcffeebdce4a229ad3 |
| `package.json` | 54f6605398fb737b32743566cb9c57f40b3a0c403c94415adc92c496c2c17ce3 |
| `packages/api-client/src/device-criteria.ts` | f4a050cb25af72e8d694df318f3a1afd44775679a9ff185467ef414cd0cc8b74 |
| `scripts/build-desktop-msix.ps1` | aa85237461dbff26775106e4eb3e33808c1ca0868be5a89dbb71d42f92e976c3 |
| `scripts/device_criteria_frontend_qa.mjs` | 6b3a74c22b73cfe7c23e3d367f39ed842628c14c9a5f4b6b336368f8eb1bac10 |
| `scripts/generate_query_filter_reference49_extra.py` | 1ffdc80412f3808c9f3daed0a3be44f46016ae740c03eccab6338b88ed7fd395 |
| `scripts/local_fallback_frontend_qa.mjs` | c42ec5d3d395353468c97bca8bdec9de3529b048c9e25eef4ae6799fa70cd347 |
| `scripts/native_android_web_core_qa.mjs` | 493e8dbee151ec630db295e0d4c85c80d7d3cc443b35e842e5f819f553890dcb |
| `scripts/native_cross_device_fixture.py` | b79561fc1ebfb374937c487149a73e2d5c266052ab9325658ea472c4f5ef8638 |
| `scripts/native_desktop_core_qa.mjs` | b6fe78062a1a942b8d3495617eb2ceb307af950cbb9c898487ff118c4b43df56 |
| `scripts/su7_candidate_qa.py` | 2b24439a19d98af7870d7470e320367f71b20a42144bf7c5bc899e05624274f3 |
| `scripts/wcag_core_flows_web_qa.mjs` | 57e0bb351fa23a4e074ca39d7d0a6d74daa26fb2c6202341f2115a6701994eb2 |

### 2026-11-30 R12 SU7 核心链路浏览器复验

以当前 `main` 的生产 Web 构建（ID `8bda820a…`）和隔离 SU7 夹具（字节固定的官方 PDF 与倍耐力美国目录回放），Chrome `158.0.8127.38` 经正常界面完成 **9／9** 检查：

1. 合成账户注册并登录；2. 首代 SU7 Max 与「20英寸运动轮毂 · 选配」；3. 前轴 `245/40R20`、后轴 `265/40R20`；4. 车型原件面板显示 3,240,150 字节与 SHA-256 `0ab99809…`；5. 「将此配置存入车库」后车库读回两轴；6. 倍耐力 `P ZERO (PZ4)` `265/40ZR21` 查询返回 8 条规格，其中 `3791000`、`3973300` 两条同尺寸独立料号；7. 将两条加入比较后为两列同尺寸规格；8. 关注一条规格后在关注页读回 `265/40R21`；9. 启用尺寸 `265/40ZR21` 的兴趣，经夹具受控变更与再次正常查询后产生 **1 条**私人通知。

`result.json` 为 3,176 B，SHA-256 `fbd34116f1cc4e4016ec4d4bbb88a9d952defa7db133211a53573e92fdc1b382`。浏览器工装 `scripts/su7_core_browser_qa.mjs` 为 25,970 B，SHA-256 `49758441114d7dd8b6f4d968f768b92fd2502cc64c8bd4b5dec35477d34d650d`。年款、精确原配 SKU、胎侧 OE、真实自然变更与站外送达继续待验。首轮夹具的受控变更标志已置位导致后续运行无新事件，改用全新夹具后通过；这是工装状态而非产品缺陷。
