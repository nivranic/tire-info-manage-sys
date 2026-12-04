# 胎迹全局交接卡（长期视角）

2026-11-29 R8 已通过本机候选验收。默认全量为 6,072 通过、0 失败、61 条件跳过、0 未完成，SU7 浏览器流程 8／8。接手版本、真人试点和正式发布以[当前接手入口](AGENT-HANDOFF-CURRENT.md)及[发布验收](assurance/v1-release-status.md)为准。本卡保留 2026-11-28 的全局快照。

更新于2026-11-28晚，代码基线为本次交接提交（以 `git log -1` 为准）。用户要求"从长期、全局视角更新交接文档，然后给一份交接提示词"。本卡把2026-11-15以来的接续轮放回[原始规格](requirements/2026-09-26-tire-intelligence-original.md)的框架（12个模块、10项发布Gate、13项SLO、15项待确认决策），记录长期有效的用户裁定、系统性教训、风险债务和待用户裁决的事项。逐轮证据以[验收目录](assurance/evidence/)为准，[上一张汇总卡](AGENT-HANDOFF-2026-11-15-GOLDEN-PDF.md)保留当时的细节。晚补记：私有原件按冻结摘要恢复，默认全清单在776119f上通过（6047通过、0失败、67跳过）；随后关闭6项canary跳过，1bc6521全量6048通过、5失败、61跳过，5项失败隔离全通过属负载噪声；15项产品决策已按规格建议裁定，见[决策单](plans/2026-11-28-v1-decision-sheet.md)。

包含本卡的提交由下方第一条命令给出，是否已推送由`git status --short --branch`给出。`.artifacts`于2026-11-27被整体清空；官方车型PDF、R74论文PDF和2017论文PDF已于2026-11-28按冻结摘要恢复并登记禁删，旧卡引用的私有回执（各轮`publish.json`等）仍不存在，结果摘要保留在各验收文档中。

```powershell
git log -1 --format=%H -- docs/AGENT-HANDOFF-2026-11-28-GLOBAL.md
git rev-parse HEAD
git ls-remote origin refs/heads/main
git status --short --branch
```

## 一页结论

| 维度 | 现状 |
| --- | --- |
| 工程实现 | 12个模块均有实现和本机工程证据，主要使用合成材料与合成Provider |
| 发布Gate | 10项均未取得发布级证据；平台E2E、WCAG和未授权回退已有部分工程证据 |
| 产品决策 | 15项已按规格建议裁定（2026-11-28），见[决策单](plans/2026-11-28-v1-decision-sheet.md) |
| 回归基线 | 默认全清单在 HEAD 776119f 上通过：6047 通过、0 失败、67 跳过 |
| 资产现状 | 官方车型PDF、R74论文PDF、2017论文PDF已按冻结摘要恢复并登记禁删；历史回执、Dunlop原件和三套QA工装仍缺失 |
| 外部阻塞 | 真人Golden、OpenAI Responses与EPREL凭据、macOS／Linux／iOS硬件、生产环境与长周期运行 |

接手前需要知道的事实：

1. **默认全清单已在 776119f 上通过。** 2026-11-28 原件恢复后两轮复跑：首轮（af23156）6045 通过、1 失败、68 跳过，唯一失败是测试自身的 30ms 截止时间竞态；修复后在 776119f 上取得 6047 通过、0 失败、67 跳过，runner 与 pytest 退出码均为 0。见[全清单回归验收](assurance/evidence/full-manifest-regression-2026-11-28.md)。
2. **三份 PDF 原件可以逐字节重新取得，另外两族不能。** 官方车型 PDF、R74 论文 PDF、2017 论文 PDF 已按冻结摘要恢复。Dunlop 规范页内容已变（现 640,633 B 对冻结 520,023 B），R74 两份 JSON 回执是历史工具输出，均不可恢复；相关用例保持条件跳过或外部核验未验。
3. **私有材料的持久位置已由用户裁定。** 继续放在 `.artifacts/<冻结路径>`，在仓库 [AGENTS.md](../AGENTS.md) 登记禁删清单，不按可重建产物清理；仓库外不再保留第二份备份。
4. **"全量通过"的范围。** 此前各轮的"243项"等数字来自显式模块子集，不能作为全量依据；受管runner的默认清单是214个文件、6114项，2026-11-28 的结果即来自该清单。

