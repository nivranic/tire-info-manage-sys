# 默认全清单回归与配套断言同步（2026-11-21 至 2026-11-29）

## 结论

- 2026-11-29 获批在允许硬链接的本机执行环境完成默认清单。`1f737b6` 加召回并发测试修订上，214 个模块、6114 项，6053 通过、0 失败、61 跳过、0 未完成，runner 与 pytest 均退出 0。六项可用 canary 回放全部通过。
- 2026-11-28 晚在 `1f737b6` 上启动默认全清单。第 4102 项 setup 后停止推进，单项隔离运行重现停滞。终止前 4101 项完成 teardown，进度记录为 3378 通过、659 失败、64 跳过，另有 2013 项未完成，未生成最终回执。详情见文末。
- 2026-11-28 原件恢复后，默认全清单在 HEAD `776119f` 上通过：214 个文件、6114 项，6047 通过、0 失败、67 跳过，runner 与 pytest 退出码均为 0。`af23156` 上的首轮复跑有 1 项测试竞态失败，修复后第二轮通过；两轮细节见文末。
- 受管runner的默认清单是214个文件、6114项。2026-11-21首次完整运行，暴露16项潜伏失败，根因是迁移033至036落地时配套断言没有同步，已在fbe502b修复。
- 修复后的整体通过没有归档证据。2026-11-21修复后的11个单文件复验槽全部通过，随后的全清单重跑结果在归档前丢失。
- 2026-11-28在HEAD（1bbc171）上复验其中12个文件：11个通过。`test_vehicle_binary_review_boundary.py`有22项失败，原因是`.artifacts`被清空后官方车型PDF原件缺失，与fbe502b的断言修复无关。默认全清单在HEAD上因此不通过。
- 官方车型PDF原件恢复之前拿不到默认全清单的通过结果，也不得用显式子集代替。
- 对依赖该原件的13个模块做直接pytest诊断：421项中176通过、98失败、122错误、25跳过。失败与错误全部是采用路径拿不到原件的连带结果，不是代码回归；其中2个模块不受影响，1个模块有25项条件跳过。

## 范围与方法

回归入口是 `scripts/run_api_worker_regression.py`。不带 `--targets` 时运行默认清单 `TEST_MODULES`。`--targets` 指定的子集用于快速反馈。受管批使用新的槽和固定测试输入，机器正常响应时可以并行其他工作。每个槽带 `result.json`，其中 `execution.outcomes` 给出通过、失败、跳过和未完成数。受管批的 JUnit 失败文本由 runner 抑制，失败原因从目标文件的直接 pytest 诊断取得。

2026-11-28的复验在`.artifacts`已被清空的环境上进行：运行前磁盘上只有本次自建的槽目录，没有任何历史私有原件。

## 2026-11-21 默认清单首次运行

| 项目 | 观察值 |
| --- | --- |
| 清单文件数 | 214 |
| 收集项 | 6114 |
| 通过／失败／跳过／未完成 | 6036／16／62／0 |
| runner退出码／pytest退出码 | 3／1 |
| 自检 | all_passed为True |
| 源输入数 | 872 |
| 用时 | 约3小时15分 |

以上是当时的会话观察。槽目录已随`.artifacts`清空丢失，没有归档回执，16项失败没有留下逐文件的计数记录。

62项跳过当时没有逐项归因，只抽样确认了两类：品牌适配器金丝雀缺独立的实时捕获，身份迁移缺显式只读的Round 38备份。此前"62项跳过均为设计内条件跳过"的说法超出证据，在此更正。

## 根因：迁移033至036的配套断言没有同步

四次迁移都先于测试期望落地：

- 033（`source_text_index`）新增`source_text_chunks`、`source_text_indexes`。
- 034（`document_text_index`）新增`document_text_chunks`、`document_text_indexes`、`document_text_pages`。
- 035（`text_embedding_authorizations`）新增`text_embedding_authorizations`。
- 036（`session_data_ownership`）给`local_sessions`增加`owner_user_id`、`anonymous_claimable`两列和`ix_local_sessions_owner_user_id`索引，并改变会话语义：登录与登出轮换会话，`session_is_active`要求`owner_user_id in (None, user_id)`，登录在写入前先取摄入锁。

滞后的断言分七类：

1. **迁移族差集断言。** `test_legacy024_isolation.py`冻结了到各版本为止的版本与表集合；`test_query_fallback_migration49.py`、`test_interest_applicability_review.py`（017）和`test_interest_governance_review.py`（018）断言迁移前后的表集合差集等于指定表。
2. **FTS5虚表及影子表。** 迁移创建的`source_text_fts`、`document_text_fts`及其`_data`、`_content`、`_docsize`、`_config`、`_idx`影子表只由迁移产生，测试基线没有登记。
3. **来源目录。** 重解析目录的来源适配器增至17个，`test_reparse.py`和`test_recall_parser_releases.py`仍断言旧数量。
4. **监控队列。** Worker周期的`worker.cycle`跨度由4个增至5个（新增SAMR队列），`apps/worker/test_telemetry_monitor.py`仍断言4个。
5. **会话语义。** `test_safety_gate_query_ownership.py`在同一会话里注册管理员后再消费一次性同意，登录轮换会话后后者落到了新会话；`test_api_key_inventory_review.py`假设未登录的原始`user_id`可以重绑API Key；`test_vehicle_binary_review_boundary.py`假设重绑与登出不轮换会话，并在嵌套HTTP调用里切换会话。
6. **运行角色。** `local_sessions`新增两列后，`test_external_fact_governance_cli.py`里的GRANT文本与`postgres_runtime_roles.UPDATE_COLUMNS`不一致。
7. **测试文件登记。** `test_professional_tire_identity.py`没有登记到runner的`TEST_MODULES`，显式指定会被`explicit_module_manifest_drift`拒绝。

`tests/version_registry.py`的`EXPECTED_SCHEMA_VERSIONS`当时已包含36个版本，这一处没有滞后。

同类问题在仓库历史上出现过一次：`version_registry.py`的说明记录了第57次迁移时断言分散在9个文件、造成61项失败中的整个迁移族。这是第二次。

## 修复（fbe502b，13个文件，+100／−31）

| 文件 | 修改 |
| --- | --- |
| `tests/test_legacy024_isolation.py` | 新增`VERSION_033`至`VERSION_036`与`TABLES_033`至`TABLES_035`；扩展`CURRENT_TAIL_TABLES`与`TAIL_VERSIONS`；`schema_objects`排除`local_sessions`的建表语句和拥有者索引，并逐表断言`local_sessions`末两列的名称与类型 |
| `tests/historical_migration_support.py` | 新增`FTS_TABLES`（两个虚表加各自的五个影子表） |
| `tests/test_query_fallback_migration49.py` | 差集断言改为指定表加`FTS_TABLES` |
| `tests/test_interest_applicability_review.py`、`tests/test_interest_governance_review.py` | 同上，并改为引用`FTS_TABLES` |
| `tests/test_reparse.py` | 目录断言改为17个，并断言精确的17来源集合 |
| `tests/test_recall_parser_releases.py` | 目录数量10改17 |
| `apps/worker/test_telemetry_monitor.py` | `worker.cycle`跨度数量4改5 |
| `tests/test_safety_gate_query_ownership.py` | 去掉消费一次性同意之前的`register_admin`，保持在同一会话内 |
| `tests/test_api_key_inventory_review.py` | 原始`user_id`重绑的两处读取改为断言401与`api_key_login_required` |
| `tests/test_vehicle_binary_review_boundary.py` | 重绑用例断言cookie已轮换；`test_locked_actor_is_refreshed_after_early_dependency`改用ORM会话行编辑应用重绑与登出，不再嵌套HTTP；审计冻结用例改用`login_started`事件，断言原会话`user_id is None`且`owner_user_id`等于预期账户 |
| `tests/test_external_fact_governance_cli.py` | GRANT文本加入`local_sessions`的可更新列 |
| `scripts/run_api_worker_regression.py` | `TEST_MODULES`登记`test_professional_tire_identity.py` |

修改的都是测试期望，产品代码没有改动：迁移033至036的行为是既定合同，滞后的断言描述的是旧快照。

## 验证历史

| 时间 | 运行 | 结果 | 证据状态 |
| --- | --- | --- | --- |
| 2026-11-21 | 默认清单首次运行 | 6036通过、16失败、62跳过 | 会话观察，槽目录已丢失 |
| 2026-11-21 | 修复后11个文件各自单独成槽 | 11个槽全部通过，退出码均为0 | 会话观察，槽目录已丢失 |
| 2026-11-21 | 修复后默认清单重跑 | 结果在归档前丢失 | 无 |
| 2026-11-28 | HEAD上12个文件各自单独成槽 | 11个通过，1个因原件缺失失败 | 见下表，`result.json`摘要已归档，槽目录随后删除 |

## 2026-11-28 受管复验（HEAD 1bbc171）

12个文件按顺序各自单独成槽运行，槽名`fvr-x01`至`fvr-x12`。源输入数均为872。

| 槽 | 文件 | 通过 | 退出码 | 收集项 | 通过／失败／跳过／未完成 | result.json SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | test_legacy024_isolation.py | True | 0 | 3 | 3／0／0／0 | e338cd93277741126b71bf783399e50565e68fe0cef4102c48b8a82348e5641a |
| 2 | test_query_fallback_migration49.py | True | 0 | 3 | 3／0／0／0 | 8da856c461e4a0ebe23d908316bebf68a6327fb188299383a30788578c2e2138 |
| 3 | test_interest_applicability_review.py | True | 0 | 27 | 27／0／0／0 | 59a31b95e79f11533fbfb7ffb223231a6e90d458d44fa66381720911d70dbe66 |
| 4 | test_interest_governance_review.py | True | 0 | 20 | 20／0／0／0 | cb1aeacfb03646c7e612afcf1d49992a5c1ee6ca82e85ff301c1c00adecfa979 |
| 5 | test_reparse.py | True | 0 | 34 | 34／0／0／0 | 74817289f7cd2181a96fd0fc0df4a96384893cfee60cc13c980078e4fc50b114 |
| 6 | test_recall_parser_releases.py | True | 0 | 16 | 16／0／0／0 | 91a7ec89714b4152feefc132490892f2e33f4b253b0c6ff8a8eb26269e261dce |
| 7 | test_safety_gate_query_ownership.py | True | 0 | 6 | 6／0／0／0 | ac5cc067b196ea32c6f3b9839ce875cedae2ced11140dd65cd1e1e18b8c53ba8 |
| 8 | test_external_fact_governance_cli.py | True | 0 | 21 | 21／0／0／0 | bbdc531ca06eb83da321c41edcc937f49e61cd614cb583cba542a420136977e8 |
| 9 | test_api_key_inventory_review.py | True | 0 | 72 | 72／0／0／0 | ca8490a0e61883f8dc1565cce580725894471de55429f5c107364f2fbfd58a58 |
| 10 | test_vehicle_binary_review_boundary.py | False | 3 | 25 | 3／22／0／0 | 6e4df6effa6abd2146e31b35a9af7a61832365408f0434ee77f1b102dc2b704c |
| 11 | test_telemetry_monitor.py | True | 0 | 20 | 20／0／0／0 | a0bc7c153d7c63c146fdb90f505e65affb3cca75cd1da6aa7fa135792c97243a |
| 12 | test_professional_tire_identity.py | True | 0 | 6 | 1／0／5／0 | 071f593c68b1ece1b5c3193b3afe2ed4bda694f83d6dcf307f7d7814d14b8a42 |

`historical_migration_support.py`没有独立用例，由引用它的第1至4个槽覆盖。

## 失败与跳过的归因

**第10槽的22项失败。** 直接pytest诊断给出的原始证据是`tests/test_vehicle_binary_approval.py:55`处的`assert 'source_unavailable' == 'live'`。调用链是`test_vehicle_binary_review_boundary.py`的`loss()`先调用`adopt()`，后者向`/v1/vehicles/{id}/live-fitments`提交官方PDF；`test_vehicle_pdf_runtime.py`的`reviewed_pdf`夹具断言冻结路径上的原件必须存在。原件位于`.artifacts`下，随目录清空消失，于是采用结果变为`source_unavailable`。

同一文件在2026-11-21的原件仍在时通过，所以这22项与fbe502b的断言修复无关。处理方向是恢复原件，不是放宽夹具。

**第12槽的5项跳过。** `test_professional_tire_identity.py`在Dunlop规范原件不存在时条件跳过，该原件同样只存在于`.artifacts`。2026-11-21为6项全部执行。

## `.artifacts`清空对默认清单的影响

| 依赖类型 | 模块 | 缺失时的行为 |
| --- | --- | --- |
| 官方车型PDF原件 | `test_vehicle_pdf_runtime.py`与`test_vehicle_raw.py`定义冻结路径；沿import链共13个默认清单模块可达 | 采用路径上硬性断言，失败或错误；`test_vehicle_raw.py`自身条件跳过 |
| 品牌适配器金丝雀捕获、Pirelli研究捕获、Round 38只读备份 | `test_brand_adapters`、`test_pirelli`、`test_identity_migration` | 条件跳过 |
| 测试自建的草稿目录 | `test_external_fact_governance`、`test_external_tire_fact_reader`、`test_legacy024_isolation`、`test_parser_tree`、`test_query_ownership` | 不受影响，运行时自建 |

可达只说明模块引用了定义原件路径的模块，实际影响见下节。

## 闭包诊断（2026-11-28，直接pytest）

目的是量化原件缺失对默认清单的影响。做法是对上述13个模块做一次直接pytest运行，不经runner，`--tb=no`，结果取自junit。HEAD为1bbc171，`.artifacts`下没有历史原件，运行期间机器不是严格独占。用时41分21秒，pytest退出码1。junit文件的SHA-256为`95d1750cfba828324365e1bb0a7845ae984e54ea2a293685acacbbce5ee804d7`，文件本身在归档后删除。

| 模块 | 用例数 | 通过 | 失败 | 错误 | 跳过 |
| --- | --- | --- | --- | --- | --- |
| test_ai_gemini_provider | 58 | 58 | 0 | 0 | 0 |
| test_vehicle_binary_approval | 29 | 1 | 28 | 0 | 0 |
| test_vehicle_binary_captures | 61 | 61 | 0 | 0 | 0 |
| test_vehicle_binary_consumers | 37 | 1 | 5 | 31 | 0 |
| test_vehicle_binary_dispatch | 35 | 0 | 0 | 35 | 0 |
| test_vehicle_binary_garage_offline | 18 | 2 | 0 | 16 | 0 |
| test_vehicle_binary_ingestion | 21 | 0 | 21 | 0 | 0 |
| test_vehicle_binary_knowledge | 29 | 0 | 0 | 29 | 0 |
| test_vehicle_binary_reparse | 21 | 4 | 17 | 0 | 0 |
| test_vehicle_binary_review_boundary | 25 | 3 | 22 | 0 | 0 |
| test_vehicle_pdf_runtime | 17 | 13 | 4 | 0 | 0 |
| test_vehicle_raw | 52 | 27 | 0 | 0 | 25 |
| test_vehicle_raw_v2 | 18 | 6 | 1 | 11 | 0 |
| 合计 | 421 | 176 | 98 | 122 | 25 |

13个模块里2个不受影响，1个只有条件跳过，10个出现失败或错误。各项的直接原因：

| 结果 | 数量 | 所在模块 | 直接原因 |
| --- | --- | --- | --- |
| 错误 | 87 | consumers、garage_offline、knowledge、raw_v2 | 夹具在采用后断言数据状态为live，实际为`source_unavailable` |
| 错误 | 35 | dispatch | `dispatch_ctx`夹具在采用后读取`accepted['provenance'][0]`；来源不可用时provenance为空，抛`IndexError` |
| 失败 | 66 | approval、consumers、ingestion、review_boundary、raw_v2 | 测试体内断言数据状态为live，实际为`source_unavailable` |
| 失败 | 16 | reparse | `original()`按采用的`query_id`查`RawCapture`；没有捕获记录，抛`AttributeError` |
| 失败 | 9 | approval（1）、ingestion（8） | 期望schema变更、完整性或质量隔离类结果，实际得到`vehicle_source_fetch_failed` |
| 失败 | 5 | pdf_runtime（4）、reparse（1） | `reviewed_pdf`夹具断言原件必须存在：`reviewed historical S2 PDF is required for this integration gate` |
| 失败 | 1 | ingestion | 期望通知失败时回滚采用并抛出`RuntimeError`；采用没有发生，异常未出现 |
| 失败 | 1 | ingestion | 记录执行时`raw`为`None`，抛`TypeError` |
| 跳过 | 25 | raw | 原件缺失时条件跳过：`reviewed historical S2 PDF is not included in a public clone` |

`IndexError`与`AttributeError`两类各取一个用例单独重跑，仍然复现，说明不是批量运行的顺序依赖。2026-11-21原件仍在时，整个默认清单只有16项失败，所以这一族当前的220项失败与错误来自原件缺失，处理方向是恢复原件。

除上表以外，默认清单里其余模块是否引用已清空的`.artifacts`内容没有逐一运行确认；第1至9、11槽之外202个文件的当前状态未测。

## 配套断言登记表

改动左列所述的对象时，必须同步右列的断言。

| 改动 | 必须同步的断言 | 位置 |
| --- | --- | --- |
| 新增迁移（版本号） | `EXPECTED_SCHEMA_VERSIONS`追加版本；各迁移测试里"到某版本为止"的子集 | `tests/version_registry.py`及各迁移测试 |
| 新增迁移（新表） | `VERSION_NNN`、`TABLES_NNN`、`CURRENT_TAIL_TABLES`、`TAIL_VERSIONS` | `tests/test_legacy024_isolation.py` |
| 新增迁移（新表） | 迁移前后表集合的差集断言 | `tests/test_query_fallback_migration49.py`、`tests/test_interest_applicability_review.py`、`tests/test_interest_governance_review.py` |
| 新列或新索引 | `schema_objects`的排除项与逐表分支（列序与类型） | `tests/test_legacy024_isolation.py` |
| 运行角色可更新列 | `UPDATE_COLUMNS`与GRANT文本 | `tire_api/postgres_runtime_roles.py`、`tests/test_external_fact_governance_cli.py` |
| 迁移创建的FTS5虚表 | `FTS_TABLES`（虚表加五个影子表） | `tests/historical_migration_support.py` |
| 新增来源适配器或解析器 | 目录数量与精确来源集合（现为17） | `tests/test_reparse.py`、`tests/test_recall_parser_releases.py` |
| 新增监控队列 | `worker.cycle`跨度数量（现为5） | `apps/worker/test_telemetry_monitor.py` |
| 登录、登出与会话归属语义 | 一次性同意的会话内复用、API Key重绑的拒绝与轮换、审计冻结的会话归属 | `tests/test_safety_gate_query_ownership.py`、`tests/test_api_key_inventory_review.py`、`tests/test_vehicle_binary_review_boundary.py` |
| 新增after_create守卫 | `_TRIGGER_CONTRACT`与各里程碑调用点 | `tests/historical_migration_support.py` |
| 新增测试文件 | `TEST_MODULES`登记 | `scripts/run_api_worker_regression.py` |

## 未验证范围

- 默认全清单在HEAD上的完整结果没有取得。当前已知车型二进制证据族有220项失败或错误、25项跳过；其余201个文件里，只有上表12个在HEAD上单独复验过，另外189个在修复后没有运行记录。
- 闭包诊断是直接pytest而不是受管运行，只用于归因，不能作为受管结果引用。
- 2026-11-28受管批期间，机器上有用户另一个项目的Python进程在运行，不是严格独占。12个槽里没有出现解析器预算型失败，但其余202个文件在同样负载下的表现未测。
- 2026-11-21两次运行只有会话观察，没有归档回执。

