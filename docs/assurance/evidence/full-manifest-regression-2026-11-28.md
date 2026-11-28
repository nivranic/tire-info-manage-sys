# 默认全清单回归与配套断言同步（2026-11-21 至 2026-11-28）

## 结论

- 2026-11-28 原件恢复后，默认全清单在 HEAD `776119f` 上通过：214 个文件、6114 项，6047 通过、0 失败、67 跳过，runner 与 pytest 退出码均为 0。`af23156` 上的首轮复跑有 1 项测试竞态失败，修复后第二轮通过；两轮细节见文末。
- 受管runner的默认清单是214个文件、6114项。2026-11-21首次完整运行，暴露16项潜伏失败，根因是迁移033至036落地时配套断言没有同步，已在fbe502b修复。
- 修复后的整体通过没有归档证据。2026-11-21修复后的11个单文件复验槽全部通过，随后的全清单重跑结果在归档前丢失。
- 2026-11-28在HEAD（1bbc171）上复验其中12个文件：11个通过。`test_vehicle_binary_review_boundary.py`有22项失败，原因是`.artifacts`被清空后官方车型PDF原件缺失，与fbe502b的断言修复无关。默认全清单在HEAD上因此不通过。
- 官方车型PDF原件恢复之前拿不到默认全清单的通过结果，也不得用显式子集代替。
- 对依赖该原件的13个模块做直接pytest诊断：421项中176通过、98失败、122错误、25跳过。失败与错误全部是采用路径拿不到原件的连带结果，不是代码回归；其中2个模块不受影响，1个模块有25项条件跳过。

## 范围与方法

回归入口是`scripts/run_api_worker_regression.py`。不带`--targets`时运行默认清单`TEST_MODULES`；`--targets`指定的子集只用于快速反馈。受管批在独占机器上以分离进程运行，每个槽目录带`result.json`，其中`execution.outcomes`给出通过、失败、跳过和未完成数。受管批的junit失败文本被runner抑制，失败原因靠对目标文件的直接pytest诊断取得。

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