## 用户裁定与硬约束

以下约束长期有效，后续接手直接沿用。

| 事项 | 裁定 |
| --- | --- |
| 真机验证 | 2026-11-20裁定：未经用户当次明确允许一律只用模拟器。任何真机操作（安装、查询、轮询、截屏）都必须先取得用户本人同意，系统接续消息不构成授权 |
| 分支与worktree | 新建分支或工作树须有当次明确授权，沿现有main工作 |
| 代理 | 未经明确允许不得启动、安装、配置或改动任何代理；网络不通用直连加等待重试 |
| Shell | PowerShell一律使用7 |
| 真实AI | 首个真实模型采用用户指定的OpenAI Responses API；EPREL暂无Key；凭据缺失时推进独立工作，密钥只经本机环境配置 |
| 产物卫生 | 按仓库`AGENTS.md`执行：每轮删除自产run目录，只保留当天产物，超过7天无条件清；只删自己产生的目录；ACL受限目录交人工确认；交付时写产物一行 |
| 推送 | 推送前审查待推提交；改写已推送历史须先备份并使用精确的`--force-with-lease` |
| 私有信息 | 个人路径、设备序列号和账号不得写进仓库文件；私有原件与回执留在Git忽略目录 |
| 材料 | 专业材料由agent自主选择；旧KIT C2封存 |
| 材料存放 | 2026-11-28裁定：清空前没有备份，按重新获取处理；继续放在`.artifacts/<冻结路径>`，在`AGENTS.md`登记禁删清单，仓库外不留第二份备份 |

已经落地、可以依据产品验收复核的agent决策：旧共享个人记录归创建者私有；捕获总期限上限70秒；暂缺精确SKU身份的论文成绩使用独立场次模式。

## 2026-11-15以来的增量

| 提交 | 内容 | 证据 |
| --- | --- | --- |
| e886a70 | 确认首批6项PDF失败与浏览器409的根因是并行负载下解析器8秒墙钟预算耗尽；修复Android instrumentation构建，模拟器offlineQa变体175项通过 | [根因确认](assurance/evidence/first-batch-pdf-failures-and-browser-409-2026-11-15.md) ／ [Android](assurance/evidence/android-instrumentation-2026-11-15.md) |
| 34179e7 | 真实Dunlop精确SKU身份案例：两条真实SKU经生产解析器核对，冻结同尺寸错合并陷阱 | [真实SKU](assurance/evidence/professional-tire-identity-2026-11-15.md) |
| 5a48c02 | Native桌面宿主真实E2E九项与桌面到Web跨设备三项通过 | [Native宿主](assurance/evidence/native-desktop-host-e2e-2026-11-15.md) |
| c04595f | Android应用与Web双向跨设备九项通过（模拟器） | [移动端跨设备](assurance/evidence/mobile-cross-device-2026-11-16.md) |
| 46f2ffe、b2d6ec5 | WCAG 2.2 AA自动审计两轮共21项通过；修复车库与车型适配的标题层级 | [WCAG](assurance/evidence/wcag-core-flows-2026-11-20.md) |
| dfbe54f | 真机验证冻结写入文档 | [Android](assurance/evidence/android-instrumentation-2026-11-15.md) |
| fbe502b | 修复默认全清单暴露的16项失败：同步迁移033至036的配套断言，登记身份测试模块 | [全清单回归](assurance/evidence/full-manifest-regression-2026-11-28.md) |
| 1bbc171 | 新增仓库`AGENTS.md`与产物卫生规则（2026-11-27，不是本接续序列所作） | [AGENTS.md](../AGENTS.md) |
| 0153cb6 | 记录材料恢复、私有材料禁删清单与首轮默认全清单结果 | [全清单回归](assurance/evidence/full-manifest-regression-2026-11-28.md) |
| 776119f | 修复整生产者截止时间测试竞态；默认全清单在HEAD通过（6047通过、0失败、67跳过） | [全清单回归](assurance/evidence/full-manifest-regression-2026-11-28.md) |
| 1bc6521 | 关闭 6 项 canary 跳过并登记剩余缺口 | [待验与下一步](assurance/evidence/pending-and-next-2026-11-28.md) |
| 7618e5a | 第三轮全量 6048／5／61；5 项失败隔离全通过（负载噪声） | [待验与下一步](assurance/evidence/pending-and-next-2026-11-28.md) |
| c656689 | 15 项产品决策与执行选项决策单 | [决策单](plans/2026-11-28-v1-decision-sheet.md) |