## 流程规则

全量通过只能来自默认清单；证据即跑即归档；私有原件缺失时先报告再处理。规则正文见[全局交接卡](../../AGENT-HANDOFF-2026-11-28-GLOBAL.md)。

## 2026-11-28 原件恢复后的默认全清单复跑（HEAD af23156）

### 裁定与材料

- 用户裁定：`.artifacts` 清空前没有备份，私有原件按重新获取处理；私有材料继续放在 `.artifacts/<冻结路径>`，在仓库根 `AGENTS.md` 登记禁删清单，仓库外不再保留第二份备份。
- 按冻结摘要重新抓取并逐字节核对，全部与测试内字面量一致：

| 材料 | 字节数 | SHA-256 | 结果 |
| --- | ---: | --- | --- |
| 官方车型 PDF | 3,240,150 | `0ab998099f84760224071ba9fbefee9c61650d44b994fc82979bed76e086c60f` | 已放入 `.artifacts/r81-source-and-regression-1e21a0bd37e447c39c7b934ead5a299f/xiaomi-first-generation-2.pdf` |
| R74 论文 PDF | 3,302,848 | `33471a0b0d0a8c2f172b61b034a8300c65e3ff2372c79782562048133606f635` | 已放入 `.artifacts/r74-live-c726bf6f944a4e6fb094e7ec79188e23/review-original.pdf` |
| 2017 论文 PDF | 2,413,872 | `85d6850a21e912d345b9eda8b9ce18564a76a020ed2e4c2a201a15a9bd616a91` | 运行结束后放入 `.artifacts/real-crr2017-20261115-r6/original.pdf` |

- Dunlop 规范页现抓 640,633 字节，与冻结的 520,023 字节不符，页面内容已变，**不可按字节重得**。
- R74 的 `capture-response.json` 与 `findings.json` 是历史捕获工具的执行回执，字节级不可再生；本次运行没有伪造替代文件。
- 运行开始时 `.artifacts` 下只有上述两份 PDF 与本次槽目录，没有其他历史材料。

### 命令与完整性

```powershell
apps/api/.venv/Scripts/python.exe -X utf8 -B scripts/run_api_worker_regression.py --phase run --output-root .artifacts/fm-1128a
```

HEAD 为 `af23156`，工作区干净；槽名 `fm-1128a`；开始 2026-11-28 09:21:41，结束 11:55:36，用时约 2 小时 34 分。运行期间没有改动仓库文件，`source-before.json` 与 `source-after.json` 的 872 项输入一致（`sources_stable=True`）。

| 项目 | 观察值 |
| --- | --- |
| 清单模块数 | 214 |
| 收集项 | 6114 |
| 通过／失败／跳过／未完成 | 6045／1／68／0 |
| runner 退出码／pytest 退出码 | 3／1 |
| `passed` | false |
| 自检 | 15/15 通过 |
| 源输入数／守卫拒绝（非自检） | 872／0 |
| 正常数据库启动／真实 Provider 调用 | false／0 |
| `result.json` | 52,598 B，SHA-256 `59f56240f83541d757d4261fa0717348acd75d76c32acd5b21144a8b2a46098a` |

### 唯一失败：测试自身的截止时间竞态

- 用例：`apps/api/tests/test_ai_stream_execution.py::test_whole_producer_deadline_closes_network_and_preserves_unknown_usage`（清单序号 542）。
- 失败位置是该文件第 151 行 `assert provider.closed == 1 and store.finishes[0]['state'] == 'outcome_unknown'`，调用阶段耗时 0.0034 秒。
- 单独运行 10 次：7 次通过、3 次失败。
- 机制：用例把 `ai_streaming.PRODUCER_SECONDS` 调成 0.03 秒，而 `_run` 先用 `asyncio.to_thread` 完成 `start_execution` 声明，再进入 provider。线程跳转偶尔超过 30 毫秒，截止时间在 provider 之前触发，`provider.closed` 保持 0。仓库外探针在 0.03 秒预算下复现 `provider_calls=0`，预算 0.1 秒及以上每次都进入 provider。
- 结论：这是**测试预算过小造成的竞态**，不是产品回归；产品在截止时间先于网络建立时记录 `outcome_unknown` 的行为本身正确。修复只调整该用例的时间预算并保留原断言，不修改产品代码；修复后另行复跑并归档。

### 跳过归因（68 项）

| 数量 | 原因 |
| ---: | --- |
| 34 | 未设置 `R76_REVIEW_ACTUAL_DIR`，专业 Golden 复核只接受显式私有 HTTP 实际目录 |
| 20 | 未显式提供私有 HTTP actual 目录 |
| 5 | 品牌适配器独立实时捕获缺失 |
| 2 | Pirelli 独立实时捕获缺失 |
| 1 | Round 38 只读备份缺失 |
| 1 | 2017 论文原件在本次运行开始时尚未落盘（现已恢复） |
| 5 | Dunlop 规范原件不可按字节重得，身份用例条件跳过 |

合计 68 项，与 `result.json` 的 `outcomes.skipped` 一致；这些都是设计内的条件跳过或材料不可重得，不是失败。与 2026-11-21 首次运行的 62 项相比，本次多出的 6 项正好是 Dunlop 5 项与 2017 论文 1 项。

### 与历史基线的关系

- 2026-11-21 首次默认清单为 6036 通过／16 失败／62 跳过，16 项失败已在 fbe502b 修复。
- 本次 16 项旧失败全部通过；唯一失败是上述测试竞态，与 fbe502b 无关。
- 本次仍不能声明"全量通过"：默认清单有 1 项失败。修复该竞态并复跑通过前，相关结论保持未验。

## 2026-11-28 第二轮：修复测试竞态后的默认全清单通过（HEAD 776119f）

### 与首轮的两处差异

- `776119f`：`test_ai_stream_execution.py` 的整生产者截止时间用例把 `PRODUCER_SECONDS` 从 0.03 秒改为 1.0 秒，保留"截止时间关闭网络"的原断言，消除与 `asyncio.to_thread` 声明步骤的竞态。单测 20/20 通过，整模块 7 项通过。
- 2017 论文 PDF 已放入 `.artifacts/real-crr2017-20261115-r6/original.pdf`（2,413,872 B，SHA-256 `85d6850a21e912d345b9eda8b9ce18564a76a020ed2e4c2a201a15a9bd616a91`），原本次跳过的第 3498 项转为执行并通过。
- 其余材料状态与首轮相同；Dunlop 规范原件与 R74 两份 JSON 回执仍不可恢复。

### 命令与完整性

```powershell
apps/api/.venv/Scripts/python.exe -X utf8 -B scripts/run_api_worker_regression.py --phase run --output-root .artifacts/fm-1128b
```

HEAD `776119f`，工作区干净；槽名 `fm-1128b`；开始 2026-11-28 12:08:44，结束 15:28:38，用时约 3 小时 20 分；运行期间未改动仓库文件，872 项源输入前后一致。

| 项目 | 观察值 |
| --- | --- |
| 清单模块数 | 214 |
| 收集项 | 6114 |
| 通过／失败／跳过／未完成 | 6047／0／67／0 |
| runner 退出码／pytest 退出码 | 0／0 |
| `passed` | true |
| 自检 | 15/15 通过 |
| 源输入数／守卫拒绝（非自检） | 872／0 |
| 正常数据库启动／真实 Provider 调用 | false／0 |
| `result.json` | 52,597 B，SHA-256 `3d8790c506bc5edeafbbe367dcf1f40b1092f739e11c4b81257a5b4c84f9a4ee` |

两个关键用例的实际结果：竞态用例以 1.01 秒通过；2017 论文 HTTP 用例以 7.56 秒通过。

### 跳过归因（67 项）

| 数量 | 原因 |
| ---: | --- |
| 34 | 未设置 `R76_REVIEW_ACTUAL_DIR`，专业 Golden 复核只接受显式私有 HTTP 实际目录 |
| 20 | 未显式提供私有 HTTP actual 目录 |
| 5 | 品牌适配器独立实时捕获缺失 |
| 2 | Pirelli 独立实时捕获缺失 |
| 1 | Round 38 只读备份缺失 |
| 5 | Dunlop 规范原件不可按字节重得，身份用例条件跳过 |

与首轮 68 项相比少了 2017 论文 1 项，其余一致。

### 结论与边界

- 这是 2026-11-27 `.artifacts` 清空后第一次在默认清单上取得并归档的整体通过：6047 通过、0 失败、67 跳过，runner 与 pytest 退出码均为 0。
- "通过"只覆盖 API 与 Worker 的默认清单；不包含 Web／桌面／移动构建与 E2E、真实 Provider、EPREL、生产数据库与发布门禁。10 项发布 Gate 仍未取得发布级证据。
- Dunlop 规范原件与 R74 两份 JSON 回执不可恢复，相关用例保持条件跳过或外部核验未验；不得据此声明专业 Golden 或身份验收通过。
- 两轮槽目录均在归档后删除；结果摘要与 `result.json` 摘要值已写入本文。
- 2026-11-28 晚补：用当前官方页面捕获关闭了 6 项 canary 跳过（品牌 4、Pirelli 2），受管复验见[失败与待验登记及下一步建议](pending-and-next-2026-11-28.md)；本文的 67 项跳过仍是 `776119f` 当次全量运行的实测值，新材料下尚未复跑全量。

## 2026-11-28 晚：默认全清单在 NHTSA 召回并发用例停滞（HEAD 1f737b6）

```powershell
apps/api/.venv/Scripts/python.exe -X utf8 -B scripts/run_api_worker_regression.py --phase run --output-root .artifacts/v1r1
```

开始于香港时间 20:31:49。启动时工作区干净，三份冻结 PDF 与六份 canary 捕获均按登记核对字节数和 SHA-256。机器照常运行后台任务；默认清单没有指定子集，也没有指定私有 HTTP actual 目录。

| 项目 | 观察值 |
| --- | --- |
| 默认模块清单／收集项 | 214／6114 |
| 已完成 teardown | 4101 |
| 已完成项的通过／失败／跳过 | 3378／659／64 |
| 未完成 | 2013（1 项只有 setup，2012 项无报告） |
| 失败阶段 | call 627 项，setup 32 项 |
| 自检 | 15/15 通过 |
| 最后记录 | 第 4102 项 `test_recalls.py::test_two_sessions_reject_late_304_after_newer_campaign_adoption` 的 setup 通过，20:31:49 启动后于 21:34:19 写出 |
| 中止 | 21:40 左右，最后一行已超过 5 分钟无变化。启动器会话退出码 1，重定向句柄释放。未取得 Python runner 或 pytest 退出码 |
| `progress.jsonl` | 2,864,432 B，SHA-256 `75cd9da89dc844c14bc77f1cdc9c6a0067b744a074d0792437e9672c01002cc8` |
| `result.json`、`source-after.json`、runner 失败回执 | 未生成，无法核对源输入前后一致性和守卫最终计数 |

进度计数按用例的 setup、call 和 teardown 记录归并，属于中断前的观察。失败涉及多个模块，包括 SAMR／Safety Gate AI 测试、离线更新、原文证据索引和设备 AI。此前全量的五项时序噪声无法解释或归类这批失败，仍需实际失败回执或隔离取证。

| 隔离槽 | 观察值 | 回执 |
| --- | --- | --- |
| `v1d1`，合成 PDF 子进程 `test_actual_child_preserves_pages_and_reaps_resources` | 全量中的第 146 项调用 24.208 秒失败；隔离调用 11.577 秒通过，runner／pytest 退出码 0／0，872 项输入稳定，守卫拒绝 0 | `result.json` 22,402 B，SHA-256 `a670c6354db06bf1df2ac3b97d03c60a93c6d75ed0f58ed053ca000607933889` |
| `v1d2`，第 4102 项召回并发用例 | 收集 1 项，setup 通过；单独运行仍无 call 和 teardown。60 秒后外部启动器仅终止该槽进程，返回 124 | 无 `result.json`。`progress.jsonl` 274 B，SHA-256 `156cad0c43791d43739f757231f9e377fc9491d274f93c89904bc8120664ebef` |

召回用例无期限等待适配器的 `fetched` 信号。首次在线查询若未建立快照，或后台查询提前返回、在发信号前失败，主协程可以一直等待。隔离运行重现了停滞；截至本次回执，触发该路径的实际返回原因还未核实。合成 PDF 用例的单次隔离通过仅证实该个案未重现。

### 停滞触发链及修订验证

同一受管守卫中的合成召回请求返回 HTTP 200、`consent_required`、`recall_source_fetch_failed`。合成探针记录到 `CaptureWriteError(evidence_capture_failed)`，其异常链为 `ObjectStoreError(object_write_failed)` 和 `os.link` 的 `PermissionError`，Windows 错误码 5。runner 本身的守卫拒绝计数为 0。`probe.json` 1,637 B，SHA-256 `e30128f2d57174454888613e0c38933794081a1586e879430f291170984a6f1b`。

在仓库忽略目录用合成字节独立比较，默认 Codex 执行沙箱允许创建、写入并同步临时文件，但拒绝创建硬链接。获批解除该外层限制后，同一操作成功，源与目标字节一致。受管 runner 的守卫仍启用。这一证据说明了召回预置快照缺失的原因，尚未逐项归因此前的 659 条失败。

召回用例现在显式检查初始在线证据，并在带期限的范围内等待适配器信号或后台查询先结束。已有的迟到 304、快照头变更和历史写入断言继续执行。

| 隔离槽 | 验证 | 结果与回执 |
| --- | --- | --- |
| `v1d3` | 外层沙箱内，修订后的召回用例 | 立即报告初始在线前置条件失败，调用 0.098 秒，runner／pytest 退出码 3／1，0／1／0／0。`result.json` 22,303 B，SHA-256 `ac81da34720cb5c2b96f81871e9a40ff11eaac027b5fddd8eec0dbeeb72ea618` |
| `v1d4` | 获批在允许硬链接的环境中运行同一召回用例与合成 PDF 子进程用例 | 2／0／0／0，runner／pytest 退出码 0／0。`result.json` 22,718 B，SHA-256 `ab28f2d3a23ab391cf031deb6e225f47d5a9dedc2b5679da0674e5e5cb3d651b` |

两槽均核对 872 项源输入稳定、守卫拒绝 0、资源关闭。中断的全量槽及控制台槽已清理，共 5,156,975,325 B；六个诊断槽清理 24,027,880 B。

## 2026-11-29 默认全清单通过（HEAD 1f737b6 加召回并发测试修订）

```powershell
apps/api/.venv/Scripts/python.exe -X utf8 -B scripts/run_api_worker_regression.py --phase run --output-root .artifacts/v1r2
```

本机按次批准在允许硬链接的环境执行，受管 runner 的文件、子进程及网络守卫仍启用。机器照常运行后台任务。执行时 `HEAD` 为 `1f737b6`，工作区包含本轮召回并发测试和验收记录修订。测试文件绑定 SHA-256 为 `38a81871f42c2fc1ddd798b47e035eb4d07985467b079bf3545ee47c05653485`。开始于香港时间 2026-11-28 21:46:19，回执完成 2026-11-29 00:46:05，进程退出 00:46:17，用时约 3 小时。

| 项目 | 实测 |
| --- | --- |
| 默认模块／收集／启动 | 214／6114／6114，测试标识唯一 |
| 通过／失败／跳过／未完成 | 6053／0／61／0 |
| 进程／runner／pytest 退出码 | 0／0／0 |
| `passed`／`not_a_full_suite_pass` | `true`／`false` |
| 自检 | 15/15 |
| 源输入／守卫拒绝（非自检）／报告失败 | 872 项前后完全一致／0／0 |
| 资源关闭／只读备份不变 | `true`／`true` |
| 正常数据库启动／真实 Provider 或接收端调用 | `false`／0 |
| `result.json` | 52,588 B，SHA-256 `326193b91ec8e760f04bb5a6ab70257a1d482894607373f7bbfd8fe495e0c82e` |

上一轮停住的第 4102 项在本轮通过，call 耗时 0.197 秒。六项已有捕获的 canary 均通过。61 项跳过中，专业 Golden 的 bindings、checks、review 分别为 10、20、24 项，Dunlop 身份 5 项，Round 38 只读备份 1 项，Toyo A/S 来源 canary 1 项。跳过数按本次进度记录核对；缺失原因见[待验登记](pending-and-next-2026-11-28.md)。

默认清单证据覆盖本次 API／Worker 回归。Web、Native／跨设备、真人 Golden、真实 OpenAI Responses、EPREL、生产发布及长期运行由各自验收记录跟踪。

回执核对与归档后已删除 `v1r2`，并核对目录不存在。本槽已清理 214,053 个文件，共 13,157,562,237 B。

## Toyo HL 后续默认回归与 PDF 隔离复验

当前源码（HEAD `1f737b6` 加工作区的召回测试修订和 Toyo HL 改动）使用受管 runner 的默认清单，在香港时间 05:25:11 完成。Toyo A/S 临时捕获已在专项验收归档后清理。

| 项目 | 实测 |
| --- | --- |
| 模块／收集／启动 | 214／6,128／6,128，测试标识唯一 |
| 通过／失败／跳过／未完成 | **6,065／2／61／0** |
| 进程／runner／pytest 退出码 | 3／3／1 |
| 自检／源输入／守卫拒绝／报告失败 | 15／15；873 项前后一致；0；0 |
| 资源及隔离 | 资源已关闭，只读备份未改变，正常数据库未启动，真实 Provider 或接收端调用 0 |
| `result.json` | 52,593 B，SHA-256 `7d5de700fb3d89830430b3ad3bf3c1aca17f04ee3fdf787b492da9d08a742f42` |

默认回归前段的第 8、9 项在 `test_test_pdf_changes_after_dispatch_reject_answer_and_retain_actual_usage` 的 call 阶段失败，分别耗时 38.894 秒、56.679 秒。对该函数的四种参数另开隔离槽，实测 4 通过、0 失败、0 跳过、0 未完成，runner 和 pytest 均退出 0。873 项输入前后一致，守卫拒绝 0。隔离批 `result.json` 22,582 B，SHA-256 `9783cb6d1b68348ff42c8c1cbe1c391d4c70cf7b2e10b2e6bac046b854224a1a`。隔离批未重现这两项失败，整轮计数以默认回归回执为准。

第 4,116 项召回并发用例通过，call 耗时 0.104 秒。61 项跳过为专业 Golden 54 项、Dunlop 身份 5 项、Round 38 只读备份 1 项、Toyo A/S 临时捕获 1 项。

核对回执摘要后，先解除指向同一槽内部的三处测试 junction，再清理槽内 214,053 个文件，共 13,160,760,750 B。全量槽和隔离诊断槽均已删除。三份恢复的冻结 PDF 仍与登记摘要一致。

## 2026-11-29 V1 本机候选默认回归

