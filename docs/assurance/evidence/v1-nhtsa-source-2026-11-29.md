# NHTSA 美国轮胎召回直连复验（2026-11-29）

美国 NHTSA 公告 `23T001000` 的公开 API 返回 HTTP 200 和一条记录。应用正常入口已保存同一份原文，随后隔离解析器超过 8 秒墙钟预算。应用返回 `source_unavailable / parser_timeout`，本轮自然轮询为 0／2。[官方公告 API](https://api.nhtsa.gov/recalls/campaignNumber?campaignNumber=23T001000)

## 官方原文与字段

在 11:25:50（香港时间）用注册适配器的直连传输探查固定 NHTSA 端点。正式 API 请求耗时 0.454 秒，包含 robots 检查及请求限速等待共 3.954 秒。该响应未提供 ETag 或 Last-Modified。robots 路径返回 HTTP 403，按仓库对这个固定公开 API 已审查的策略处理。[NHTSA 适配器](../../../apps/api/tire_api/adapters/nhtsa.py)

| 字段 | 观察值 |
| --- | --- |
| 来源、地区、类型 | `nhtsa-us-recalls`，US，监管来源 |
| MIME、原文长度 | `application/json`，1,331 B |
| 原文 SHA-256 | `55224320949fd5925732a09a4b1a7f8be07607771419ea50dce279a3b0258076` |
| 公告编号、组件 | `23T001000`，`TIRES:MARKINGS` |
| 公告接收日期 | 原始字段 `02/03/2023`，适配器归一化为 `2023-03-02` |
| 厂商、品牌、型号 | Continental Tire the Americas, LLC，General Tire，Altimax RT43 |
| 车型年原值、潜在数量 | `9999`、3 |
| 实物适用性 | `not_assessed` |

生产适配器的纯解析入口用已捕获原文得到上述一条记录。公告中的数量属于监管公告范围。记录保留原始车型年字段，实物轮胎是否受影响仍需独立核验。

## 应用与监测

隔离 SQLite 应用通过正常的 `GET /v1/sources` 确认该监管来源为 `ready`。通过 `POST /v1/recalls/live-query` 查询，`fallback_policy=never`。11:24:23（香港时间）持久保存的原文与上述直接响应逐字节一致。应用层 HTTP 200 响应体返回 `source_unavailable / parser_timeout`，总耗时 17.907 秒。[召回应用入口](../../../apps/api/tire_api/recalls.py)

解析部署为 `nhtsa-campaign@1.0.0`、修订 1，解析器摘要为 `16fd819991afe39a607ac0cff80a3e96d0d4b1e5340ba9d1949b654fbc6c085f`。执行回执为 `failed / parser_timeout`，8,344 毫秒，子进程已回收，退出码 125。召回快照、核验、修订、事件和通知各为 0。该回执定位到本机隔离解析预算，未能确定耗时分布和根因。

已有公告监测入口 `POST /v1/recall-monitor-rules` 使用真实最短 3,600 秒规则间隔，按上次完成时间产生下一到期时间。Worker 的默认检查周期是 60 秒。实时处理未完成，本轮在启动监测前结束。双轮自然运行、稳定去重、通知 lag、长周期来源健康和生产 SLO 均待验。[监测规则](../../../apps/api/tire_api/recall_monitoring.py) · [Worker](../../../apps/worker/monitor.py)

## 回执摘要

| 回执 | 长度 | SHA-256 |
| --- | ---: | --- |
| 应用实时查询 `result.json` | 1,545 B | `f851c597d62a379d86f1adf65525a05f54ada6038c81dead1ae21a31077d3506` |
| 原文核对与脱敏诊断 `diagnostic.json` | 2,144 B | `db0be9283d5eed25923b2502e39037f4ed957dbd4ee626c2f43451e1d014fae9` |

## R5 正常应用复验

香港时间 15:30:06，R5 使用私有 SQLite 在正常应用路由查询同一真实公告。`POST /v1/recalls/live-query` 返回 HTTP 200、`live`、修订 1 与一条记录。保存的原文与首轮一致，为 1,331 B 及同一 SHA-256。整次应用请求 14.828 秒，受限解析器 6,250 毫秒、退出码 0、已回收。第一次建立快照、核验、修订、事件各 1，通知 0。1 个成功样本不足以计算正常在线查询的 P95。[R5 候选](v1-local-candidate-2026-11-29.md#r5-源码增量)

随后通过 `POST /v1/recall-monitor-rules` 创建 3,600 秒规则，返回 HTTP 201。Worker 按默认 60 秒检查周期使用原有定时入口。第一次到期执行自然完成于 15:30:14.824898，结果为 `live`。规则从该完成时刻推算第二个到期时间 16:30:14.824898，持续等待第二次到期。

两次到期之间，工作区合入 R6 的 `parser_bundles.py`。长驻 Worker 已在启动时加载 R5 模块，第二次启动的解析子进程从工作区读取宿主代码。双轮观测将核对各次执行摘要，且仅用于记录实际调度与计数变化。需要重新在同一份固定源码上取得发布级自然运行回执。

第二轮在 16:30:20.877696 启动、16:30:29.919065 完成，距第一轮完成 3,606.052798 秒。共 61 次 Worker 检查，两个到期运行均为 `live`。三次官方原件（首次应用查询及两次自然检查）均为 1,331 B、相同 SHA-256。最终只保留 1 个快照、1 个修订、1 个事件和 0 条通知，核验累计 3 次，任务租约已释放。三次解析子进程退出 0、均已回收。两次到期的解析耗时分别为 6,672 和 5,421 ms。第二次执行仍使用相同封存包和 Parser 摘要，宿主执行摘要从 `d0cf7c753d969a0e888d194e52717185e7fc8ce7b3eb1f640e5ee90f4322ffd1` 变为 `5a6ca6283e8a85e82dbeff7b08247ff24fe010b2fd3daaff837e514098efa73a`。同版本连续运行需以固定源码的复验作为证据。

| 回执 | 长度 | SHA-256 |
| --- | ---: | --- |
| R5 应用查询 `live.json` | 1,620 B | `61deff4b66958d0afd255a994aa82c86bfa7014c962a178a0bdf13f57f5b27d3` |
| 监测规则 `rule.json` | 99 B | `ec3d6b5124048aba727ca81ca751f7744ceac48ea4367fcb94fa39265ec72ee0` |
| 自然监测 `worker.json` | 3,118 B | `e097e2d16ecc1d07c021e9b7ba5e7b925a1e96ae30753a57b344dc70872ef2d1` |

## 固定的延迟导入副本

独立源码副本于 16:24:39 经同一正常入口返回 `live`。官方原件与上文一致，隔离子进程 6,218 ms、退出 0 并回收。完整应用请求耗时 13.625 秒。首轮 Worker 于 16:24:47.214394 返回 `live`，第二轮于 17:24:51.415834 启动、17:25:00.650089 返回 `live`。两次到期运行均来自原定时循环，共 61 次检查，首轮结束至第二轮开始间隔 3,604.201440 秒。[副本对照](v1-parser-copy-timing-2026-11-29.md#延迟导入的隔离候选)

三次捕获均为 1,331 B，SHA-256 `55224320949fd5925732a09a4b1a7f8be07607771419ea50dce279a3b0258076`，均通过原件验证。三次解析的封存包、Parser 摘要和宿主执行摘要相同，宿主执行摘要为 `efecff4f03e22e9692d90899bcdd674f0869d8622cffcb5731682e0e85ab4ee7`。两次定时解析分别耗时 4,937 与 6,422 毫秒，三个子进程均退出 0 并回收。最终为 1 个快照、3 次核验、1 个修订、1 个事件、0 条通知，租约已释放。本次两轮官方响应无变化，生产连续运行、自然变更与通知送达待验。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| 应用正常查询 `live.json` | 1,620 B | `b7d752d0fd8c75f73b2749c4b6eb8c32d91317700855d2f7c0e78d1abfa3d032` |
| 监测规则 `rule.json` | 99 B | `6970aa134488676c8bb193dac5ba16b805db5d2c44627d5725e3a6ed9ae64cb0` |
| 双轮自然监测 `worker.json` | 3,117 B | `a74d4654b6deff3d7b5e7c58ddc6664d4b2a3398efba2c92fd678a3d11ab76a8` |

双轮回执归档、SQLite 写前日志关闭后，删除了本轮 `v1n729` 的 214 个文件，共 6,460,679 B，并确认槽目录已移除。

## 2026-11-30 全量并行负载下的正常入口复验

香港时间 09:59，以当前 `main` `a9f411c` 的隔离 SQLite API 走正常入口再次查询 `23T001000`。在线查询返回 `live`、1 条记录，HTTP 往返 **8.38 s**（含来源传输、隔离解析、入库与响应序列化），来源 URL 为官方公告 API。随后读取该快照原件，HTTP 200，正文 1,331 B，内容 SHA-256 `55224320949fd5925732a09a4b1a7f8be07607771419ea50dce279a3b0258076`，与来源绑定摘要一致；Parser 为 `nhtsa-campaign@1.0.0`，隔离 bundle `15fb8563…`。

同一时段默认全量在运行。该结果表明同一 8.0 s 解析预算下，小载荷来源仍可完成；Safety Gate 1,126 份周报索引的失败集中在准备与启动开销边界。回执摘要 1,129 B，SHA-256 `ec9bca877c17ffbd0ac579ef8ab036f64e88a02d1e98cdfc5e1d17b045ad7b03`。

## 2026-12-01 预算修订后的入口复核

香港时间 00:3x，用项目虚拟环境的 aiohttp 直接请求生产适配器使用的入口 `https://api.nhtsa.gov/recalls/campaignNumber?campaignNumber=23T001000`，返回 HTTP 200、正文 **1,331 B**，与 2026-11-29 记录的原件字节数一致。同一轮以错误的 `recallsByRecallNumber?recallNumber=` 形式请求会得到 403 `{"message":"Missing Authentication Token"}`；这是路由不匹配，不代表凭据缺失，后续复核不要据此判定鉴权。

随后运行独立脚本 `scripts/recall_parser_acceptance.py`（不在默认清单内）。真实公告入口返回 `live`；重放运行 `POST /v1/reparse/runs` 返回 201，应用侧记录 **5,886 ms**（含真实子进程解析），仍在修订后的 10 s 预算内。脚本在 `historical_replay_and_review` 步骤对 `/v1/reparse/runs/{id}/reviews` 得到 403 而中止，未产出完整回执；失败点是评审授权路径，不是解析，也未定位到与本次预算修订相关的改动。该脚本的期望值与当前评审策略的差异待单独核对。

本轮没有取得新的隔离解析 `elapsed_ms` 回执；预算修订后的解析分布以 R16 的 308 条已完成回执为准（中位 2,969 ms、P95 3,110 ms、最大 5,000 ms）。

## 2026-12-01 预算修订后的实时验收（修复脚本后）

独立脚本 `scripts/recall_parser_acceptance.py`（不在默认清单内）在 11-30 的默认全量期间运行时，于 `historical_replay_and_review` 步骤对 `POST /v1/reparse/runs/{id}/reviews` 返回 403 而中止。定位为脚本未适配权限批次：评审与部署写现在要求管理员会话，而脚本只创建了匿名 TestClient。补上「注册首个管理员」后重新运行，脚本 **8／8 检查通过**（`status=passed`，最后步骤 `rollback_original_then_live_verify`）。

本轮使用真实网络与真实子进程。NHTSA 两种查询形态（`bySearch` 与 `campaignNumber`）在修订后的 10 s 预算下均返回 `live`；6 条解析回执全部 `exit_code 0`、已回收、`limits.wall_seconds = 10.0`、`limits_backend = windows_job_object`，`elapsed_ms` 为 **3,922–5,093 ms**。两次部署修订的 bundle 分别为 `f90b6b78…`（修订 1）与 `d65b87d0…`（修订 2，仅注释候选），释放与回滚后正式行计数不变，`model_calls` 为 0。脚本自带声明：这是真实原文与本地注释候选的验收，不代表人工 Golden Set 或产品适用认证。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `acceptance.json` | 2,968 | `8e4e79ae441ab433beefea5757fe55ce4d70cf87097f963f1cba6a9906aa8c32` |
| `receipts.json` | 7,323 | `09f099b279dfee1e3688946973b9d7d7300af2d7a96b71b863abc6a679e8c332` |
| `evaluation.json` | 30,519 | `7c432ecb0f9266e0bb3df5e221341e5c7db07fed667ef0e973cd8acf96a58df7` |