## V1全景记分牌

### 12个模块

| 模块 | 已有实现 | 主要余项 |
| --- | --- | --- |
| 轮胎查询 | 在线优先、筛选、授权回退、13区域目录 | 其余P0来源与地区、长期稳定性 |
| 精确版本 | 代码、GTIN、OE、地区、冲突、Golden、SKU桥及真实Dunlop SKU正例 | 真人Golden复核、错合并指标、更多来源；Dunlop规范原件不可重得，身份用例5项条件跳过 |
| 车型适配 | SU7轴位、个人Garage、官方PDF与SKU桥 | 更多车型、OE及Native真实消费；官方PDF原件已恢复，车型二进制证据测试族在776119f通过 |
| 比较 | SKU、个人保存、混合尺寸、条件和真实选录值 | 精确SKU正例及推荐质量 |
| 测评库 | TestEvent、逐胎尺寸、PDF引用、22条真实成绩及独立PDF合同 | 人工复核、更多真实来源及精确身份 |
| 信息监控 | Worker、差异、三地召回、通知与SSE | 自然长周期、lag及更多差异 |
| CRUD | 来源、规则、偏好、测试、账户、Provider与费用规划 | 全实体、生产权限、BYOK及账单 |
| 证据浏览 | SHA、Parser、引用恢复、许可PDF捕获 | 实际部署、许可治理及对象存储 |
| 个性化 | 关注、偏好、兴趣、个人Garage及保存比较 | 其余共享实体、桌面与移动直连、长期质量（桌面到Web、Android与Web的车库已验） |
| AI研究 | grounding、流式、报告、检索评估及显式成绩选择 | 真实Responses与Embeddings、语义质量 |
| 对外能力 | REST、SSE、SDK、Webhook、API Key、PG角色 | 公网接收端、吞吐、SDK产品化及完整WebSocket |
| 管理后台 | 健康、回滚、隔离、任务、纠错与审计 | 生产IAM、Tenant、RLS及完整发布验收 |

### 10项发布Gate

| Gate | 已有工程证据 | 缺口 |
| --- | --- | --- |
| P0来源provenance 100% | 来源快照、Parser摘要与证据浏览已实现 | 来源与地区覆盖未补齐，未按发布范围取证 |
| 未授权本地回退0次 | 回退授权合同与拒绝路径测试；Web、桌面宿主、Android应用核心流程E2E | 全平台核心流程未全覆盖 |
| Golden SKU错合并0次 | 真实Dunlop双SKU案例经生产解析器核对（agent转录） | 真人Golden为0；错合并指标没有代表性样本 |
| AI事实回答引用覆盖100% | grounding、流式与报告用合成Provider验证 | 真实模型调用为0，语义质量未验 |
| 高危AuthZ／SSRF漏洞0 | PG运行角色、越权SQL拒绝、SSRF防护等专项测试 | 没有完整安全验收和生产权限验证 |
| P0／P1未处理故障0 | 默认全清单在 776119f 上通过：214 个文件、6114 项，6047 通过、0 失败、67 跳过 | 开放风险未逐项关闭；材料缺失导致的 67 项条件跳过仍待外部条件 |
| WCAG 2.2 AA核心流程 | 自动审计21项通过 | 读屏与全部交互状态的人工核对 |
| 六类目标平台核心E2E | Windows桌面宿主、Web、Android（模拟器）通过 | macOS、Linux、iOS没有硬件；真机经用户裁定冻结 |
| Adapter健康及回滚 | 健康检查、bundle验证与回滚入口已实现 | 全部P0来源与长期运行 |
| 数据库／Parser版本回退 | 迁移前进与回滚测试、bundle版本回退 | 实际部署切换与完整发布包回退 |