基线 `1f737b6e254598330d859fada5c41b5615818e7b` 加 R4 候选工作区输入。香港时间 10:48 启动，15:18:33 结束。输出槽为 `.artifacts/v1f29`。使用仓库默认清单，完整执行 214 个模块。[候选源码与材料](v1-local-candidate-2026-11-29.md#基线与材料)

```powershell
apps/api/.venv/Scripts/python.exe -X utf8 -B scripts/run_api_worker_regression.py --phase run --output-root .artifacts/v1f29
```

| 项目 | 实际结果 |
| --- | --- |
| 默认模块／收集／已启动 | 214／6,129／6,129，测试标识唯一 |
| 通过／失败／跳过／未完成 | **6,005／63／61／0** |
| 阶段 | 准备失败 15，调用失败 48，收尾失败 0。369 项子测试通过 |
| 进程／runner／pytest 出口 | 3／3／1，原始失败判定保留 |
| 输入与资源 | 874 项输入首尾一致，15 项自检通过，非自检守卫拒绝 0，报告失败 0，资源已关闭。只读备份状态一致。正常数据库启动和真实 Provider／接收端调用均为 0 |
| `result.json` | 52,596 B，SHA-256 `71141b802dda3cfb76ec5142f07fb85d1d7c00a78096787ba1eff5ccebcffa07` |
| `source-before.json` 与 `source-after.json` | 均为 155,596 B，SHA-256 `889001cf8a9ebe07ff3b9cdf1d09b92b7549d6c2351b9b8f10b860e74094d397` |
| `test-reports.json` | 3,265,635 B，SHA-256 `9ee5bafdbf56b6ee8f78de34909f905c4ba2e2275ccb36743da6a3b9ef22770f` |
| `progress.jsonl` | 4,290,068 B，SHA-256 `670134a543482df331aef471759cc40195231d4e0b6701fe244382b685c86628` |
| `classification.json` | 232 B，SHA-256 `d2eaefcbc15cfc55f54069ec0a3fc6e7a9d7deee0114369bc6860927e1469371` |

第 7–10 项四个 PDF 变动参数均通过，调用分别为 50.103101、48.114931、43.539313、37.929331 秒。它们分别覆盖授权撤销、测评修订、原件变化及证据标记损坏，均断言拒绝答案、保留用量并只调用一次合成模型。上一轮第 8、9 项触发原因仍待定。

本轮第 65、66 项停在授权响应断言，耗时 106.875677、21.042515 秒。第 67 项停在原件捕获后的索引响应断言，耗时 10.721170 秒。定向诊断的三项均在索引返回 `parser_timeout` 时失败，复现到同一测试组，第 67 项的失败阶段相同。全量回执按既有隐私合同仅记录错误类型、文件、行号，前两项的授权响应码与整轮其他失败的底层原因仍待确认。[专项诊断](v1-pdf-diagnostics-2026-11-29.md)

车型二进制失败集中在预期在线基线建立与其后续使用。下表保留逐项编号与断言位置。同名参数用例按编号区分，回执保密规则省略参数值与断言消息。

| 编号 | 用例 | 阶段与位置 |
| --- | --- | --- |
| 65 | `test_original_text_retrieval.py::test_pdf_source_attribution_precedes_region_and_region_filters_apply_before_candidates` | 调用，`test_original_text_retrieval.py:54`，`AssertionError` |
| 66 | `test_original_text_retrieval.py::test_pdf_source_attribution_requires_independent_embedding_authorization` | 调用，`test_original_text_retrieval.py:54`，`AssertionError` |
| 67 | `test_original_text_retrieval.py::test_pdf_publication_uses_frozen_capture_policy_and_preserves_history` | 调用，`test_original_text_retrieval.py:311`，`AssertionError` |
| 843 | `test_goodyear.py::test_fixed_url_and_real_parser_child` | 调用，`parser_runtime.py:370`，`Failure` |
| 907 | `test_dunlop.py::test_fixed_source_and_actual_isolated_child` | 调用，`parser_runtime.py:370`，`Failure` |
| 1089 | `test_safety_gate.py::test_old_fourteen_entry_package_remains_executable` | 调用，`parser_runtime.py:370`，`Failure` |
| 2430 | `test_golden_release_gate.py::test_legacy_relative_regression_is_readable_but_cannot_approve_or_publish` | 调用，`test_golden_release_gate.py:36`，`AssertionError` |
| 2435 | `test_golden_release_gate.py::test_host_only_execution_digest_drift_invalidates_golden_gate` | 调用，`test_golden_release_gate.py:115`，`AssertionError` |
| 2436 | `test_golden_release_gate.py::test_host_only_execution_digest_drift_invalidates_golden_gate` | 调用，`test_golden_release_gate.py:119`，`AssertionError` |
| 2438 | `test_golden_release_gate.py::test_host_validation_file_drift_invalidates_existing_golden_evaluation` | 调用，`test_golden_release_gate.py:158`，`AssertionError` |
| 2439 | `test_golden_release_gate.py::test_valid_legacy_vehicle_is_not_exempted_from_human_golden_gate` | 调用，`test_golden_release_gate.py:201`，`AssertionError` |
| 2440 | `test_golden_release_gate.py::test_reviewed_vehicle_structure_runs_without_claiming_sku_merge_coverage` | 调用，`test_golden_release_gate.py:225`，`AssertionError` |
| 2897 | `test_nhtsa.py::test_real_recall_child_and_legacy_eight_source_bundle_still_execute` | 调用，`parser_runtime.py:370`，`Failure` |
| 3209–3210、3212 | `test_parser_runtime.py::test_real_child_matches_fixed_pure_parser` | 调用，`parser_runtime.py:370`，`Failure` |
| 3214 | `test_parser_runtime.py::test_saved_real_source_excerpts_roundtrip_child` | 调用，`parser_runtime.py:370`，`Failure` |
| 3224 | `test_parser_runtime.py::test_real_kernel_memory_and_cpu_limits` | 调用，`test_parser_runtime.py:182`，`Failure` |
| 4027 | `test_recall_parser_releases.py::test_actual_two_shape_a_b_a_and_historical_candidates` | 调用，`test_recall_parser_releases.py:164`，`AssertionError` |
| 4030 | `test_recall_parser_releases.py::test_safety_loss_blocks_approval_for_both_shapes` | 调用，`test_recall_parser_releases.py:214`，`TypeError` |
| 4031 | `test_recall_parser_releases.py::test_damaged_control_can_be_repaired_using_same_raw_accepted_evidence` | 调用，`test_recall_parser_releases.py:230`，`AssertionError` |
| 4041 | `test_recall_parser_releases.py::test_sqlite_restart_checkpoint` | 调用，`test_recall_parser_releases.py:145`，`AssertionError` |
| 5110 | `test_test_events.py::test_pdf_measurement_rejects_wrong_original_or_location_without_an_event` | 调用，`test_document_text.py:44`，`AssertionError` |
| 5115 | `test_test_events.py::test_pdf_measurement_rejects_rewritten_quote_and_preserves_previous_revision` | 调用，`test_document_text.py:44`，`AssertionError` |
| 5116 | `test_test_events.py::test_pdf_measurement_checks_revision_again_after_original_extraction` | 调用，`test_document_text.py:44`，`AssertionError` |
| 5400 | `test_vehicle_binary_approval.py::test_v2_review_is_metadata_only_and_post_cannot_parse_or_adopt` | 调用，`test_vehicle_binary_approval.py:58`，`AssertionError` |
| 5410–5416 | `test_vehicle_binary_approval.py::test_review_and_later_consumption_recheck_original_q_not_only_new_hash` | 调用，`test_vehicle_binary_approval.py:55`，`AssertionError` |
| 5417–5418、5420 | `test_vehicle_binary_approval.py::test_binary_review_requires_verified_baseline_query_and_fact_integrity` | 调用，`test_vehicle_binary_approval.py:55`，`AssertionError` |
| 5419 | `test_vehicle_binary_approval.py::test_binary_review_requires_verified_baseline_query_and_fact_integrity` | 调用，`test_vehicle_binary_approval.py:347`，`AssertionError` |
| 5421–5422 | `test_vehicle_binary_approval.py::test_authoritative_object_is_rechecked_after_review` | 调用，`test_vehicle_binary_approval.py:55`，`AssertionError` |
| 5423 | `test_vehicle_binary_approval.py::test_shared_revision_latest_keep_revokes_pending_and_expiry_never_auto_renews` | 调用，`test_vehicle_binary_approval.py:55`，`AssertionError` |
| 5424 | `test_vehicle_binary_approval.py::test_existing_inflight_run_and_original_capture_cannot_consume_new_approval` | 调用，`test_vehicle_binary_approval.py:55`，`AssertionError` |
| 5425 | `test_vehicle_binary_approval.py::test_mapping_and_parser_aba_do_not_consume_previous_identity` | 调用，`test_vehicle_binary_approval.py:55`，`AssertionError` |
| 5426 | `test_vehicle_binary_approval.py::test_source_inflight_fence_preserved_without_invalidating_historical_review` | 调用，`test_vehicle_binary_approval.py:55`，`AssertionError` |
| 5427 | `test_vehicle_binary_approval.py::test_notification_insert_failure_rolls_back_use_and_domain_writes_together` | 调用，`test_vehicle_binary_approval.py:55`，`AssertionError` |
| 5428 | `test_vehicle_binary_approval.py::test_concurrent_decisions_and_actual_queries_use_only_one_approval` | 调用，`test_vehicle_binary_approval.py:55`，`AssertionError` |
| 5490 | `test_vehicle_binary_consumers.py::test_actual_r90_approved_binary_supports_local_relations_without_side_effects` | 调用，`test_vehicle_binary_approval.py:55`，`AssertionError` |
| 5491 | `test_vehicle_binary_consumers.py::test_production_pending_rejects_list_detail_preview_and_new_revision` | 准备，`test_vehicle_binary_consumers.py:80`，`AssertionError` |
| 5492–5493 | `test_vehicle_binary_consumers.py::test_trusted_local_permission_cannot_enable_provider_or_export` | 准备，`test_vehicle_binary_consumers.py:80`，`AssertionError` |
| 5494–5502 | `test_vehicle_binary_consumers.py::test_binary_selected_damage_fails_before_policy_and_never_returns_partial_list` | 准备，`test_vehicle_binary_consumers.py:80`，`AssertionError` |
| 5527 | `test_vehicle_binary_dispatch.py::test_pending_pack_analysis_and_direct_reservation_have_no_side_effects` | 准备，`test_vehicle_binary_dispatch.py:65`，`IndexError` |
| 5544 | `test_vehicle_binary_dispatch.py::test_replacing_memory_arguments_cannot_disable_durable_vehicle_gate` | 准备，`test_vehicle_binary_dispatch.py:65`，`IndexError` |
| 5628 | `test_vehicle_binary_knowledge.py::test_dispatched_error_or_postcall_local_refusal_never_invents_zero_usage` | 准备，`test_vehicle_binary_knowledge.py:50`，`AssertionError` |
| 5758 | `test_vehicle_binary_reparse.py::test_binary_golden_required_gate_cannot_be_acknowledged_away` | 调用，`test_vehicle_binary_reparse.py:309`，`IndexError` |
| 5783 | `test_vehicle_binary_review_boundary.py::test_actor_rows_remain_locked_through_review_commit_and_audit_freezes_user` | 调用，`test_vehicle_binary_approval.py:58`，`AssertionError` |

61 项条件跳过逐项有来源。Toyo 临时 canary 缺独立捕获 1 项，Round 38 缺只读备份 1 项，专业 Golden 的显式私有 HTTP 实跑目录缺失 54 项，其中 bindings／review 为 34 项、checks 为 20 项。另 5 项来自 Dunlop 冻结原件，回执对该组省略跳过提示，已通过对应测试的固定摘要门核对。R74 两份历史回执及 Dunlop 冻结原件仍缺失，旧材料状态保留。[材料与待验](pending-and-next-2026-11-28.md#剩余失败与待验登记)

归档后核对并移除 3 个指向同槽内部的测试 junction，删除本轮 209,683 个文件，共 12,965,378,204 B。复核 `.artifacts/v1f29` 已不存在。

## 2026-11-29 R7 源码目录对照

R7 默认运行的第 1,829 项 `test_preparation_response_views_are_consumable_through_public_sdk` 在调用阶段失败。固定相同源码、材料和受管执行条件，在默认回归继续运行时另开独立槽复现该项。复现停在 `test_device_ai_routes_prepare.py:510` 的 Node 退出码断言。最小 Node 导入对照产生 `Device AI contract tests must read tracked fixtures only; ignored .artifacts reads are forbidden.`。固定的 SDK 钩子对文件绝对路径匹配 `.artifacts` 路径段，R7 原副本把源码放在该段下。[SDK 链路](../../../apps/api/tests/test_device_ai_routes_prepare.py#L436) · [禁止读取产物钩子](../../../packages/api-client/tests/device-ai/no-artifacts-hook.mjs)

将同一份候选源码和材料复现到项目忽略的 `.mimosa/r7c` 后，同一项通过。两个专项均核对 874 项受管源码一致，`source-before.json` SHA-256 为 `b952df4b39a38831a61b9d27663d7f30396dcc20b3f68c593169460d3c0ec6f6`，资源已关闭、意外拒绝 0。新旧副本的 11 项材料绑定也逐字节一致。产品、测试和隔离守卫未改；默认运行原始失败仍计入该轮终态。

| 源码目录 | 通过／失败／跳过／未完成 | runner／pytest | `result.json` |
| --- | --- | --- | --- |
| `.artifacts/v1r7qa` | 0／1／0／0 | 3／1 | 22,558 B，`964431c5efc1e1972aa0cf6c1ec82541badc84617962ee761964448df3f29526` |
| `.mimosa/r7c` | 1／0／0／0 | 0／0 | 22,556 B，`0ab15f506147aa2b7329b9e15bbfa96c9acd9f023cc4fc852d59e4460e638657` |

更正目录默认收集为 214 个模块、6,133 项，与原 R7 按相同用例顺序。收集 `result.json` 为 49,493 B，SHA-256 `daa64cb4d3fb6ad03aa33534b19114188df1d0da751d6fef284807086c9e6de6`。随后在该目录启动默认全量，未传 `--targets`。两个已完成的诊断槽已清理，共 875,188 B，候选副本和在途全量槽继续保留。

原目录的另一个 SDK 用例 `#3894` 在调用阶段失败。两边分别用新槽复跑 `test_raw_evidence_v2_sdk_behavior`，仍使用同一个拒绝 `.artifacts` 路径的 Node 钩子。原目录在 `test_raw_evidence_v2_sdk.py:24` 的 Node 退出码断言失败，更正目录通过。两批 874 项受管源码摘要均为 `b952df4b39a38831a61b9d27663d7f30396dcc20b3f68c593169460d3c0ec6f6`，资源已关闭，意外拒绝 0。原目录默认回归还观察到 `#3891` 的子进程故障场景失败，断言和归因待该轮终态。

| `#3894` 隔离复跑 | 通过／失败／跳过／未完成 | runner／pytest | `result.json` 字节数／SHA-256 |
| --- | --- | --- | --- |
| R7 原目录 | 0／1／0／0 | 3／1 | 22,144 B／`7bf05372ff50b1689e38de13a8d13516b6dc24b3617d2388b9bbe3a9ea4ad67e` |
| R7 更正目录 | 1／0／0／0 | 0／0 | 22,142 B／`f167c5a21ad6e3924778f654914562b7b2c49d3917f6717011056bbf87bf7955` |

两批诊断执行退出后清理本次短槽，共 685,574 B。两轮默认全量的源码、材料和回执目录保留供在途进程及终态核验。

在 R7 更正目录用本机权限受管复跑 `#3891`，**1／0／0／0**，runner／pytest 退出码 0／0。故障注入的子进程返回 `parser_crashed`，监督耗时 2,922 ms、子进程退出码 61、已回收、输出均为 0 B。用例通过既有断言，核对应用仍可读取原件且未写入快照、事实和验证记录。874 项输入一致，资源已关闭，意外拒绝 0。`result.json` 为 22,193 B，SHA-256 `e8941edd721fcb1544f90824d427b1546433bd28c9acbbad1d5945d8e025eefd`。阶段回执为 189 B，SHA-256 `0545dd66e2c869c5e090d318a7da23e38c542eca8cd5fe7eb5821e08f9cef201`。原目录默认失败继续单独登记。[用例断言](../../../apps/api/tests/test_raw_captures.py#L338)

## 2026-11-29 R6 默认全量终态

R6 使用 `1f737b6` 与封存的 53 项源码、工装变更，在香港时间 15:58–19:38:48 执行默认清单。214 个模块收集并启动 6,133 项，均有唯一序号，**6,000 通过、72 失败、61 跳过、0 未完成**。runner／pytest 退出码 3／1。874 项受管输入前后一致，报告写入失败和受管守卫意外拒绝均为 0，资源已关闭，分类为 `raw_verdict_preserved`。[R6 固定源码](v1-local-candidate-2026-11-29.md#r6-源码与默认全量)

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,598 | `3bf1c29e551840fe50ab7b9d015d3a3aede4c3eb4665262f4a37c5b60b6acd7a` |
| `classification.json` | 232 | `d2eaefcbc15cfc55f54069ec0a3fc6e7a9d7deee0114369bc6860927e1469371` |
| `test-reports.json` | 3,270,199 | `21d9c59afab70676acf46915f383cca4c44f75e2f3aea1fd7a6e484e70306d46` |
| `source-before.json` | 155,597 | `335d9436f8a27a1f5a211fa8c36a14bbf9f1ece660088937c5932648bfe12472` |
| `source-after.json` | 155,597 | `335d9436f8a27a1f5a211fa8c36a14bbf9f1ece660088937c5932648bfe12472` |
| `nodeids.json` | 1,109,836 | `ff477cd16865c761feea6727468865b5719675855eee9bdc9d16fdcabddfa161` |

### 失败位置

| 用例模块 | 阶段 | 回执位置 | 默认序号 |
| --- | --- | --- | --- |
| `test_ai_original_text.py` | call | `test_document_text.py:44` | 2–10、12 |
| `test_ai_original_text.py` | call | `test_test_events.py:49` | 11、13 |
| `test_ai_original_text.py` | call | `test_ai_original_text.py:71` | 15 |
| `test_original_text_retrieval.py` | call | `test_original_text_retrieval.py:58` | 63 |
| `test_original_text_retrieval.py` | call | `test_original_text_retrieval.py:311` | 64–65、68–70 |
| `test_original_text_retrieval.py` | call | `test_original_text_retrieval.py:54` | 67 |
| `test_text_embeddings.py` | call | `test_document_text.py:44` | 118 |
| `test_document_pdf.py` | call | `parser_runtime.py:370` | 146 |
| `test_document_text.py` | call | `test_document_text.py:56` | 150 |
| `test_document_text.py` | call | `test_document_text.py:44` | 151–152 |
| `test_recall_parser_releases.py` | call | `test_recall_parser_releases.py:145` | 4031 |
| `test_recall_parser_releases.py` | call | `test_recall_parser_releases.py:199` | 4032–4033 |
| `test_recall_parser_releases.py` | call | `test_recall_parser_releases.py:138` | 4045 |
| `test_vehicle_binary_approval.py` | call | `test_vehicle_binary_approval.py:55` | 5411、5413 |
| `test_vehicle_binary_consumers.py` | setup | `test_vehicle_binary_consumers.py:80` | 5502–5512、5517–5521 |
| `test_vehicle_binary_consumers.py` | call | `test_vehicle_binary_approval.py:55` | 5513–5516 |
| `test_vehicle_binary_reparse.py` | call | `test_vehicle_binary_reparse.py:309` | 5762 |
| `test_vehicle_binary_review_boundary.py` | call | `test_vehicle_binary_approval.py:58` | 5767 |
| `test_vehicle_binary_review_boundary.py` | call | `test_vehicle_binary_approval.py:55` | 5768–5786 |

第 7–10 项 PDF 变更用例均停在索引前置断言。两轮 R7 在默认顺序通过这四项。R6 终态回执提供了断言位置，响应错误码仍取各次独立观测。车型与发布相关的原始断言结果按上表保留。[PDF 对照](v1-pdf-diagnostics-2026-11-29.md#r6-与-r7-默认顺序对照) · [R7 车型实际超时](v1-parser-copy-timing-2026-11-29.md#r7-车型复核前置阶段超时)

### 跳过来源

| 数量 | 默认序号 | 原因 |
| ---: | --- | --- |
| 1 | 759 | Toyo 缺该项单独实际捕获 |
| 1 | 2496 | 缺 Round 38 只读备份 |
| 34 | 3479–3488、3650–3673 | 专业 Golden 绑定及复核未配置显式私有 HTTP 实跑目录 |
| 20 | 3548–3567 | 专业 Golden 检查未配置显式私有 HTTP 实跑目录 |
| 5 | 3675–3679 | Dunlop 冻结原件缺失。回执省略提示，已按对应测试源核对 |

接手时核对 `.artifacts/v1f629/` 已移除。终态和各回执摘要见本节，清理前字节数未在本次接手复核中获得。

## 2026-11-29 R7 原目录默认全量终态

香港时间 16:46–20:42:11，从 `.artifacts/v1r7qa` 的固定 R7 源码运行默认清单。214 个模块收集并完成 6,133 个唯一用例，原始结果为 **6,062 通过、10 失败、61 跳过、0 未完成**。runner／pytest 退出码 3／1，分类为 `raw_verdict_preserved`。另有 369 个子用例通过。874 项受管源码前后逐字节一致，11 项材料与封存摘要相符。按默认顺序核对全部用例的执行报告及 teardown。报告错误、受管意外拒绝、真实 Provider 和外部接收端调用均为 0，只读备份状态未变，资源已关闭。[R7 源码与固定输入](v1-local-candidate-2026-11-29.md#延迟导入副本的-web-复验) · [材料摘要](v1-local-candidate-2026-11-29.md#字节级重建核对)

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,592 | `b64630e8d5eac9984e453d348e6f27302de8cf93aba4dd74a3e7bf5001e223d5` |
| `classification.json` | 232 | `d2eaefcbc15cfc55f54069ec0a3fc6e7a9d7deee0114369bc6860927e1469371` |
| `test-reports.json` | 3,253,750 | `573102a1cdb97b0d480e6cea34e85d83d60908d568ed1607c964259a8841b82d` |
| `source-before.json` | 155,597 | `b952df4b39a38831a61b9d27663d7f30396dcc20b3f68c593169460d3c0ec6f6` |
| `source-after.json` | 155,597 | `b952df4b39a38831a61b9d27663d7f30396dcc20b3f68c593169460d3c0ec6f6` |
| `nodeids.json` | 1,109,836 | `ff477cd16865c761feea6727468865b5719675855eee9bdc9d16fdcabddfa161` |
| `progress.jsonl` | 4,296,338 | `5a9f47566cc49313fb79159bd0c80db10fa0f9c5cc076be4d28114e1c5157aca` |
| `subtest-reports.json` | 51,186 | `7b94b98a7fdcd5314a4148a0fba92c8f441b8fcabdb6e7ff90090a65b7f6f717` |

十项均为调用阶段断言。SDK 的 `#1829` 和 `#3894` 已通过同字节的路径对照，确认原目录触发 SDK 对 `.artifacts` 读取的拒绝。`#3891` 在更正路径的受管对照里通过，故障注入收到了 `parser_crashed` 并完成回收。七项车型审批的底层响应码未写进默认终态，另有同族专项实际捕获了 `parser_timeout`。每项原始结果按下表保留。[SDK 与子进程对照](#2026-11-29-r7-源码目录对照) · [车型分段回执](v1-parser-copy-timing-2026-11-29.md#r7-车型复核前置阶段超时)

| 用例模块 | 断言位置 | 默认序号 |
| --- | --- | --- |
| `test_device_ai_routes_prepare.py` | 510 | 1829 |
| `test_raw_captures.py` | 346 | 3891 |
| `test_raw_evidence_v2_sdk.py` | 24 | 3894 |
| `test_vehicle_binary_approval.py` | 58 | 5425、5432 |
| `test_vehicle_binary_approval.py` | 55 | 5426–5429、5431 |

61 项跳过的用例序号与 R6 相同。`#759` 缺 Toyo 独立捕获，`#2496` 缺 Round 38 只读备份，专业 Golden 的绑定、检查及复核缺显式私有 HTTP 实跑目录，分别为 10、20、24 项。`#3675–3679` 对应 Dunlop 冻结原件缺失，原因按测试固定摘要门核对。[跳过序号](#跳过来源)

归档并核对三个运行进程均已退出后，清理 `.artifacts/v1r7qa/.artifacts/full/`，删除 212,802 个文件、13,101,004,384 B。三个路径测试生成的 junction 均指向本槽，先解除链接，再删除自产槽。R7 预览 ZIP、两个在途默认槽、Safety Gate 调度槽及冻结原件仍保留。

## 2026-11-29 R7 更正目录默认全量终态

香港时间 17:49–21:42:41，使用 `.mimosa/r7c` 固定源码运行默认清单。214 个模块收集并完成与 R7 原目录同序的 6,133 个唯一用例，原始结果为 **6,039 通过、33 失败、61 跳过、0 未完成**。runner／pytest 退出码 3／1，分类为 `raw_verdict_preserved`。另外 369 个子用例通过。874 项受管源码首尾相符，和原目录的内容摘要一致，11 项材料与封存摘要相符。报告错误、受管意外拒绝、真实 Provider 和接收端调用均为 0，只读备份状态未变，资源已关闭。[R7 路径对照](#2026-11-29-r7-源码目录对照) · [材料摘要](v1-local-candidate-2026-11-29.md#字节级重建核对)

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,592 | `d4baca605ac0f9671a999dfce6ad16df59a8a120b034910aa73938bd6f41e3de` |
| `classification.json` | 232 | `d2eaefcbc15cfc55f54069ec0a3fc6e7a9d7deee0114369bc6860927e1469371` |
| `test-reports.json` | 3,260,291 | `86906e044d961a8910de62ea8cb5fde77d6c04dceb0c9ba5f541c9f7318728dc` |
| `source-before.json` | 155,597 | `b952df4b39a38831a61b9d27663d7f30396dcc20b3f68c593169460d3c0ec6f6` |
| `source-after.json` | 155,597 | `b952df4b39a38831a61b9d27663d7f30396dcc20b3f68c593169460d3c0ec6f6` |
| `nodeids.json` | 1,109,836 | `ff477cd16865c761feea6727468865b5719675855eee9bdc9d16fdcabddfa161` |
| `progress.jsonl` | 4,296,403 | `a128c631c3c927fee59f4b6a57614032ef679ce7b7c9955ab1f2f0fe0dacf743` |
| `subtest-reports.json` | 51,186 | `7b94b98a7fdcd5314a4148a0fba92c8f441b8fcabdb6e7ff90090a65b7f6f717` |

两个 SDK 用例 `#1829`、`#3894` 及子进程故障恢复 `#3891` 在该轮均通过。33 项失败均发生于调用阶段。独立专项证实部分典型 PDF 用例触发解析超时，也观察到执行环境的对象存储硬链接限制。下表保留原始位置，未观察到的默认失败响应码继续留待定位。[PDF 分段诊断](v1-pdf-diagnostics-2026-11-29.md#r7-更正目录的-pdf-分段诊断)

| 用例模块 | 回执位置 | 默认序号 |
| --- | --- | --- |
| `test_original_text_retrieval.py` | `test_original_text_retrieval.py:73` | 68 |
| `test_original_text_retrieval.py` | `test_original_text_retrieval.py:311` | 69–70 |
| `test_text_embeddings.py` | `test_document_text.py:44` | 118 |
| `test_document_pdf.py` | `parser_runtime.py:368` | 146 |
| `test_document_pdf.py` | `test_document_pdf.py:106` | 147 |
| `test_document_text.py` | `test_document_text.py:56` | 150 |
| `test_document_text.py` | `test_document_text.py:44` | 151–154、157–160、162–169 |
| `test_document_text.py` | `test_document_text.py:112` | 155 |
| `test_document_text.py` | `test_document_text.py:123` | 156 |
| `test_document_text.py` | `test_document_text.py:140` | 161 |
| `test_document_text.py` | `test_document_text.py:202` | 170 |
| `test_document_text.py` | `test_document_text.py:233` | 172 |
| `test_document_text.py` | `test_document_text.py:256` | 173 |
| `test_parser_releases.py` | `test_parser_releases.py:442` | 3203 |
| `test_parser_runtime.py` | `parser_runtime.py:368` | 3215–3216 |
| `test_vehicle_binary_review_boundary.py` | `test_vehicle_binary_approval.py:55` | 5768 |

61 项跳过的序号与来源逐一对照，和 R6 及 R7 原目录相同。[跳过序号及原因](#跳过来源)

归档并确认 R7 更正目录的运行进程退出后，清理 `.mimosa/r7c/.artifacts/full/`，删除 213,846 个文件、13,156,289,432 B。三个本槽路径测试 junction 已先解除链接。候选文件和 R8 在途槽仍保留。

## 2026-11-29 R8 本机候选默认全量通过

香港时间 19:29:39–22:42:53，从 `.mimosa/r8a` 的固定源码运行默认清单。用时约 3 小时 13 分钟。214 个模块收集并完成 6,133 个唯一用例。原始结果为 **6,072 通过、0 失败、61 跳过、0 未完成**，runner／pytest 退出码 0／0，分类为 `raw_verdict_preserved`，另有 369 个子用例通过。全部收集顺序和执行报告逐项对齐，均已完成 teardown。874 项受管源码前后一致，11 项材料均符合冻结摘要。报告错误、受管守卫意外拒绝、真实 Provider 和接收端调用均为 0。只读备份状态未变，资源已关闭，已核对 runner、包装和子进程均退出。[封存源码与材料](v1-local-candidate-2026-11-29.md#r8-独立候选与全量输入) · [同版本 SU7 浏览器流程](v1-local-candidate-2026-11-29.md#r8-su7-浏览器复验)

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,588 | `576e8ae6709dfffd0eceb17b6bcbd055c44122ac4585d688af0cd316159b3b17` |
| `classification.json` | 232 | `c2a108fc77bbab76d0806e3c16414995e33c044dc6d9940d9599cbbedec5fbd4` |
| `test-reports.json` | 3,250,760 | `5bd91857add5e52a216d61b8d3079444b3da77a1ce082123d7cd18d84003d03d` |
| `source-before.json` | 155,597 | `a9c5cfd118b18e13cb60e44f0b9afa99ac91c303013fa6bb7f5f2a059b26460c` |
| `source-after.json` | 155,597 | `a9c5cfd118b18e13cb60e44f0b9afa99ac91c303013fa6bb7f5f2a059b26460c` |
| `nodeids.json` | 1,109,836 | `ff477cd16865c761feea6727468865b5719675855eee9bdc9d16fdcabddfa161` |
| `progress.jsonl` | 4,296,286 | `a2d91fb698203cbd4bfb8b0478e4328ec49b98a0318ced087d35df2c0e267b88` |
| `subtest-reports.json` | 51,186 | `7b94b98a7fdcd5314a4148a0fba92c8f441b8fcabdb6e7ff90090a65b7f6f717` |

61 项条件跳过逐项有来源。`#759` 缺 Toyo 独立实际捕获，`#2496` 缺 Round 38 只读备份，专业 Golden 的 `#3479–3488`、`#3548–3567`、`#3650–3673` 缺显式私有 HTTP 实跑目录，依次为 10、20、24 项。`#3675–3679` 缺冻结 Dunlop 原件。R74 的两份历史回执继续登记为缺失。[待验材料](pending-and-next-2026-11-28.md#剩余失败与待验登记)

R8 的默认顺序中，第 7–10 项 PDF 拒绝、两项 SDK 路径用例、子进程崩溃后的恢复，以及两轮 R7 失败的车型审批与复核均已通过。初始 PDF 第 8、9 项失败的触发原因仍待原始证据。R6 与两轮 R7 的各自失败结果保留在本页。本轮证据满足本机候选的默认全量要求。真人、生产权限、正式平台及发布门槛另见[V1 发布验收](../v1-release-status.md)。

终态归档后重新比对八份回执的字节数和 SHA-256。清理进程正常退出，解除三个测试 junction，删除自产槽 `.mimosa/r8a/.artifacts/full/` 的 214,055 个文件，共 13,162,875,194 B。随后核对四个默认运行槽均已移除。R8 源码 ZIP 为 338,156 B，固定源码与输入副本为 51,103,944 B，保留供复验。三份冻结 PDF 的原件摘要复核一致。

## 2026-11-29 R9 锁定默认全量

香港时间 23:12 从 `.mimosa/r9a` 的封存输入启动默认清单，未传 `--targets`。214 个模块收集 6,133 项，`nodeids.json` 为 1,109,836 B，SHA-256 与 R8 相同，为 `ff477cd16865c761feea6727468865b5719675855eee9bdc9d16fdcabddfa161`。启动时 874 项输入清单为 155,597 B，SHA-256 `a9c5cfd118b18e13cb60e44f0b9afa99ac91c303013fa6bb7f5f2a059b26460c`，另已核对 11 份材料。终态回执待生成。[R9 固定输入](v1-local-candidate-2026-11-29.md#r9-web-无障碍修订)

23:36 截至结束 teardown 的计数为 **64 通过、2 失败、0 跳过**，第 67 项正在运行。第 7–10 项 PDF 变更拒绝均已通过。第 50、51 项分页检索均在 call 阶段失败，随后独立带记录复跑两项均通过。默认失败保留，待终态报告定位原始断言。[PDF 与分页诊断](v1-pdf-diagnostics-2026-11-29.md#r9-默认顺序阶段观察)

## 2026-11-29 R10 锁定默认全量

香港时间 23:52 从 `.mimosa/ra0` 的固定副本以本机权限启动受管 runner。使用默认清单与本轮独立输出槽 `.artifacts/full`。收集 **6,135 项**，含 R10 的两项新增 SAMR 用例。实际启动时的 874 项输入清单与封存摘要一致。R9 继续在原槽运行，终态分别归档。[R10 固定输入](v1-local-candidate-2026-11-29.md#r10-samr-条件响应修订)

| 启动回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `bootstrap.json` | 3,191 | `0a2b36d7e607cb87a281b64d480fc83d35c632cbcdc500ccc83b6aaefefc6f92` |
| `source-before.json` | 155,597 | `18a52bf53fd7d9df54bf441c8dc9ccd0c4ce46de927c66bd9d27882254efb55a` |
| `nodeids.json` | 1,110,182 | `0622f03041f585d8120e4552aa4540f462717c22180fc4e3865e86251aa58c42` |

11 月 30 日 00:04 香港时间，R10 默认序号 6–15 的调用阶段均记录失败，其余已结束用例通过。第 7–10 项的四种 PDF 变更拒绝包含在这批失败中。该轮仍按原顺序运行，等待各失败断言及终态计数。独立诊断保留默认前 10 项顺序，额外记录脱敏请求阶段和解析器回执。[PDF 诊断](v1-pdf-diagnostics-2026-11-29.md)

## 2026-11-30 R11 锁定默认全量

香港时间 01:01 从 `.mimosa/rb0` 固定副本启动默认全量，使用独立输出槽 `.artifacts/full`。收集 **6,135 项**，默认测试顺序与 R10 字节一致。实际启动时的 874 项受管清单和 11 份材料匹配封存输入。R9、R10 继续以各自的完整回执归档。[R11 固定输入](v1-local-candidate-2026-11-29.md#r11-执行副本目录与浏览器工装)

| 启动回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `bootstrap.json` | 3,191 | `a033d19d150d5095fa43bdd9b8bd1f6c26f979b6fde7e85d6b928cc310a388e4` |
| `source-before.json` | 155,597 | `e83d32b37939db3b3671c6ed5a4d35b3c923cbf8941fbca11d66dc6d2aa16030` |
| `nodeids.json` | 1,110,182 | `0622f03041f585d8120e4552aa4540f462717c22180fc4e3865e86251aa58c42` |

## 2026-11-30 三轮默认回归中断与 R11 续跑

香港时间 01:32 核对三个旧槽并查询本机进程，未发现原 runner。三个槽均未写出 `result.json`、`test-reports.json`、`classification.json` 或 `source-after.json`。停止原因、进程退出码和运行期间源码首尾一致性没有终态证据。下表从 `progress.jsonl` 按用例归并 setup、call、teardown，前三列只统计已经写出 teardown 的主用例。未完成数为默认收集数减去这三列之和。

01:35 只读核对 Windows 系统事件。系统于 01:27:04 启动，01:27:08 记录 Kernel-Power 41，01:27:29 记录 EventLog 6008，确认发生过非正常关机及重启。三个旧槽的最后写入均早于本次重启。系统事件无法确定各 runner 的精确停止时刻或关机根因。

| 版本及原槽 | 通过 | 失败 | 跳过 | 未完成 | 最后进度（香港时间） |
| --- | ---: | ---: | ---: | ---: | --- |
| R9 `.mimosa/r9a/.artifacts/full/` | 4,076 | 12 | 61 | 1,984 | 01:17:15，第 4,149 项 teardown 已写出 |
| R10 `.mimosa/ra0/.artifacts/full/` | 3,049 | 29 | 2 | 3,055 | 01:07:52，第 3,081 项只写出 setup |
| R11 `.mimosa/rb0/.artifacts/full/` | 4 | 1 | 0 | 6,130 | 01:19:35，第 5 项 teardown 已写出 |

| 版本 | `progress.jsonl` 字节数 | SHA-256 |
| --- | ---: | --- |
| R9 | 2,903,534 | `e708d24a2ab32f57db5e10a8fb22824320acd795ca28d18f403bfda9b109841a` |
| R10 | 2,164,128 | `06ad90cb0cffece22ce42fbc2233b4d2ed7cc400505c0a1f41791d0dbd9726cb` |
| R11 | 3,681 | `e48e5b31ae6082131d807054cbb68b9128246c78be8ded527e3ed6789301cf98` |

R9 的分页检索第 50、51 项仍为失败。R10 的第 7–10 项仍记录为失败。R11 原槽第 5 项 `test_test_pdf_stream_freezes_original_and_rechecks_permission_at_terminal` 在 call 阶段失败，调用耗时 717.746 秒。中间进度没有保存这些默认失败的断言或业务响应。三个旧槽暂留原始进度，本机通过基线仍以 R8 的完整回执为准。[PDF 与分页独立诊断](v1-pdf-diagnostics-2026-11-29.md) · [R8 终态](#2026-11-29-r8-本机候选默认全量通过)

01:33 按封存的 R11 输入启动新短槽 `.mimosa/rb0/.artifacts/r11b/`。启动前逐项核对 874 个受管源码文件和 11 份材料，候选 ZIP 及源码清单摘要与封存记录一致，三项已知历史缺件保持缺失。沿用项目受管守卫，执行 `--phase run --output-root .artifacts/r11b`，未传 `--targets`。新轮按独立回执验收。[R11 封存](v1-local-candidate-2026-11-29.md#r11-执行副本目录与浏览器工装)

续跑实际收集 6,135 项，1,110,182 B 的 `nodeids.json` 与原 R11 逐字节一致，SHA-256 `0622f03041f585d8120e4552aa4540f462717c22180fc4e3865e86251aa58c42`。

01:40 前六项均已通过。旧槽失败的第 5 项在同序续跑中通过，调用耗时为 56.268 秒。同期独立 R11 生产 Web 的 Edge、Chrome 无障碍扫描各通过 29 项，原轮失败依然按原槽保留。[Web 复验](wcag-core-flows-2026-11-20.md#r11-重启后生产-web-复验)

### 中断时的脱敏失败与跳过位置

工作区回归 runner 复用原终态记录的脱敏失败结构和跳过原因，将它们同时写入每条进度事件。失败包含仓库相对文件名、行号和异常类型，跳过原因仍由原白名单约束。在独立工装中执行 5 个合成 pytest 用例，覆盖通过、参数化失败、白名单跳过、未知跳过和子用例失败。验证了设计为失败的两条记录及两条跳过记录，核对进度和终态的断言位置相同，四份报告都没有保留合成的断言、输出、参数或跳过原文标记，写入错误为 0。

工装 `result.json` 为 318 B，SHA-256 `2b0f4b314ddff465311448312f5e46335e27bc3341e47602842eafeee7097f34`。工装 `progress.jsonl` 为 3,965 B，SHA-256 `184002e090762946d9df0f9be27257c4d158cf9e39a7848c6aa42b04be2a6f43`。R11 续跑使用原封存 runner，工作区工装修订的默认全量仍待验。[回归 runner](../../../scripts/run_api_worker_regression.py)

工作区修订后的 `scripts/run_api_worker_regression.py` 为 47,040 B，SHA-256 `d630005c9108f7ea8c49ea2fe68c98088b2b55e1a164aeea82236858570771bb`。归档后已核对并清理本轮工装槽，共 10,794 B。原三轮中断槽和 R11 续跑槽均保留。

## 2026-11-30 固定 R11 默认续跑终态

香港时间 01:33–04:06，固定 R11 从 `.mimosa/rb0` 执行完整默认清单，未指定 `--targets`。214 个模块的 6,135 个唯一用例全部结束并写出 teardown。终态为 **6,070 通过、4 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **3／1**，分类为 `raw_verdict_preserved`。369 个子用例通过。用例顺序与原 R11 字节一致，终态报告与收集编号逐项对齐。874 项受管源码首尾一致，11 份材料逐项符合封存摘要，只读备份状态未变。资源已关闭，宿主、启动器和受管子进程均已退出。报告错误、守卫意外拒绝、真实 Provider 和接收端调用均为 0。[R11 封存输入](v1-local-candidate-2026-11-29.md#r11-执行副本目录与浏览器工装)

| 序号 | 失败用例 | 阶段、报告位置与原始观察 |
| ---: | --- | --- |
| 10 | `test_ai_original_text.py::test_test_pdf_changes_after_dispatch_reject_answer_and_retain_actual_usage` | call，`test_document_text.py:44`，`AssertionError`。PDF 索引在模型派发前返回 HTTP 503、`parser_timeout`，解析 8,859 ms，退出 125，已回收。 |
| 11 | `test_ai_original_text.py::test_test_pdf_frozen_contract_rejects_rehashed_structural_damage` | call，`test_document_text.py:44`，`AssertionError`。损坏注入前的 PDF 索引返回 HTTP 503、`parser_cleanup_failed`，解析 11,797 ms，stdout 899 B，该请求回执当时未确认退出。整轮资源最终已关闭。 |
| 3230 | `test_parser_runtime.py::test_clean_environment_isolated_imports_and_python_guard` | call，`parser_runtime.py:368`，报告异常类型 `Failure`。该行是监督器抛出 `ParserRunError` 的出口。进度和终态回执无本次底层错误码，触发原因待证。 |
| 5587 | `test_vehicle_binary_ingestion.py::test_same_raw_new_mapping_keeps_facts_and_original_snapshot_provenance` | call，`test_vehicle_binary_ingestion.py:242`，`AssertionError`。只读核对合成 SQLite，首次车型请求解析 4,156 ms、退出 0 并回收。更换映射后的第二次请求已保存原件，解析执行为 `not_started`，业务码 `vehicle_source_fetch_failed`，底层异常待证。 |

同序前 15 项的独立诊断全部通过，113 次解析均已回收。R11 默认终态保留上述四项失败。最初 Toyo 后默认轮次的第 8、9 项触发原因仍未知。本机通过基线仍为 R8，工程提交 `77eaa7045f0c2b59ec14c49912a4057bc87d0154` 的默认全量待验。[PDF 原始审计](v1-pdf-diagnostics-2026-11-29.md#r11-重启后默认顺序的原始审计) · [R8 终态](#2026-11-29-r8-本机候选默认全量通过)

| 条件跳过来源 | 用例 | 数量 |
| --- | --- | ---: |
| 缺 Toyo 独立实际捕获 | 759 | 1 |
| 缺 Round 38 只读备份 | 2498 | 1 |
| 缺专业 Golden 显式私有 HTTP 实跑目录 | 3481–3490、3550–3569、3652–3675 | 54 |
| 缺冻结 Dunlop 原件，原跳过描述按隐私规则略去 | 3677–3681 | 5 |

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,489 | `71c5f6e91027be5e29887d83d3ebcbbb5f9888bbc855ca278e732121ebee1c94` |
| `classification.json` | 232 | `d2eaefcbc15cfc55f54069ec0a3fc6e7a9d7deee0114369bc6860927e1469371` |
| `test-reports.json` | 3,252,805 | `99c75fcdad376948cb967c99f4daff273bb973cbe4d31f5c7d3368d83bf6926d` |
| `source-before.json` | 155,597 | `e83d32b37939db3b3671c6ed5a4d35b3c923cbf8941fbca11d66dc6d2aa16030` |
| `source-after.json` | 155,597 | `e83d32b37939db3b3671c6ed5a4d35b3c923cbf8941fbca11d66dc6d2aa16030` |
| `nodeids.json` | 1,110,182 | `0622f03041f585d8120e4552aa4540f462717c22180fc4e3865e86251aa58c42` |
| `subtest-reports.json` | 51,186 | `e716f8dee2048c4f56d2fdec6cb6d38a502a1bb7abff51fe77199bbe7d55c419` |
| `progress.jsonl` | 4,297,472 | `c075e46586ddde96f0ede0cd4c7d39fec7e5b96aa0bc3ecef1e2641a2ec8a12d` |
| `bootstrap.json` | 3,191 | `3b807f8897cbaa8b03d9786f00f61b099af2a7f96b7e97eff7b3fc552229a3b1` |
| `collection-reports.json` | 57,137 | `ea645f209dc111b9035d77436209adbf94ddff26a9f58296c547c8093fcc5282` |
| 启动器 `stdout.log` | 254 | `99d606ab853bf2e6d76759bd154950febdb2d060b09343c050e6e1f66a42b283` |

归档并核对进程退出后，解除三个指向同一槽内的测试 junction。已清理固定 R11 新运行槽及启动器槽，共 214,058 个文件、13,163,481,799 B。固定源码副本、候选 ZIP、三份冻结 PDF 与三个旧中断槽保留。

## 2026-11-30 R12 最新 main 默认全量终态

香港时间 09:43–12:44，以当前 `main` `a9f411c` 的工作区源码执行完整默认清单，未指定 `--targets`，槽 `.artifacts/v1-31d427/`。214 个模块的 6,138 个唯一用例全部结束并写出 teardown。终态为 **6,069 通过、8 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **3／1**，分类为 `raw_verdict_preserved`。369 个子用例通过。运行前置自检 15 项全部通过（13 次预期拒绝，未打开常规数据库，未触及外部网络），隐私自检通过且原始样本按合同省略。用例顺序与收集编号逐项对齐；本轮比固定 R11 多 3 项，均为 Safety Gate `1.0.1` 修订新增的用例：`test_safety_gate.py::test_complete_report_rejects_identity_structure_and_entity_changes` 的两个参数化变体与 `test_safety_gate_ai.py::test_blank_alert_date_preserves_weekly_evidence_and_is_unknown_in_pack`。

874 项受管源码首尾一致：`source-before.json` 与 `source-after.json` 同为 155,597 B、SHA-256 `12e2ec6388bb0c55af3318a5f50ba99733d49caccb1b743afb9cfe1f9c9411de`，`sources_stable` 为 true。只读备份状态未变。`resources_closed` 为 true：853 个受管子进程中存活数为 0，活动监听与保留的已关闭端点均为 0，宿主与启动器均已退出。报告错误、守卫意外拒绝、已知受阻 IPv6 探测和真实 Provider／接收端调用均为 0。

| 序号 | 失败用例 | 报告位置与类型 | 调用耗时 |
| ---: | --- | --- | ---: |
| 1 | `test_ai_original_text.py::test_selected_nonfirst_measurement_keeps_pdf_binding_analysis_and_report_exports` | call，`test_ai_original_text.py:110`，`AssertionError` | 122.8 s |
| 6 | `test_ai_original_text.py::test_test_pdf_stream_freezes_original_and_rechecks_permission_at_terminal` | call，`test_ai_original_text.py:195`，`AssertionError` | 43.9 s |
| 8 | `test_ai_original_text.py::test_test_pdf_changes_after_dispatch_reject_answer_and_retain_actual_usage` | call，`test_ai_original_text.py:248`，报告类型 `Failure` | 64.5 s |
| 823 | `test_continental.py::test_identical_uncoded_response_reuses_evidence_and_changed_input_is_quarantined` | call，`test_continental.py:185`，`AssertionError` | 32.8 s |
| 824 | `test_continental.py::test_new_source_executes_in_real_parser_child_and_telemetry_is_attributed` | call，`parser_runtime.py:368`，报告类型 `Failure` | 12.3 s |
| 843 | `test_goodyear.py::test_fixed_url_and_real_parser_child` | call，`parser_runtime.py:368`，报告类型 `Failure` | 22.2 s |
| 844 | `test_goodyear.py::test_thirteen_entry_archive_executes_own_source_after_install` | call，`parser_runtime.py:368`，报告类型 `Failure` | 32.7 s |
| 866 | `test_yokohama.py::test_fixed_source_and_actual_isolated_parser` | call，`parser_runtime.py:368`，报告类型 `Failure` | 13.4 s |

同轮按默认隐私合同只保留错误类型、文件与行号，不写底层响应码。4 项停在 `parser_runtime.py:368`，该行是监督器汇总后抛出 `ParserRunError` 的出口；同一 8.0 s 预算下该类边界的三份超时回执（`pid` 为空、子进程退出 0 但复核超时）见 [Safety Gate 超时回执](safety-gate-2026-11-13.md#2026-11-30-全量并行期间的周报索引解析超时)。

并发负载停止后，以同一源码和同一 8 个目标另开 `.artifacts/v1-31d427-diag8/` 复跑，**13 个用例全部通过、0 失败、0 跳过**，runner 退出码 0，`sources_stable` 与 `resources_closed` 均为 true，守卫意外拒绝 0。`result.json` 为 23,918 B，SHA-256 `08cc0283f636804cd74157a8f39b22f59d0f23a2a3093bbeb0eb699be5901190`。因此本轮 8 项失败在无并行负载下不可复现，归类为负载／并发敏感，而非确定性产品缺陷；未据此修改产品源码。

### PDF 索引、解析隔离与车型映射

| 追踪项 | 本轮观察 | 隔离或对照 |
| --- | --- | --- |
| PDF 索引两项 | 第 1、6 项落在 PDF 索引段，第 8 项落在派发后的拒绝与用量断言段；同轮 `test_document_text.py` 的 24 个索引相关调用全部通过，PDF 相关调用为 154 通过、3 失败 | 三项孤立复跑均通过（111.0、47.4／45.8、44.0／43.1／38.9／36.9 s），另有 R12 早前同序三项诊断 `.artifacts/v1-31d427-diag-pdf/` 7／7 通过（`result.json` 23,017 B，SHA-256 `fce6ada09cce33eebac19361228cda26012f6f75337eb29143154a78498cb957`） |
| 解析隔离 | 第 824、843、844、866 项均停在监督器出口 `parser_runtime.py:368`；第 823 项为同族的调用阶段断言。监督顺序、并发槽上限 2 与 8.0 s 固定预算的对应关系见[超时回执](safety-gate-2026-11-13.md#2026-11-30-全量并行期间的周报索引解析超时) | 四项孤立复跑分别用时 5.3、5.6、12.1、5.4 s 并全部通过 |
| 车型映射入库 | R11 失败的 `test_vehicle_binary_ingestion.py::test_same_raw_new_mapping_keeps_facts_and_original_snapshot_provenance` 本轮通过（16.0 s），该模块 21／21 通过；`test_vehicle_binary_*` 各模块无失败 | 默认全量内直接通过，无需隔离复跑 |

| 条件跳过来源 | 数量 |
| --- | ---: |
| 缺专业 Golden 显式私有 HTTP 实跑目录（`R76_REVIEW_ACTUAL_DIR`） | 54 |
| 缺冻结 Dunlop 原件，原跳过描述按隐私规则略去 | 5 |
| 缺 Round 38 只读备份 | 1 |
| 缺 Toyo 独立实际捕获 | 1 |

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,600 | `c861aa289479ee4942c101206f5eeb1f1c3d56143b80d088f3fce8229981c376` |
| `classification.json` | 232 | `d2eaefcbc15cfc55f54069ec0a3fc6e7a9d7deee0114369bc6860927e1469371` |
| `nodeids.json` | 1,110,733 | `25c6d45126b1d8f0eedbdafe6c07dd43adf15305fb60e0d3b1863e675532d5a1` |
| `progress.jsonl` | 4,308,315 | `b900f24d1b7b2f0d39b2cec7142b0bb850f4c58a341ef57e577fb3ded2a1e7c7` |
| `source-before.json`／`source-after.json` | 155,597 | `12e2ec6388bb0c55af3318a5f50ba99733d49caccb1b743afb9cfe1f9c9411de` |
| `bootstrap.json` | 2,949 | `31918ceaa2a3fc98aa21f2a33f7d6c593cc18d4a454261fcd3cfdfbd6d77a13c` |
| `selfcheck.json` | 2,019 | `4173d9f71783e7ab49d56da9969c33c11306fd040ce3518b6d4962873e774388` |
| `privacy-selfcheck.json` | 754 | `55c69a7b4affc2ef149b8feb53003e7036c87890eb30f68b23586a284843c91b` |
| `privacy-selfcheck-junit.xml` | 992 | `1f534743c4ecbd4fb8b64c6103a8bbde1e060cdcbdb5e1ab99fde6d150e80927` |

## 2026-11-30 R13 同源默认全量（外部并发负载下）

香港时间 13:05–16:20，在同一 `main` `a9f411c` 工作区源码上再执行一次完整默认清单，仍未传 `--targets`，槽 `.artifacts/v1-1504c0/`。`nodeids.json` 与 R12 字节一致（1,110,733 B、SHA-256 `25c6d45126b1d8f0eedbdafe6c07dd43adf15305fb60e0d3b1863e675532d5a1`），214 个模块的 6,138 个唯一用例全部结束并写出 teardown。终态为 **6,058 通过、19 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **3／1**，分类为 `raw_verdict_preserved`。369 个子用例通过，874 项受管源码首尾一致，只读备份未变，资源关闭，守卫意外拒绝与真实 Provider／接收端调用均为 0。

本轮与 R12 的差别只在负载来源：R12 与本轮客户端浏览器复验并行，R13 期间同机另有独立项目的 pytest 套件并发（14:57 出现过同步代理测试进程，见槽内 `external-load.json`，14,465 B、SHA-256 `0c4e6df8a3182023b2b94207147fe411553015f8f70c178cab88348035cd06bb`），桌面 CPU 占用约 19%。19 项失败全部集中在解析子进程相关的车型二进制模块，且都是采纳或夹具的解析请求未能完成：

| 报告位置 | 用例 | 数量 | 现象 |
| --- | --- | ---: | --- |
| `test_vehicle_binary_approval.py:314` | `test_review_and_later_consumption_recheck_original_q_not_only_new_hash` #5419–5421 | 3 | 采纳返回 `vehicle_source_fetch_failed`，未给出 `vehicle_raw_integrity_failed` |
| `test_vehicle_binary_approval.py:55`／`:58` | 同上 #5425–5428 与 `test_current_head_damage_cannot_be_hidden_by_valid_selected_snapshot` #5518–5519 | 6 | 基线采纳未达 `live`，或损失未落到 `source_quality_quarantined` |
| `test_vehicle_binary_consumers.py:80` | `test_binary_selected_damage_fails_before_policy_and_never_returns_partial_list` #5513、#5515（setup） | 2 | 夹具采纳未返回 `live` |
| `test_vehicle_binary_dispatch.py:65` | `test_binary_frozen_values_cannot_be_laundered_through_same_source_text_snapshot` 等 #5565–5568（setup） | 4 | 采纳结果无 provenance，夹具取索引时 `IndexError` |
| `test_vehicle_binary_garage_offline.py:139` | `test_integrity_damage_precedes_copy_reads_noops_and_all_revision_writes` 等 #5575、#5586（setup） | 2 | 夹具采纳断言失败 |
| `parser_runtime.py:368` | `test_reconstructed_old_nine_keeps_json_and_rejects_pdf` #5820 | 1 | 监督器汇总后抛出 `ParserRunError` 的出口，报告类型 `Failure` |
| `test_vehicle_pdf_runtime.py:78` | `test_pdf_errors_cross_only_as_fixed_safe_codes` #5823 | 1 | PDF 错误码断言 |

17 项对应 `parser_executions` 中无回执的 `not_started` 行，错误码统一为 `vehicle_source_fetch_failed`：`adapter.fetch()` 在隔离解析阶段抛错后被 API 归一化到该错误，回执因此为空。只读汇总本轮 1,398 个测试库中的 282 条已完成解析回执，`elapsed_ms` 中位数 **4,813 ms**、P90 6,907 ms、P95 **7,578 ms**、P99 8,266 ms、最大 8,516 ms，而监督预算固定为 **8,000 ms**（`TIMEOUT_SECONDS`）。同一时段提交的 17 次失败解析没有任何回执，与预算被前置换算耗尽一致。[前置开销与分布](v1-parser-copy-timing-2026-11-29.md#2026-11-30-r13-解析前置开销与-elapsed-分布)

并发负载停止后，以同一源码单独复跑本轮失败的 5 个模块（`test_vehicle_binary_approval.py`、`test_vehicle_binary_consumers.py`、`test_vehicle_binary_dispatch.py`、`test_vehicle_binary_garage_offline.py`、`test_vehicle_pdf_runtime.py`），**136 个用例全部通过、0 失败、0 跳过**，runner 退出码 0，`sources_stable` 与 `resources_closed` 均为 true。`result.json` 为 23,137 B，SHA-256 `80b55438ed51c9ffa8fae214cf062bd01978a112179f31233b6b0c9149c65664`。

同一源码在两轮不同负载下分别为 8 项与 19 项失败，失败项互不相同，而单独复跑均全绿；结合 8.0 s 固定预算与每次解析约 2.1–2.7 s 的空闲前置拷贝／校验开销，本轮把结论收敛为「解析预算边界不足以吸收桌面并发负载」，**未修改产品源码**，修订方案与实测见解析前置开销一节。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,602 | `009331126c09f118d1fbb89a433a019a0668914624eb7a026c8ade1aa9670c2f` |
| `classification.json` | 232 | `d2eaefcbc15cfc55f54069ec0a3fc6e7a9d7deee0114369bc6860927e1469371` |
| `progress.jsonl` | 4,308,903 | `f047d627a30421f0ac0f4b82293de3064afc9058d4a92232d1cd3774a9a3dd6c` |
| `nodeids.json` | 1,110,733 | `25c6d45126b1d8f0eedbdafe6c07dd43adf15305fb60e0d3b1863e675532d5a1` |
| `source-before.json`／`source-after.json` | 155,597 | `12e2ec6388bb0c55af3318a5f50ba99733d49caccb1b743afb9cfe1f9c9411de` |
| `bootstrap.json` | 2,949 | `897f7c7f13c44566037c5ad591148afbfbf6163c391ee9adce3b334e467623a7` |
| `selfcheck.json` | 2,019 | `274292f17059657daa8090363db4b5eb6cb22e744001b753107b2a6cbc17d1ee` |
| `privacy-selfcheck.json` | 754 | `d2b5705a2bc919c93a6b7b11d446451c8d91bff963dbc9c905b1fe598cc109e8` |

## 2026-11-30 R14 解析预算修订后的默认全量

18:48–21:00 在预算修订后的源码上执行默认全量（未传 `--targets`，槽 `.artifacts/v1-975da6/`）。修订内容为 `TIMEOUT_SECONDS` 8.0 → 10.0、新增 `QUEUE_SECONDS = 10.0` 并把取槽等待移出执行预算，详见[前置开销与修订](v1-parser-copy-timing-2026-11-29.md#2026-11-30-r14-解析预算与取槽边界修订)。6,138 项全部结束，终态 **6,076 通过、1 失败、61 条件跳过、0 未完成**，runner 退出码 3，`sources_stable` 与 `resources_closed` 均为 true，874 项受管源码首尾摘要一致（`60c0745890b233c5ba559692d7d6dfb25816c30a1373ae932f5d6e2875cd436f`）。全程 2 小时 12 分，比 R13 的 3 小时 15 分缩短约一小时，差额主要来自不再反复等待 8 秒超时。

唯一失败是 `test_reparse.py:145` 的部署目录断言仍期待 `timeout_seconds == 8`，与修订后的 10 不符（`Failure`，报告按隐私契约省略消息）。该断言属本次修订遗漏；修正为 10 后单独复跑 `test_reparse.py` 为 **34／34 通过**、退出码 0（`result.json` 22,516 B、SHA-256 `9f2c4082af7ec86f80137e205d018fd316fa0b108b50bc91659506612715f680`）。

R12／R13 的失败面在本轮全部转绿：PDF 索引 8 项全过；车型二进制的 approval、consumers、dispatch、garage_offline 与 `test_vehicle_pdf_runtime.py` 均无失败；`parser_runtime.py:368` 的监督器出口未再出现。修复该断言后以同一源码重跑 R15，终态见下节。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,599 | `d40c64e8c668a3ce59bf44e75faab32c3a1ed88f2f265aa6a05256ccbc3ea57a` |
| `progress.jsonl` | 4,306,682 | `054f118b3dae9a5d71c46ff885abbf55d139d2b33038a446d136c2d05942e8f6` |
| `nodeids.json` | 1,110,723 | `45a09b78bc4ae2768c21e10f2e48194f946caca587f30d05c168c4fce2adaf34` |
| `source-before.json`／`source-after.json` | 155,597 | `60c0745890b233c5ba559692d7d6dfb25816c30a1373ae932f5d6e2875cd436f` |
| `selfcheck.json` | 2,019 | `2f68eabebb88f502840efbc7c76acd63df5f9ccda5b519288bae686f792d2677` |
| 单模块复跑 `result.json` | 22,516 | `9f2c4082af7ec86f80137e205d018fd316fa0b108b50bc91659506612715f680` |

## 2026-11-30 R15 修订后的干净默认全量

21:02–23:50 以同一修订源码（含修正后的部署目录断言）再跑默认全量，槽 `.artifacts/v1-f4fc82/`。6,138 项全部结束，终态 **6,076 通过、1 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 3／1，`sources_stable`、`resources_closed`、只读备份未变均为 true，守卫意外拒绝与真实 Provider／接收端调用 0。全程 2 小时 48 分。

唯一失败为 `test_recall_parser_releases.py:160` 的 `assert all(row['data_state'] == 'live')`，发生在 A→B→A 部署切换后重新查询时，耗时 57.6 秒：有查询未返回 `live`。该用例在 R14 与 R12／R13 均通过；R14／R15 期间同机另有一个 19:01 启动的独立自动化进程，单独复跑该模块为 **16／16 通过**、退出码 0（3.7 分钟，`result.json` 22,534 B、SHA-256 `220127d2cb74b518523842b72ecdeb5ae2db4dfff42253ceb346294296174a3a`），与 R12／R13 的负载敏感失败同类，未定位到产品缺陷。

R14 的部署目录断言在本轮通过；R12／R13 记录的 PDF 索引与车型二进制解析失败面，在 R14／R15 两轮均未复现。R15 之后只删改 `test_parser_runtime.py` 中一处注释并同步 `REVIEWED` 摘要（行为未变），以最终字节复跑 `test_parser_runtime.py` 为 **49／49 通过**、runner 退出码 0（`result.json` 23,676 B、SHA-256 `6cf907aac862ae4a9df2139cabc91c80e668c9b4133b47b001eb75aaf591ea7e`）。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,600 | `8aacf9123f4dbe2a47f04975bf3c8d3789c73e3e617e21fdb95ed1f701f795c8` |
| `progress.jsonl` | 4,306,873 | `68d5f8475851d9ad430510716bc9b4a4ee007f6e9587eece2e9a1df0a3f79f5c` |
| `nodeids.json` | 1,110,723 | `45a09b78bc4ae2768c21e10f2e48194f946caca587f30d05c168c4fce2adaf34` |
| `source-before.json`／`source-after.json` | 155,597 | `6a2d2de9e0c8280de23abe530af72a04e2167264dee9b69b712514c8a5dc4d65` |
| `selfcheck.json` | 2,019 | `54e8dea2cb6f15cac1f15182fe3cf64ee4b5ee3abef93c75c377337c091e7acf` |
| 单模块复跑 `result.json` | 22,534 | `220127d2cb74b518523842b72ecdeb5ae2db4dfff42253ceb346294296174a3a` |

## 2026-12-01 R16 修订后的默认全量全绿

00:20–02:32 在 `d9903f3`（预算修订已提交）上执行默认全量，未传 `--targets`，槽 `.artifacts/v1-bc2451/`。6,138 项全部结束，终态 **6,077 通过、0 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **0／0**，分类 `raw_verdict_preserved` 且 `not_a_full_suite_pass` 为 false。`sources_stable`、`resources_closed`、只读备份未变均为 true，874 项受管源码首尾摘要一致（`b4c0ee22abeb10f1017da0593f70d08efd207c481c556ae6c226aa1c1ffbfa3d`），守卫意外拒绝与真实 Provider／接收端调用 0，369 个子用例全部通过。全程 2 小时 11 分，是 R8（6,072／0／61／0）之后第一轮零失败的默认全量。

同一轮 1,398 个测试库共 309 条解析执行记录：308 条 `completed`，1 条 `failed/vehicle_pdf_revision_unreviewed`（负向路径的预期拒绝）。308 条已完成回执的 `elapsed_ms` 为最小 2,203、中位 **2,969**、P90 3,062、P95 **3,110**、P99 3,288、最大 **5,000** ms，≥7,000 ms 为 0。与 R13 的 282 条（中位 4,813、P95 7,578、8 条 ≥8,000）相比整体显著下移；需注明两轮负载条件不同（R13 有外部并发项目，本轮基本空闲），不是受控 A/B，只作同一预算边界的分布记录。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,598 | `fe4d4f46c4249f6f5cd70a9c55247b6b771c9507c380c88526535bd4d710d135` |
| `progress.jsonl` | 4,306,635 | `2c13c8dc27dc85d79b5dd1bc0d9843bda1c0b0403c7be1b43b0f9d7676b27177` |
| `nodeids.json` | 1,110,723 | `45a09b78bc4ae2768c21e10f2e48194f946caca587f30d05c168c4fce2adaf34` |
| `source-before.json`／`source-after.json` | 155,597 | `b4c0ee22abeb10f1017da0593f70d08efd207c481c556ae6c226aa1c1ffbfa3d` |
| `selfcheck.json` | 2,019 | `8d7e7dfe28cc679dd7ed1cf67d27c96ffb968794da483a5304c85d3cf830516a` |
| `classification.json` | 232 | `c2a108fc77bbab76d0806e3c16414995e33c044dc6d9940d9599cbbedec5fbd4` |
| 解析回执分布 | 472 | `97b21518d9374ae8d1db35f0a16686ea60da7dd38f1ed52b25dc989976b1bd40` |

## 2026-12-01 R17 交付前源码上的零失败默认全量

03:14–05:10 在 `009582e`（含实时验收脚本修复与文档）上执行默认全量，未传 `--targets`，槽 `.artifacts/v1-7f76fb/`。6,138 项全部结束，终态 **6,077 通过、0 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **0／0**，分类 `raw_verdict_preserved`、`not_a_full_suite_pass` 为 false。`sources_stable`、`resources_closed`、只读备份未变均为 true，874 项受管输入首尾摘要一致（`9c7f12bf022b350540bc0a6af1c83713f4b7ff03134e02181548985043d70fbe`，含上一轮脚本改动），守卫意外拒绝与真实 Provider／接收端调用 0，369 个子用例全部通过。全程 1 小时 56 分，是 R16 之后连续第二轮零失败默认全量。

同轮 1,398 个测试库共 309 条解析执行记录：308 条 `completed`，1 条 `failed/vehicle_pdf_revision_unreviewed`（负向样例的预期拒绝）。308 条已完成回执的 `elapsed_ms` 为最小 2,062、中位 **2,657**、P90 2,750、P95 **2,813**、P99 2,968、最大 **3,187** ms，≥7,000 ms 为 0，比 R16 的 2,969／3,110／5,000 更低（两轮均为基本空闲，差异在正常波动范围）。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,598 | `873ff150e6dec64438c376c2508840901e6b9fe992ae12baf2174ba64dd74436` |
| `progress.jsonl` | 4,306,511 | `c0926f6d401550a5dc4fc53722eff2bc12cdf31c3c91eab0cb88604477649023` |
| `nodeids.json` | 1,110,723 | `45a09b78bc4ae2768c21e10f2e48194f946caca587f30d05c168c4fce2adaf34` |
| `source-before.json`／`source-after.json` | 155,597 | `9c7f12bf022b350540bc0a6af1c83713f4b7ff03134e02181548985043d70fbe` |
| `selfcheck.json` | 2,019 | `9621df5d218a088fec23f5e03ab20279ce1f2c7ce89b4368db8fc15e85bdcd67` |
| `privacy-selfcheck.json` | 754 | `2e499939097b4c24ad9921a83d71eee661dd4d53b9b23136fd01fb48d6876cf7` |
| `classification.json` | 232 | `c2a108fc77bbab76d0806e3c16414995e33c044dc6d9940d9599cbbedec5fbd4` |
| 解析回执分布 | 472 | `7d06a47f9666469c9e5847d4cb260e7d8950b67a1a1e979eb3aa1e569f40156f` |

## 2026-12-01 R18 交付提交上的零失败默认全量

08:43–11:55 在 `f872b42`（报告与知识验收脚本修正后）上执行默认全量，未传 `--targets`，槽 `.artifacts/v1-cc178e/`。6,138 项全部结束，终态 **6,077 通过、0 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **0／0**，分类 `raw_verdict_preserved`、`not_a_full_suite_pass = false`。同日 06:0x 的首次 R18 尝试在 5,567 项处因人工暂停中止、未成终态，其槽已清理，不计入本结果。

- 输入一致性：`source-before.json` 与 `source-after.json` 各 155,597 B，SHA-256 同为 `2676688dd27bd3cf138fdfb0868bfb641a9ab51c9ff9b6a6fae0c819fca8671b`，874 个托管文件前后一致。
- 资源关闭：`resources_closed = true`，`active_listeners = 0`，`retained_closed_endpoints = 0`，子进程 live 数 0；`raw_nonselfcheck_denials = 0`，`normal_database_started = false`，`real_provider_or_receiver_calls = 0`。
- 守卫：R70 记录外部网络 0、子进程尝试 0、普通数据库 0，14 个私有引擎、30 次本地 socketpair；selfcheck 15 项全过（其中 13 项为预期拒绝）。
- 子进程：861 个，845 个正常退出；9 个 125、2 个 61、1 个 `3221225540`、1 个 73 均为既有探针用例的预期退出。
- 跳过来源：54 个 setup 跳过全部来自真人 Golden 三模块（review 24、checks 20、bindings 10），7 个 call 跳过来自 `test_professional_tire_identity` 5 个、`test_identity_migration` 与 `test_brand_adapters` 各 1 个，均为私有原件缺失的条件跳过。
- 子测试 369 通过、0 失败。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,598 | `9196299f569c118b7a689306f668549f0bf963a649cb068e22e3616810b4079b` |
| `progress.jsonl` | 4,306,679 | `d41f0bca5f93dbee66c65ab0c178be2f843cb5c9fe16bff1f2866b10bf1203e0` |
| `nodeids.json` | 1,110,723 | `45a09b78bc4ae2768c21e10f2e48194f946caca587f30d05c168c4fce2adaf34` |
| `source-before.json`／`source-after.json` | 155,597 | `2676688dd27bd3cf138fdfb0868bfb641a9ab51c9ff9b6a6fae0c819fca8671b` |
| `selfcheck.json` | 2,019 | `f7455da4b7d67ab2d0a3cdfe4b72a2f1f0375ca4430a386ec539e3eb0edfdadf` |
| `privacy-selfcheck.json` | 754 | `85d261a03fbf0bccaf9e20a24428f06c4eee8ecf896af0dd272f6b964316f5c7` |
| `classification.json` | 232 | `c2a108fc77bbab76d0806e3c16414995e33c044dc6d9940d9599cbbedec5fbd4` |
| `r75/literal-oracle.json` | 54,737 | `f45950d5986a414f56c770061fefaa5147a50dc3803e8d0b1143d259e8f930ae` |
| `junit.xml` | 924,340 | `674acef90623916f8edb9c1cf5ead50c28f2071b14aa06cd01df3304ac72d31a` |

## 2026-12-01 R19 默认全量：车身二进制边界 4 项失败（`d447550`）

13:05–16:23 在 `d447550`（Pirelli 验收修复、封存回执之后）上执行默认全量，未传 `--targets`，槽 `.artifacts/v1-6916d7/`。6,138 项全部结束，终态 **6,071 通过、4 失败、63 条件跳过、0 未完成**，runner／pytest 退出码 **3／1**。

- 输入一致性：`source-before.json` 与 `source-after.json` 各 155,597 B，SHA-256 同为 `7c528e2e03cff68ccd7ab0c67094fd7c5b5117dea1c6aca9bd616ab126e82134`，874 个托管文件前后一致。
- 资源关闭：`resources_closed = true`，子进程 live 数 0；`raw_nonselfcheck_denials = 0`，`normal_database_started = false`，`real_provider_or_receiver_calls = 0`；运行结束后另查本机无本仓库遗留 Python 进程。
- 守卫：selfcheck 15 项全过（13 项为预期拒绝），运行期只读备份校验通过。
- 子进程：857 个，838 个正常退出；2 个 61、12 个 125、1 个 `3221225540`、1 个 73 等均为探针用例的预期退出。
- 子测试 369 通过、0 失败。

### 失败明细

| 用例（按收集顺序） | 相位 | 耗时 | 失败位置 |
| --- | --- | ---: | --- |
| `structured_pending-baseline` | call | 48.3 s | `tests/test_vehicle_binary_approval.py:58` |
| `wrong_scope-quarantine` | call | 33.1 s | `tests/test_vehicle_binary_approval.py:55` |
| `wrong_scope-baseline` | call | 37.3 s | `tests/test_vehicle_binary_approval.py:55` |
| `damaged-quarantine` | call | 22.1 s | `tests/test_vehicle_binary_approval.py:55` |

四项同属 `test_vehicle_binary_review_boundary.py::test_each_original_has_its_own_two_purpose_gate_for_get_and_both_actions`（8 个参数化中的第 4–7 个）。第 55 行断言首次 adopt 的 `data_state == 'live'`，第 58 行断言第二次 adopt 的 `reason == 'source_quality_quarantined'`；失败时显然是车身实时查询返回了非 live 状态或不同原因。按隐私契约，`junit.xml` 只保留文件与行号，不保留断言文本。

### 复现情况

单独运行该模块两次均为 **25／25 通过**（770.4 s、800.5 s），说明不是确定性缺陷；失败集中在同一模块的连续参数化区间（第 4–7 个），首个与末个用例通过，更像一次约两分钟的过程内瞬时不可用（解析子进程取槽、来源状态或质量判定），而不是断言本身写错。该失败已在 `test_vehicle_binary_approval.py`＋`test_vehicle_binary_review_boundary.py` 的联合运行中复现（35 分 13 秒，**4 失败、50 通过**），失败位置与全量一致：`approval.py:55` 得到 `source_unavailable` 而非 `live`，`approval.py:58` 得到 `vehicle_source_fetch_failed` 而非 `source_quality_quarantined`。也就是说失败发生在车身来源抓取阶段，`vehicles.py` 用兜底 `except Exception` 把它记成通用原因。随后又做了两次带临时诊断的联合复跑：一次 **1 失败／53 通过**（仍是 `approval.py:55` 的 `source_unavailable`），一次 **54 全部通过**。三次联合运行的失败数分别是 4、1、0，说明这是低频间歇问题，而不是固定顺序下必然出现。

临时诊断在两个可能吞掉异常的位置打印类型与原因（`adopt` 抓取的兜底 `except`、不可用响应的 `run.reason`），但只在失败时才会触发；唯一一次有诊断运行的失败没有打印，说明这次不可用不是由“抓取抛异常”这一条路径产生的，至少还存在另一条（来源准入或部署选择）路径。诊断代码已还原，产品源码未改动。

已排除的假设：

- 冻结的 SU7 原件缺失：`.artifacts/r81-source-and-regression-1e21a0bd37e447c39c7b934ead5a299f/xiaomi-first-generation-2.pdf` 仍在，3,240,150 B，SHA-256 `0ab99809…` 与登记一致；且原件缺失会让该模块整批失败，而不是 4/8。
- 断言写错：同一模块单独运行两次都是 25／25 通过，联合运行也有整轮全过的情况。

根因仍未定位。要拿到具体原因，需要在一次复现失败的运行里保留 `run.reason`；这需要带诊断的全量或联合复跑，成本约 35 分钟一次，本轮先按实际失败记录，不做无证据的行为修改。

### 跳过来源

63 项 = 54 个 setup 跳过（真人 Golden 三模块：review 24、checks 20、bindings 10）＋ 9 个 call 跳过（`test_professional_tire_identity` 5、`test_identity_migration` 1、`test_brand_adapters` 1、`test_pirelli` 2）。其中 Pirelli 的 2 项因本轮清理删除了 `.artifacts/pirelli/research/` 下的独立实时捕获而跳过；该目录不在 AGENTS.md 冻结清单内，历史文档也把"Pirelli 独立实时捕获缺失"记为条件跳过，恢复需重新做一次经授权的实时采集。

### 结论

本轮不能声明全量通过：4 项真实失败已保留，未修改断言或跳过它们。R18 的零失败结果仍成立，但它停在 `f872b42`，不能代表 `d447550`。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,600 | `5bd52f6e25313954bd8ab65ceb402fed5edca8189ab965466b488dd14694b2ff` |
| `progress.jsonl` | 4,307,893 | `2e6fcfabdb34c030bf1752b82b04ed084b363d51617bad1d003dc6147099f6f1` |
| `nodeids.json` | 1,110,723 | `45a09b78bc4ae2768c21e10f2e48194f946caca587f30d05c168c4fce2adaf34` |
| `source-before.json`／`source-after.json` | 155,597 | `7c528e2e03cff68ccd7ab0c67094fd7c5b5117dea1c6aca9bd616ab126e82134` |
| `selfcheck.json` | 2,019 | `bf82bd86562c254c0d22baeea5b4678f739291734974d52c9f3a2ca43fb872e1` |
| `privacy-selfcheck.json` | 754 | `38e9f178fbaa141c135590dc698f37cd7f09a28e8be8c61abd3580be051589af` |
| `classification.json` | 232 | `d2eaefcbc15cfc55f54069ec0a3fc6e7a9d7deee0114369bc6860927e1469371` |
| `junit.xml` | 925,218 | `92943c73f8e6ffebd749f4b0ee601618dde832e9f1491af453c8729b3ef5ed60` |

## 2026-12-02 R20 默认全量：两模块 5 项间歇失败（`a124f69`）

21:26–00:10 在 `a124f69`（R19 记录提交）上执行默认全量，未传 `--targets`，槽 `.artifacts/v1-94b9be/`。6,138 项全部结束，终态 **6,070 通过、5 失败、63 条件跳过、0 未完成**，runner／pytest 退出码 **3／1**。

- 输入一致性：`source-before/after` 各 155,597 B，同一 SHA-256 `9630d5e83b82b8ddb5e20266d14c17618ebd333a89308ab1ab005e79fbd657bc`，874 个托管文件前后一致。
- 资源关闭：`resources_closed = true`，子进程 821 个、live 0，`active_listeners = 0`；守卫意外拒绝 0，真实 Provider 调用 0，正常数据库未启动；只读备份绑定前后未变。
- 守卫：selfcheck 15 项全过；子测试 369 通过。

### 失败明细

| 用例 | 相位 | 失败位置 |
| --- | --- | --- |
| `test_original_text_retrieval.py::test_pdf_source_attribution_precedes_region_and_region_filters_apply_before_candidates` | call | `test_original_text_retrieval.py:58` |
| `test_original_text_retrieval.py::test_equal_pdf_fusion_scores_use_declared_publication_date_before_pagination` | call | `test_original_text_retrieval.py:54` |
| `test_original_text_retrieval.py::test_pdf_publication_receipt_integrity_is_checked_before_query_dispatch` | call | `test_original_text_retrieval.py:311` |
| `test_golden_release_gate.py::test_valid_legacy_vehicle_is_not_exempted_from_human_golden_gate` | call | `test_golden_release_gate.py:201` |
| `test_golden_release_gate.py::test_reviewed_vehicle_structure_runs_without_claiming_sku_merge_coverage` | call | `test_golden_release_gate.py:225` |

失败位置分别是：检索模块的“构建完成状态”断言（58）、计划断言（54）、材料捕获 201（311）；Golden 门禁模块的评估创建 201（201）与评审 201（225）。

### 复现情况

这两个模块**单独一起运行 57／57 全部通过**（1,018.5 s），说明与 R19 的车身二进制失败一样是间歇性的：同一份源码、同一台机器，单独跑全绿，混在全量里偶发失败。

本轮全量期间，前 70 项恰好与我对 Safety Gate 索引的抓取、解析脚本同时进行（21:24–21:36）；检索模块的失败正落在这个窗口。Golden 门禁用例失败发生在 22:1x，当时只有一次 20 秒的时钟测量。结合 R19 在基本空闲时出现车身边界失败，这些失败更像时序／负载敏感的环境抖动，而不是确定性缺陷；两次运行失败面完全不同，单模块都能通过。

### 结论

连续两轮（R19、R20）在同一台机器、同一源码基线上都出现少量、不同面的间歇失败，且失败模块单独运行全绿。因此：

- 不能把 R20 声明为全量通过；5 项真实失败已保留，未改断言、未跳过。
- “全量全绿”的最近记录仍是 R18（`f872b42`，6,077／0／61／0）。
- 若要区分“环境抖动”和“真实回归”，需要一次无并发负载的干净全量；本轮结束后再跑一轮。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,600 | `d9f96a6798502503c15b63fde9109c8bace322956fbf37ad025f0415b89ce0d1` |
| `progress.jsonl` | 4,308,008 | `3f26fa387d6753d52d5f273063f10cca29886009071c9b82344c511196ba152a` |
| `nodeids.json` | 1,110,723 | `45a09b78bc4ae2768c21e10f2e48194f946caca587f30d05c168c4fce2adaf34` |
| `source-before.json`／`source-after.json` | 155,597 | `9630d5e83b82b8ddb5e20266d14c17618ebd333a89308ab1ab005e79fbd657bc` |
| `selfcheck.json` | 2,019 | `e335293380eb5569131a56a875c7dd36091c38f96738eda1e98ab945ded066a6` |
| `privacy-selfcheck.json` | 754 | `e05b73aeba7e5ff3602d40131992e5bf968d691eb49418efe2bad06782711541` |
| `classification.json` | 232 | `d2eaefcbc15cfc55f54069ec0a3fc6e7a9d7deee0114369bc6860927e1469371` |
| `junit.xml` | 925,316 | `02b12ff496ce9bb3d0ffc1e520b266ac7a25cdbe478693e3d6a60b731e338fcc` |

## 2026-12-02 R21 无并发负载下的干净默认全量（`f17ddcb`）

00:36–03:01 在 `f17ddcb`（R20 记录提交）上执行默认全量，未传 `--targets`，槽 `.artifacts/v1-235bf0/`。6,138 项全部结束，终态 **6,075 通过、0 失败、63 条件跳过、0 未完成**，runner／pytest 退出码 **0／0**。

- 背景：R19（`d447550`）4 项车身边界失败、R20（`a124f69`）5 项检索与 Golden 门禁失败，但两轮的失败模块单独运行都全绿（25／25、57／57）。R20 的失败窗口与本机并发抓取 Safety Gate 索引重叠；本轮全程只保留每十分钟一次的只读进度检查，没有其它并发命令。
- 输入一致性：`source-before/after` 各 155,597 B，同一 SHA-256 `9630d5e83b82b8ddb5e20266d14c17618ebd333a89308ab1ab005e79fbd657bc`，874 个托管文件前后一致。
- 资源关闭：`resources_closed = true`，子进程 861 个、live 0（845 个正常退出，其余为探针预期退出）；`active_listeners = 0`，无遗留监听端点。
- 守卫：selfcheck 15 项全过，`raw_nonselfcheck_denials = 0`，`other_unexpected_denials = 0`，正常数据库未启动，真实 Provider／接收端调用 0。
- 子测试 369 通过、0 失败。

### 与 R19／R20 的关系

同一份源码基线（`a124f69` → `f17ddcb` 仅文档变化）在三轮里得到三种结果：4 失败、5 失败、0 失败，而失败模块单独运行始终全绿。这支持“时序／负载敏感的环境抖动”解释，但**没有证明**根因：R19 失败时本机接近空闲，说明并发不是唯一条件。要在工程上消除它，需要先在一次失败运行里保留 `run.reason` 或失败断言文本，这仍待办。

### 结论

`f17ddcb` 上的默认清单为零失败，可代表当前交付提交；但跳过数从 R18 的 61 增至 63，差额是 Pirelli 的两个独立实时捕获回放用例（该捕获目录已被清理，恢复需重新做一次经授权的采集）。三轮结果必须一起看，不能只引用本轮。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,598 | `6e0c415f1b555e2aa142850522cfe198ec0d8bd145158dcfb31410fec537448c` |
| `progress.jsonl` | 4,306,914 | `6ca16268c6da982035c5e71efae9a6ba2b2f32e20349a0555cce0965d2c0de8d` |
| `nodeids.json` | 1,110,723 | `45a09b78bc4ae2768c21e10f2e48194f946caca587f30d05c168c4fce2adaf34` |
| `source-before.json`／`source-after.json` | 155,597 | `9630d5e83b82b8ddb5e20266d14c17618ebd333a89308ab1ab005e79fbd657bc` |
| `selfcheck.json` | 2,019 | `c644f40aeb519531d6eee3f208b054b4a5a0c27c182b141a45988472907889ff` |
| `privacy-selfcheck.json` | 754 | `c2f2d6fbbc990907840387ddae685598ec54bbeba1f23824e1fb944afb716013` |
| `classification.json` | 232 | `c2a108fc77bbab76d0806e3c16414995e33c044dc6d9940d9599cbbedec5fbd4` |
| `junit.xml` | 924,509 | `5bd4887f47206715a8ff1fb533873d69b2afe36fb0e80c8726ecaf922525a6ef` |

## 2026-12-02 R22 默认全量：解析运行时 2 项 `OSError`（`02f1253`）

03:56–06:10 在 `02f1253`（恢复 Pirelli 独立捕获后的记录提交）上执行默认全量，未传 `--targets`，槽 `.artifacts/v1-49817f/`。终态 **6,075 通过、2 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **3／1**。

- 跳过回到 **61** 项，与 R18 一致：Pirelli 两个独立捕获回放已恢复并纳入本轮（`test_pirelli` 114／114）。
- 输入一致性：`source-before/after` 各 155,597 B，同一 SHA-256 `9630d5e83b82b8ddb5e20266d14c17618ebd333a89308ab1ab005e79fbd657bc`，874 个托管文件前后一致。
- 资源关闭：`resources_closed = true`，子进程 859 个、live 0；守卫 selfcheck 全过，意外拒绝 0，真实 Provider 调用 0。

### 失败明细

| 用例 | 失败类型 | 位置 |
| --- | --- | --- |
| `test_parser_runtime.py::test_real_kernel_memory_and_cpu_limits` | `OSError` | `<external>:615`（call） |
| `test_parser_runtime.py::test_process_concurrency_never_exceeds_two` | `OSError` | `<external>:623`（call） |

两项都不是断言失败：JUnit 记录的类型是 `OSError`，位置被隐私过滤映射成 `<external>`，因此拿不到具体消息。同模块**单独运行 49／49 通过**（351.3 s），两项在全量里偶发失败、单独跑不复现。

### 子进程计数的旁证

runner 的子进程计数显示：`parser_probe.memory` 授权 1、启动 1（与用例期望一致）；`parser_probe.echo` **授权 5、启动 5**，而并发用例需要 6 个 echo 子进程（六次请求、三波、每波两个）。也就是说有一次子进程启动没有完成，且没有落入 `launch_failed.*` 计数。

这与 R19（车身边界 4 项）、R20（检索＋Golden 门禁 5 项）属于同一类现象：全量跑里偶发的系统级抖动，失败面每轮不同，单模块复跑全绿。本轮第一次把它定位到 `OSError` 和“少一个子进程”，但仍未取得消息，因此**根因保持未定位**，不改产品代码。

### 结论

- R22 不是零失败全量，2 项真实失败保留。
- 跳过数恢复为 61 项，Pirelli 捕获恢复生效。
- 最近零失败全量仍是 R21（`f17ddcb`，6,075／0／63／0）；本轮 2 项失败与 R21 的 63 项跳过之差正是恢复的两项捕获。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,495 | `4a1a0d8f7554e289b2938a5cde21d0ee1fa2f41bd1efa81b40ddf66b938eccbd` |
| `progress.jsonl` | 4,306,877 | `ff6a3416513812f1192032776e7bc8e8e9ed533204b72ae0d6c60ed518ea956f` |
| `nodeids.json` | 1,110,723 | `45a09b78bc4ae2768c21e10f2e48194f946caca587f30d05c168c4fce2adaf34` |
| `source-before.json`／`source-after.json` | 155,597 | `9630d5e83b82b8ddb5e20266d14c17618ebd333a89308ab1ab005e79fbd657bc` |
| `selfcheck.json` | 2,019 | `b83e427181b95691f7c12ac8c4bddbeb38fee803f29ff335a621343c52b4767e` |
| `privacy-selfcheck.json` | 754 | `156620dd96f4e058c68cb4d22e760675f8623fc248eccf569fbf586c36698172` |
| `classification.json` | 232 | `d2eaefcbc15cfc55f54069ec0a3fc6e7a9d7deee0114369bc6860927e1469371` |
| `junit.xml` | 924,460 | `96d05f7f874eea548e2b0c33a31cbf2deca943df3698e100262fc3ba17076f37` |

## 2026-12-02 R23 默认全量：零失败（`efb0512`）

07:19–09:55 在 `efb0512`（双向车库回执提交）上执行默认全量，未传 `--targets`，槽 `.artifacts/v1-591c34/`，用时 2 小时 36 分。

终态 **6,077 通过、0 失败、61 条件跳过、0 未完成**，runner 与 pytest 退出码均为 **0／0**。收集 6,138 项、实际执行 6,084 项、子测试 369 项全过；214 个模块。

- **四项计数**：6,077／0／61／0。
- **输入一致性**：`source-before` 与 `source-after` 各 155,597 B，同一 SHA-256 `9630d5e83b82b8ddb5e20266d14c17618ebd333a89308ab1ab005e79fbd657bc`，874 个托管文件前后一致；`sources_stable=true`。
- **资源关闭**：`resources_closed=true`；守卫 selfcheck 15 项全过；`other_unexpected_denials=0`、`raw_nonselfcheck_denials=0`、真实 Provider／Receiver 调用 0、正式数据库未启动、IPv6 探测 0。
- **跳过来源**：61 项全部是条件跳过（setup 阶段 54、call 阶段 7），原因按隐私策略只记安全类别，明细在 `test-reports.json`。
- **子进程**：run 阶段 3,444 次受管子进程计数，全部 `authorized` 与 `started` 成对相等。

### 解析运行时两个探针

R22 里偶发失败的两项本轮全过，且子进程计数补齐：

| 探针 | 授权／启动 | 说明 |
| --- | --- | --- |
| `parser_probe.echo` | 6／6 | 并发用例需要 6 个 echo 子进程，R22 只有 5／5 |
| `parser_probe.memory` | 1／1 | 真实内存上限探针 |
| `parser_probe.cpu` | 1／1 | 真实 CPU 上限探针 |

R22 的“少一个 echo 子进程”在本轮不再出现，说明那次是全量环境下的偶发抖动，不是稳定缺陷；根因仍未定位，本轮不改产品代码。

### 回执

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,598 | `4a4597f08398645e4ea7d318dd8597e3b5bb7f82697d2aaf869fd7ad3cd6c39a` |
| `junit.xml` | 924,264 | `e8dff2058c7054685d8ce9610a6562f5ddf86561c3caf355ef028cc148091986` |
| `progress.jsonl` | 4,306,620 | `75d6245181bc5fb1eb609d862498c2f448d115a4ae2ce443753aee349f383350` |
| `source-before.json`／`after` | 155,597 | `9630d5e83b82b8ddb5e20266d14c17618ebd333a89308ab1ab005e79fbd657bc` |
| `test-reports.json` | 3,253,306 | `6f30f6f0896ff765ccf12a7e401601c61d4698a863b87e082ab711b61db5b2f0` |
| `nodeids.json` | 1,110,723 | `45a09b78bc4ae2768c21e10f2e48194f946caca587f30d05c168c4fce2adaf34` |

### 结论

- R23 是零失败全量，刷新零失败基线（R21 `f17ddcb` 6,075／0／63／0 之后）。
- 解析运行时两项在 R19、R20、R22 出现过的偶发失败，本轮未复现；根因仍未定位，继续按“保留实际失败、不改未证实代码”的口径跟踪。

### 直接 pytest 的旁证（诊断，不是验收）

为定位 R22 的 `OSError`，单独用 pytest 跑这两项（不经 runner 的守卫）时，`test_real_kernel_memory_and_cpu_limits[cpu]` **稳定失败**，但失败形态不同：实际拿到 `parser_timeout`，用例期望 `parser_crashed`。也就是说在守卫之外，Job 对象的每进程 CPU 时间上限没有在 15 s 预算内终止自旋子进程，监督者先到期限。

同一用例在 runner 里（R23）通过，说明这两项对“子进程创建与 Job 归属”的执行路径敏感：`OSError` 很可能来自 Job 对象创建／赋值／终止这一段（`parser_limits.py` 里这几处都直接 `raise OSError(...)`）。

进一步用同一支探针直接驱动 `parse_isolated`，拿到三组实测：

| 条件 | 结果 | 说明 |
| --- | --- | --- |
| 直接跑，不复制源码 | `parser_crashed`，退出码 `0xC0000044`（`STATUS_QUOTA_EXCEEDED`），`elapsed_ms` 9,031 | Job 的每进程 CPU 上限确实生效，自旋约 5 秒后被内核终止 |
| 按 pytest 夹具把源码复制到临时目录再跑 | `parser_crashed`，退出码相同，`elapsed_ms` 11,953 | 前置复制把耗时推到 12 秒，离 15 秒上限只剩 3 秒 |
| pytest 里跑（同一夹具） | `parser_timeout` | 多出的开销把总时长顶过 15 秒，监督者先到期限 |

也就是说这项用例本身就贴着预算边缘：前置的封存复制约 3.5 秒、CPU 配额固定 5 秒，合计对 15 秒上限余量很小；机器一忙，期望的 `parser_crashed` 就变成 `parser_timeout`。这解释了这一类“单独跑也偶发、全量里偶发”的抖动形态，也提示生产侧 10 秒墙钟预算与 5 秒 CPU 配额叠加时同样容易触发超时分支（仍是受控失败，不是越界）。

仍未取得 `OSError` 的调用栈，因此不改产品代码；后续若要收口，应在守卫下反复跑单项并保留首个完整 traceback。

## 2026-12-02 R24 默认全量：3 项 `OSError`（`15dc212`）

10:16–12:36 在 `15dc212` 上执行默认全量，未传 `--targets`，槽 `.artifacts/v1-343cee/`，用时 2 小时 20 分。终态 **6,074 通过、3 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **3／1**。

- 输入一致性：`source-before`／`after` 各 155,597 B，同一 SHA-256 `9630d5e8…`，874 个托管文件一致。
- 资源关闭：`resources_closed=true`；selfcheck 全过；意外拒绝 0、真实 Provider 调用 0；`parser_probe.echo` 6／6、`memory` 1／1。

### 失败明细

| 用例 | 阶段 | 耗时 | 类型 | 位置 |
| --- | --- | ---: | --- | --- |
| `test_original_text_retrieval.py::test_equal_pdf_fusion_scores_use_declared_publication_date_before_pagination` | call | 43.4 s | `OSError` | `<external>:623` |
| `test_vehicle_binary_knowledge.py::test_hybrid_query_permission_cannot_authorize_different_actual_inputs` | setup | 0.9 s | `OSError` | `<external>:615` |
| 同上（另一参数） | setup | 0.9 s | `OSError` | `<external>:615` |

这三处与 R22 的两次失败用的是**同一对位置**（`<external>:615`／`:623`），跨四个模块出现，说明不是某个适配器或解析器的问题，而是共享的底层操作。

### 已排除与待验证

- 单独复跑检索用例 3 次全过（每次约 97–100 秒），说明它依赖全量环境。
- 反查两套 site-packages 与标准库后，没有哪个文件在第 615 与 623 行同时带 `raise`，所以这是两个不同文件的抛错点，不是同一函数的两处分支。
- 仓库内 `apps/api/tire_api/db.py` 恰好是 625 行，615 行是 `with self.engine.begin() as connection:`（SQLite `BEGIN IMMEDIATE`／PG advisory lock 之前），623 行是 `engine.dispose()`；与“setup 阶段 0.9 秒失败”和“调用阶段长耗时后失败”的形态对得上。**这目前只是行号巧合的假设，没有 traceback 证据**，据此不改任何代码。
- 两个 `test_vehicle_binary_knowledge` 的失败都发生在 setup，说明失败点在夹具建库阶段，而不是用例断言。

### 回执

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,599 | `d744ea7841c556b99044f1067934e83f0f81431a4517f5fa9a9a65665714fccc` |
| `junit.xml` | 924,638 | `dcb747f3f1f19b65e191cf7b5d56681e861ecbade7d8c9692113e000e9ca77e6` |
| `progress.jsonl` | 4,306,685 | `8ad39e58f0f8765ac044af72dbae5766f192ca529705dc7d854c1d4f16b04ba7` |
| `test-reports.json` | 3,253,879 | `c14246621a952210600f56a7440e5478576fc62d9151d3eb780bcffde670494c` |

### 结论

R24 不是零失败全量，3 项真实失败保留。R23（`efb0512`）与 R24（`15dc212`）的源码只差文档，前者 0 失败、后者 3 失败，说明这类 `OSError` 与代码内容无关，是环境／时序相关的偶发；根因仍待 traceback 定位。

## 2026-12-02 R25 默认全量：4 项 `OSError`，且都是快速失败（`15dc212`）

12:56–15:20 在 `15dc212` 上执行默认全量，槽 `.artifacts/v1-15ae14/`，用时 2 小时 24 分。终态 **6,073 通过、4 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **3／1**。

- 输入一致性：`source-before`／`after` 各 155,597 B 同一 SHA-256 `82ff71d9…`，874 个托管文件一致；`resources_closed=true`；selfcheck 全过；意外拒绝 0、真实 Provider 调用 0、正式库未启动。
- 解析子进程探针全部成对：echo 6／6、crash 2／2、hang 2／2，其余 memory／cpu／stderr／malformed／nonfinite／environment／network_guard／spawn 各 1／1。

### 失败明细

| 用例 | 阶段 | 耗时 | 类型 | 位置 |
| --- | --- | ---: | --- | --- |
| `test_api_key_inventory_review.py::test_expected_account_header_is_single_closed_and_required` | call | 0.3 s | `OSError` | `<external>:623` |
| `test_parser_runtime.py::test_real_child_matches_fixed_pure_parser` | call | 0.5 s | `OSError` | `<external>:623` |
| 同上（另一参数） | call | 0.6 s | `OSError` | `<external>:623` |
| `test_parser_runtime.py::test_child_failures_are_bounded_killed_and_reaped` | call | 0.6 s | `OSError` | `<external>:615` |

**新证据**：四项都是 0.3–0.6 秒内失败，说明它们不是“预算耗尽”那一路（那一类会在 10–15 秒后以 `parser_timeout` 或断言失败出现，见上一节的三条件实测）。这批 `OSError` 在用例刚开始、子进程还没真正跑起来时就抛了，指向创建／清理阶段而非解析阶段。

### 诊断补丁与两次失败尝试

为拿到 `<external>` 的真实路径，临时在 `scripts/run_api_worker_regression.py` 加了 12 行诊断：命中 `OSError` 时把原始 `crash_path`、行号和消息首行写到 `--output-root` 下的 `oserr-diag.log`。两点必须记录：

1. 第一版用环境变量开关，**没有生效**——runner 在 `bootstrap()` 里会删除所有 `TI_*`／凭据类环境变量并把 `TEMP` 指到运行目录下的 `private/tmp`，开关在 pytest 启动前就被清掉了。
2. 改成从 `sys.argv` 取 `--output-root` 后，用 `--targets` 只跑 `test_parser_runtime.py` 与 `test_api_key_inventory_review.py` 复现，结果 **0 失败**，说明这类 `OSError` 依赖全量运行积累的环境，不是模块内自洽的问题。

因此本轮**没有**捕获到真实路径。诊断补丁未提交，已 `git checkout` 还原，产品代码零改动。R25 的 `source-before` 摘要 `82ff71d9…` 与 R22–R24 的 `9630d5e8…` 不同，正是因为运行时带着这段未提交诊断；`source-before` 与 `source-after` 仍彼此一致。

### 回执

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,512 | `971085da94cf5d4675f4f01fb890f332f562a939e5ac58ebfb34b2aeb6effdac` |
| `junit.xml` | 924,728 | `8d0b1fafa816145b80e61f4d86492b1630133656a62e880706e813e11d06bac8` |
| `progress.jsonl` | 4,307,335 | `8bea68a58b15019e8297538611babfb599d6ff0aeb5c1228366e0e1c09e11212` |
| `test-reports.json` | 3,254,333 | `7a6a22b45fbc45f95dfea2bb87d874c885126a4cb613e7eb41777cba98312b09` |

### 三连全量的分布

| 轮次 | 提交 | 计数 | 失败形态 |
| --- | --- | --- | --- |
| R23 | `efb0512` | 6,077／0／61／0 | 无 |
| R24 | `15dc212` | 6,074／3／61／0 | `OSError` 于 `<external>:615`／`:623` |
| R25 | `15dc212` | 6,073／4／61／0 | 同一对位置，均为 0.3–0.6 s 快速失败 |

R24 与 R25 是同一份源码（只差未提交诊断），失败数从 3 变 4、失败模块换了三个，进一步说明这是环境相关抖动，不是某个模块的确定性缺陷。

## 2026-12-02 R26 默认全量：2 项 `OSError`，诊断仍未落盘（`15dc212` + 未提交诊断）

15:34–18:10 在 `15dc212` 上执行默认全量，槽 `.artifacts/v1-acdcae/`，用时 2 小时 36 分。终态 **6,075 通过、2 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **3／1**。

- 输入一致性：`source-before`／`after` 各 155,597 B 同一 SHA-256 `76cefd4c…`（运行时带未提交诊断，故与 `9630d5e8…` 不同），874 个托管文件一致；`resources_closed=true`；意外拒绝 0、真实 Provider 调用 0、正式库未启动；echo 探针 6／6。

| 用例 | 阶段 | 耗时 | 类型 | 位置 |
| --- | --- | ---: | --- | --- |
| `test_samr_monitoring.py::test_pause_or_revision_during_fetch_blocks_adoption_and_delivery` | setup | 0.3 s | `OSError` | `<external>:615` |
| `test_vehicle_pdf_runtime.py::test_reconstructed_old_nine_keeps_json_and_rejects_pdf` | call | 6.5 s | `OSError` | `<external>:615` |

### 诊断为什么又没写出来

补丁本身生效了（`safe_failure` 里已插入调用，行 478／500），但诊断文件的路径是相对路径：`bootstrap()` 在 `os.chdir(private)` 之后 cwd 变成 `<out>/private`，于是实际目标是 `<out>/private/.artifacts/<slot>/oserr-diag.log`；该父目录不存在，`open(..., 'a')` 抛 `FileNotFoundError`，被补丁自己的 `except OSError` 吞掉，所以既没有文件也没有报错。

这是补丁的缺陷，不是失败本身的问题。下一轮把目标改成 `main()` 里已解析好的绝对输出目录、或先 `mkdir(parents=True, exist_ok=True)`，再接一次全量。

### 回执

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,599 | `637633ea430aaeffda26e794d02f9381f6cf2b458589ff8d347227d6a40bdf39` |
| `junit.xml` | 924,536 | `55bc4f74f37b97ab59bc01dace24c586c771a9ee6dcf5f5a21dd55890b5e1a7b` |
| `progress.jsonl` | 4,306,802 | `ce0f812b522fa378c506591bbfd076db16bacb6d8d5496788a0875dcc85b6fb0` |
| `test-reports.json` | 3,253,766 | `9fa6eb98ba10fa3c6320a4e2c93e156cd0a95e4ec358922ae827429cf2dbca29` |

### 四连全量

| 轮次 | 提交 | 计数 | 失败位置 |
| --- | --- | --- | --- |
| R23 | `efb0512` | 6,077／0／61／0 | 无 |
| R24 | `15dc212` | 6,074／3／61／0 | `<external>:615`／`:623` |
| R25 | `15dc212` | 6,073／4／61／0 | `<external>:615`／`:623` |
| R26 | `15dc212` | 6,075／2／61／0 | `<external>:615` |

四轮同一份产品源码，失败数在 0–4 之间波动，位置始终是同一对；失败模块每轮都不同。这已经能排除“某个模块的确定性缺陷”，但仍缺一份带真实路径的证据来定位。

## 2026-12-02 R27 默认全量：零失败（`b18e2b0` + 未提交诊断）

18:17–20:51 在 `b18e2b0` 上执行默认全量，槽 `.artifacts/v1-5c9991/`，用时 2 小时 34 分。终态 **6,077 通过、0 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **0／0**。

- 输入一致性：`source-before`／`after` 各 155,597 B 同一 SHA-256 `5f457745…`，874 个托管文件一致；`resources_closed=true`；selfcheck 全过；意外拒绝 0、真实 Provider 调用 0、正式库未启动。
- 阶段分布：setup 6,084 通过／54 跳过，call 6,077 通过／7 跳过，teardown 6,138 全部通过。

### 诊断

本轮带着上一轮修好的绝对路径诊断（`oserr-diag.log` 写入输出目录），但**没有触发**——这轮一次 `OSError` 都没出现，所以既没有日志、也无法证明钩子真的写得出。补丁在跑完后已 `git checkout` 还原，产品代码零改动；`source-before` 摘要 `5f457745…` 与 `9630d5e8…` 的差别来自这段未提交诊断。

### 回执

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,598 | `b82570fa4b3316acffca71c117709b720f3ded00cfdc8aff21d0ce3931576485` |
| `junit.xml` | 924,293 | `77e00f08a596625797a20587ad5420d601ea8dccb564d3e2f2f07be790f159d2` |
| `progress.jsonl` | 4,306,665 | `9605744b69dbf1009e0a6b54c94950c436bf121e1afa277d80a724316f0b9ca8` |
| `test-reports.json` | 3,253,351 | `3e04d495865f476d9a2b3e272ab29a4fdf56c9b4f95c76b17cefaee33c3fbe23` |

### 五连全量

| 轮次 | 计数 | 失败位置 |
| --- | --- | --- |
| R23 | 6,077／0／61／0 | 无（干净源码） |
| R24 | 6,074／3／61／0 | `<external>:615`／`:623` |
| R25 | 6,073／4／61／0 | 同上 |
| R26 | 6,075／2／61／0 | `<external>:615` |
| R27 | 6,077／0／61／0 | 无（含未提交诊断） |

同一份产品源码五轮里两轮全绿、三轮合计 9 项失败，失败位置始终是同一对、模块每轮不同。R27 与 R23 两轮零失败说明这条链路本身可用；抖动仍然存在，但已不是“某功能坏掉”的形态。要把它彻底收口，还差一次“失败当场留下真实路径”的机会——诊断钩子已经就位，等下一次抖动出现即可读取。

## 2026-12-02 R28 默认全量：零失败（`adc1ff0` + 未提交诊断）

21:05–23:40 在 `adc1ff0` 上执行默认全量，槽 `.artifacts/v1-e945de/`，用时 2 小时 35 分。终态 **6,077 通过、0 失败、61 条件跳过、0 未完成**，runner／pytest 退出码 **0／0**。874 个托管文件前后同摘要，`resources_closed=true`，意外拒绝 0、真实 Provider 调用 0。

### 诊断钩子这次确认能写

这一轮用的是改进版诊断：把每次失败的原始 `crash_path`、行号和消息首行写到输出目录的 `failure-diag.log`，不再只限 `OSError`。日志里只出现一条，是 runner 自己的隐私负向对照（`crash_path=None`、`AssertionError: <随机串>`），说明**钩子确实会写**——只是这轮没有任何 `OSError` 让它记录。

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `result.json` | 52,598 | `1e6fab4e439a199eb47058d2d575b8851801729f0c2dcba2c8f4a3ef0d182da1` |
| `junit.xml` | 924,293 | `d06718fdd6d431026a224c96d387048176ac9cabe954e749d997470e61922420` |
| `progress.jsonl` | 4,306,542 | `028d9f84b7640f0de2d1681f37512ec0a9d2c5a64466d0054889660e5283e3d3` |
| `test-reports.json` | 3,253,228 | `0a495e0283593d4bf5dc2991b6fc128259b917458720889994b7bd7e50105ed0` |
| `failure-diag.log` | 71 | `1214507c553b5848e0096c1a641195eecc0282c1b16258b082a44f75b46480f2` |

### 六连全量：失败集中在白天

| 轮次 | 时段 | 计数 |
| --- | --- | --- |
| R23 | 07:19–09:55 | 6,077／0／61／0 |
| R24 | 10:16–12:36 | 6,074／3／61／0 |
| R25 | 12:56–15:20 | 6,073／4／61／0 |
| R26 | 15:34–18:10 | 6,075／2／61／0 |
| R27 | 18:17–20:51 | 6,077／0／61／0 |
| R28 | 21:05–23:40 | 6,077／0／61／0 |

九项失败全部落在 10:16–18:10 这三个连续轮次，19 点之后的 R27、R28 与早上的 R23 都是零失败；失败位置始终是同一对 `<external>:615`／`:623`，模块每轮不同。**这与“机器负载高时资源类抖动”的假设一致**（白天这台机器上还有别的开发工具在跑），但仍属未证实的推测——需要一次落在日志里的现场才能定性。

诊断钩子现在已经验证可用，下一次抖动会直接留下真实文件路径与消息首行。

## 2026-12-03 R29 中止：前置拷贝变慢导致级联失败

00:15 启动的默认全量在 `56b65cd` 上跑到第 264 例时已有 25 项失败，为快速定位改为中止（槽 `.artifacts/v1-53a092`，0.12 GB，已清理），本轮不产出计数与回执。

失败集中在文档正文／向量这条链路：`test_document_text.py` 21 项、`test_original_text_retrieval.py` 2 项、`test_text_embeddings.py` 1 项、`test_document_pdf.py` 1 项。

单模块复现与直接测量表明原因是解析前置开销：`copy_verified` 在本机稳定约 10 秒（详见[前置拷贝测量](v1-parser-copy-timing-2026-11-29.md#2026-12-03-前置拷贝为何变慢新文件首次读取被扫描)），`workspace-pdf-text` 的隔离解析被 10 秒预算终止，接口返回 503 `parser_timeout`。这是环境侧性能问题，不是当轮代码回归；因此没有把它算作交付失败，也没有改动产品代码。

## 2026-12-03 R30 中止：同一解析超时，覆盖面更大

01:23 再次启动默认全量（`39aedd0`），到第 63 例时已有 19 项失败，全部来自同一个共享助手：`apps/api/tests/test_document_text.py:44` 的索引断言。失败模块是 `test_ai_original_text.py`（16 项）与 `test_original_text_retrieval.py`（3 项）。

用 runner 单跑 `test_ai_original_text.py` 复核：18 通过／16 失败，失败项的报错位置同样落在 `test_document_text.py:44`，即“建正文索引”这一步收到 503。也就是说这不是新的失败面，仍是解析超时，只是这次连 AI 正文分析那组测试也要先建索引，所以从第 1 例就开始失败。

同时排除了一个怀疑：01:50 新封存的解析包并不会让执行路径变慢。把 `TI_PARSER_BUNDLE_ROOT` 指到空目录（等于禁用封存包、退回源码副本）后，同一请求的 `elapsed_ms` 为 8,125／9,562／8,329，与启用封存包时的 8,281／9,468 没有区别。

当前基线：`document_pdf_invalid` 这种最轻的请求也要 8–9.5 秒才返回，预算 10 秒只剩 0.5–2 秒余量；只要机器上有别的任务（01:23 时另一个项目的 pytest 正占着一个核），PDF 索引就成片超时。

两轮中止的槽各 0.11 GB，已清理。

## 2026-12-03 R32 裁剪执行副本后的默认全量

12:55 启动的默认全量（未传 `--targets`，槽 `.artifacts/v1-5ca93e/`），基于 R29／R30 的同一前台状态与当天的执行副本裁剪改动。终态 **6,072 通过／3 失败／61 条件跳过／0 未完成**，runner／pytest 退出码 3／1，分类 `raw_verdict_preserved`，运行 156.9 分钟（R29／R30 分别在第 264／63 例中止）。`result.json` 52,599 B、SHA-256 `06a7c71c590ce690254a323b8e7b90adae9a0638d61dbb90e1525e79e1788a8a`，874 项受管源码首尾一致，只读备份未变，资源关闭，守卫意外拒绝与真实 Provider／接收端调用均为 0。

R29／R30 的解析级联没有复现：文档正文、向量与 AI 正文模块全部通过。3 项失败都在 `test_vehicle_binary_reparse.py`：

| 用例 | 报错 | 位置 |
| --- | --- | --- |
| `test_private_binary_golden_release_positive_gate_is_reachable_without_facts` | `IndexError` | `test_vehicle_binary_reparse.py:283` |
| `test_binary_golden_required_gate_cannot_be_acknowledged_away` | `AssertionError` | `test_vehicle_binary_reparse.py:316` |
| `test_binary_golden_required_gate_cannot_be_acknowledged_away` | `IndexError` | `test_vehicle_binary_reparse.py:309` |

该模块单独以 pytest 运行 **21／21**（388 秒）、以 runner 单跑同样退出码 0，说明失败依赖全量上下文（模块间状态或顺序），与本轮改动无直接对应；根因未定位，如实保留。执行副本裁剪的实现与实测见[计时记录](v1-parser-copy-timing-2026-11-29.md#2026-12-03-执行副本按需裁剪r32)。

槽 12.27 GB／213,641 个文件已清理；冻结原件与 `AGENTS.md` 私有清单复核一致。

复现尝试（2026-12-03 16:20–16:40）：把 `test_vehicle_binary_knowledge.py`、`test_vehicle_binary_migration.py`、`test_vehicle_binary_reparse.py` 按文件顺序放进同一个 pytest 进程，**162 项全过**（1,293 秒），三例失败未复现。因此触发条件不在相邻这三个模块之内，仍归为全量上下文下的状态／顺序或资源敏感；下一步要么用 `-p no:randomly` 保持顺序重跑全量并保留失败现场，要么给这三个用例加上采集上下文的状态断言。本轮未改产品代码。

## 2026-12-04 R34 零失败默认全量

08:54 启动的默认全量（未传 `--targets`，`HEAD` `dba53ba`，槽 `.artifacts/v1-c0960e/`），运行 188.4 分钟，12:02 结束。终态 **6,075 通过／0 失败／61 条件跳过／0 未完成**，runner／pytest 退出码 0／0，分类 `raw_verdict_preserved`。收集 6,136 项、214 个模块，子测试 369 项全过。

| 项 | 值 |
| --- | --- |
| `result.json` | 52,598 B，SHA-256 `d6cc66f42496c775b7ae019e9dd714a36d2c459c89cee30c0eb648d2dfdf236f` |
| `progress.jsonl` | 4,305,384 B，SHA-256 `8560c95f2af87a19fa3499811d1f9f998c7d0c57bd2f7cdbf32779b8139e4533` |
| 受管源码 | 874 项首尾一致 `sources_stable=true`；只读备份 `unchanged=true` |
| 资源关闭 | `resources_closed=true`，活动监听 0、保留的已关闭端点 0 |
| 守卫 | 运行阶段之外的真实拒绝 0、已知阻塞 IPv6 探针 0、其他意外拒绝 0；未启动常规数据库，真实 Provider／接收端调用 0 |
| 跳过来源 | `test_professional_golden_review` 24、`test_professional_golden_checks` 20、`test_professional_golden_bindings` 10、`test_professional_tire_identity` 5、`test_brand_adapters` 1、`test_identity_migration` 1（真人 Golden 与私有材料条件跳过，与既有口径一致） |

这次是 R28（`adc1ff0`）之后第一轮零失败默认全量，也把 R32 那 3 项 `test_vehicle_binary_reparse.py` 失败复核为负载／上下文相关：同一提交族、同一机器，这次空载（启动时负载 14–19%）跑到 `test_vehicle_binary_reparse.py` 全过。R33 中途那次 `test_original_text_retrieval.py:58` 失败同样未复现，单独运行通过（97 秒）。

槽 12.27 GB／213,641 个文件已清理；冻结原件与 `pirelli/research/` 未动。