### 13项SLO

13项SLO为结构化查询P95≤300ms、设备本地检索P95≤200ms、输入反馈≤100ms、移动网络LCP≤2.5s、Adapter自身开销≤300ms、live query P95≤3s、按源策略5至10秒超时、通知lag≤5分钟、可用性99.9%、RPO≤15分钟、RTO≤60分钟、未授权回退0次、Golden错合并0次。生产级达标证据均未建立，各阶段验收中的专项结果不构成SLO达标声明。

### 15项产品决策（2026-11-28 已裁定）

用户已确认全部按下列“规格建议”采纳，执行口径见[决策单](plans/2026-11-28-v1-decision-sheet.md)。首发地区仍可先落 EU／UK＋US，中国区待合规评估后加入并在验收中注明；其余按表执行。

| 待确认项 | 规格建议 |
| --- | --- |
| 产品首批轮胎范围 | 先乘用车与SUV，商用与摩托后续 |
| 首发地区 | 中国、EU／UK、US |
| 本地知识库定义 | 服务端自有证据库加可选设备Offline Pack |
| 完全单机运行 | 未指定，建议作为企业或高级模式 |
| Offline Pack大小 | 默认仅Garage、Watchlist与最近证据 |
| 用户体系 | 个人账户优先，预留团队Tenant |
| 是否保存VIN | 默认不保存 |
| AI付费方式 | 平台额度与BYOK都支持 |
| 中国区AI Provider | 未指定 |
| 是否做价格与库存监控 | 建议P2 |
| 是否购买专业测试数据授权 | 未指定 |
| Windows 10长期支持期 | 建议兼容并明确EOL风险 |
| Native分发方式 | App Store、Play、签名的DMG、MSIX为主 |
| 目标用户量与SLA | 按小型正式SaaS设计，99.9%为后期目标 |
| 是否要求企业私有部署 | 架构保持可自托管，MVP不做完整安装产品 |

## 长期有效的流程规则

1. **全量通过只能来自默认清单。** 显式`--targets`子集只作快速反馈，不得作为全量通过声明的依据；显式子集曾让16项潜伏失败多轮未被发现。
2. **证据即跑即归档。** 每批运行结束立刻把通过数、失败数、跳过数、输入数和`result.json`摘要写进验收文档，然后删除槽目录。会话结束时仍在运行的批，结果按未归档处理。
3. **改迁移、来源清单或监控队列时同步配套断言。** 登记表见[全清单回归验收](assurance/evidence/full-manifest-regression-2026-11-28.md)。
4. **解析器预算包含排队、bundle 拷贝和子进程启动。** 机器正常响应时可并行工作。时序类失败取原始日志并做隔离复跑，保留整轮真实结果。
5. **QA工装放进仓库。** 需要反复使用的验收工装应放在`scripts/`下并参数化路径；放在`.artifacts`的工装会随清理丢失。
6. **私有原件缺失时先报告再处理。** 不要为了让测试通过而放宽对原件的硬性要求，也不要在没有原件的情况下声明相关验收通过。

## 风险与债务登记

| 编号 | 事项 | 级别 | 处理方向 |
| --- | --- | --- | --- |
| R1 | 已关闭（2026-11-28）：默认全清单在 776119f 上通过（6047／0／67） | — | 归档见[全清单回归](assurance/evidence/full-manifest-regression-2026-11-28.md) |
| R2 | 部分关闭：三份 PDF 已逐字节恢复；Dunlop 规范原件与 R74 两份 JSON 回执不可恢复 | 高 | 相关用例保持条件跳过；不得声明专业 Golden 或身份验收通过 |
| R3 | 已关闭（2026-11-28）：用户裁定沿用`.artifacts`冻结路径并登记禁删清单，仓库外不留第二份备份 | — | 见[AGENTS.md](../AGENTS.md) |
| R4 | Native宿主、跨设备与WCAG三套QA工装只存在于已清空的目录 | 中 | 固化为仓库脚本并重新验证 |
| R5 | 真人Golden为0；Dunlop身份正例只有agent转录且原件不可重得 | 高 | 外部复核 |
| R6 | 已关闭（2026-11-28）：15 项产品决策按规格建议采纳 | — | 见[决策单](plans/2026-11-28-v1-decision-sheet.md) |
| R7 | WCAG读屏与全部交互状态的人工核对未做 | 中 | 人工核对 |
| R8 | 解析器8秒墙钟对负载敏感，Windows文件打开延迟的根因未归因 | 中 | 串行纪律，根因待查 |
| R9 | 仓库内既有的个人环境信息：README构建命令、`device-sync48`夹具清单和部分历史交接卡含绝对路径 | 低 | 改为占位符或环境变量 |
| R10 | 仓库根的一次性日志（`chrome-headless-shell.*.log`、`debug.log`），归属不明 | 低 | 交用户判断 |

## 环境重建与复跑要点

`.artifacts`清空后，API虚拟环境、parser bundle缓存、Web生产构建、桌面Rust构建目录和Android APK输出仍在磁盘上，但前端或原生代码有改动后都要重建。Gradle发行包缓存已清空，种子化做法见[Android验收](assurance/evidence/android-instrumentation-2026-11-15.md)。

受管回归在仓库根目录运行，使用新的短槽名（Windows 路径长度上限）并固定输入：

```powershell
apps/api/.venv/Scripts/python.exe -X utf8 -B scripts/run_api_worker_regression.py --phase run --output-root .artifacts/<短槽名>
```

默认清单约需3.5小时。真实材料相关的验收需要先恢复原件，观察目录必须以`r76-`开头并位于`.artifacts/`下，通过`--actual-dir`显式指定。

Native宿主E2E、跨设备E2E和WCAG审计的工装已丢失，需要按[Native宿主](assurance/evidence/native-desktop-host-e2e-2026-11-15.md)、[移动端跨设备](assurance/evidence/mobile-cross-device-2026-11-16.md)和[WCAG](assurance/evidence/wcag-core-flows-2026-11-20.md)三份验收中记录的链路重建。共同的注意事项：fixture API启动前先确认端口空闲；Web生产构建的API代理默认指向本机8000端口；Android应用经`adb reverse`连接本机调试通道；驱动React页面时不要缓存DOM节点。

## 私有资料与重放

| 材料 | 冻结摘要位置 | 能否重新取得 | 影响 |
| --- | --- | --- | --- |
| 官方车型PDF原件 | `test_vehicle_pdf_runtime.py`与`test_vehicle_raw.py`内的字节数和SHA-256 | 静态文件，可经正常HTTPS重新取得；2026-11-28已恢复并核对摘要 | 已恢复；车型二进制证据族在776119f通过 |
| R74 PDF原件 | [冻结manifest](../packages/domain-types/fixtures/professional-test-bridge-v1/manifest.json) | 静态文件；2026-11-28已恢复并核对摘要 | 已恢复；完整7案例观察器可用 |
| R74两份JSON回执 | 同上 | 历史工具回执，字节级不可再生；当前缺失 | 观察器可运行，但外部引用核验保持未验 |
| 2017年论文原件 | [字面量](../packages/domain-types/fixtures/professional-test-pdf-v1/real-crr2017-original-measurements.json)与数据README | 静态文件；2026-11-28已恢复并核对摘要 | 真实HTTP用例已执行并通过 |
| Dunlop规范原件 | [字面量](../packages/domain-types/fixtures/professional-tire-source-v1/real-dunlop-sportmaxx-rt2-identity.json)与[README](../packages/domain-types/fixtures/professional-tire-source-v1/README.md) | 页面已变（现640,633 B对冻结520,023 B），不可按字节重得 | 身份用例6项中5项条件跳过 |
| 品牌适配器金丝雀捕获、Pirelli研究捕获、Round 38备份 | 各测试内的路径约定 | 未逐项确认 | 条件跳过 |

材料缺失时对应用例多数条件跳过，摘要不符时失败；官方车型PDF原件在采用路径上缺失即失败或报错。

## 2026-11-28 待执行事项快照

1. 洁净全量复跑使用新槽和固定测试输入。历史预期为 6053 通过、0 失败、61 跳过，后续回执见当前接手入口。
2. 按“先 WCAG、再 Native／跨设备”固化三套 QA 工装并重新验证。
3. 12 模块余项与 Toyo HL（领域级尺寸支持）排期。
4. 外部条件：真实 OpenAI Responses 与 EPREL 凭据、macOS／Linux／iOS 硬件、生产部署、长周期监控、真人 Golden、WCAG 人工项。
5. 历史裁定：私有原件无备份按重新获取、私有材料沿用 `.artifacts` 冻结路径并登记禁删、15 项产品决策按建议采纳；长周期监控方式与真机解冻仍待外部条件。

## 接手后的顺序

1. 用上方命令核对仓库与远端，阅读本卡、原始规格、决策单、全清单验收与待验登记。
2. 按当前接手入口核对 R8 的源码、材料、默认全量和 SU7 回执。新的全量批使用默认清单，归档回执后删除本轮槽目录。
3. 按真人 Golden 复核包推进独立复核和首发来源许可，并复用已经固化的 WCAG、Windows 与 Web、Android 模拟器与 Web 工装。
4. 按发布验收表补正式平台、长周期监控、部署权限、恢复与 SLO。OpenAI 和 EPREL 凭据可用后补真实调用。
5. 依照当前接手入口的证据记录推进仍可独立完成的模块工作。
6. 原件再次缺失时先报告并按冻结摘要恢复，不要放宽断言或改动受保护路径。

## 可复制接手提示词

```text
接手胎迹 V1，直接开始，不需要用户再发开始指令。

先读 docs/AGENT-HANDOFF-CURRENT.md、docs/assurance/v1-release-status.md、docs/assurance/evidence/v1-local-candidate-2026-11-29.md、docs/assurance/evidence/v1-human-golden-review-2026-11-29.md、docs/assurance/evidence/full-manifest-regression-2026-11-28.md、决策单与原始规格。再用交接卡里的命令核对 HEAD、origin/main 和工作区。

R8 本机候选已通过。Git 基线 1f737b6 与 R8 ZIP 中的 57 项覆盖文件共同构成候选。默认清单 6072 通过、0 失败、61 条件跳过、0 未完成，同版本 SU7 浏览器流程 8／8。R6、R7 及初始 PDF 失败保留原回执。首批真实 Golden 已登记 6 组，真人复核仍为 0／6。已采纳的 15 项产品决策继续适用。

先核对当前接手入口的全量验收。需要采集新全量证据时使用默认清单（约 3.3 小时）：
apps/api/.venv/Scripts/python.exe -X utf8 -B scripts/run_api_worker_regression.py --phase run --output-root .artifacts/<短槽名>
按验收页记录通过、失败、跳过、未完成和 result.json 摘要，再删除自产槽目录。全量证据来自默认清单。
接续独立真人复核、首发来源许可及正式发布取证。Toyo HL 已有专项回执。后续客户端变更先验 WCAG，再验原生端与跨设备流程。

硬约束：未经用户当次明确允许只用模拟器，不做真机操作（当前连接的物理设备不要安装或操作）；新分支、worktree、代理须当次授权；PowerShell 用 7；真实 AI 用 OpenAI Responses API，EPREL 无 Key 时推进独立工作；产物卫生按 AGENTS.md，只删自己产生的目录，交付写产物一行；推送前审查 origin/main..HEAD；个人路径、设备序列号和账号不写进仓库文件。.artifacts 禁删清单见 AGENTS.md，canary 与 pirelli 捕获清理后相关用例会回到条件跳过。

交付时说明实际验证、失败和待验范围。
```
