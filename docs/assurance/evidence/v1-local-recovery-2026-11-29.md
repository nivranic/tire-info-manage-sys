# V1 本机 PostgreSQL 与对象恢复验收

2026-11-29 在 Windows 上完成一轮 PostgreSQL 18.3 与文件系统对象的一致恢复。工作树基于 `1f737b6`，包含本轮 V1 候选改动。恢复端使用独立空集群、独立文件目录和真实回环 HTTP 入口。两套实例使用 SCRAM，业务连接与逻辑导入使用非超级用户的数据库拥有者。账户、PDF 和后续写入均为合成材料。

## 数据库与对象恢复

1. 通过真实 HTTP API 注册临时账户、上传并下载合成 PDF。确认预备写入已提交后停止写入，用 `pg_dump --format=custom --no-owner --no-acl` 导出数据库，并复制文件对象目录。前后逐表行指纹与对象清单一致。
2. 在源库再上传一份不同的合成 PDF，确认可读。对本轮源 PostgreSQL 执行立即停机，原 PDF 的 HTTP 请求返回 500。
3. 初始化全新 PostgreSQL 实例，用 `pg_restore --exit-on-error --no-owner --no-acl` 导入归档，并把对象恢复到另一个目录。启动当前 API，核对 179 张应用表的行指纹与 36 项迁移版本记录。备份点的账户会话、PDF 长度、SHA-256 和下载字节均一致。故障前已提交的备份点后文档在恢复端返回 404。
4. 暂时移开恢复目录中的原 PDF 对象。元数据仍在时下载返回 503。将对象放回后再次下载，字节一致。

| 观测 | 实测 |
| --- | --- |
| 一致恢复检查 | 10 项通过 |
| 可恢复点至故障注入 | **1.891 秒**。一条预置的备份点后提交作为数据损失对照 |
| 故障注入至正常入口可用 | **18.781 秒**。从立即停源库之前开始，到恢复端健康、原会话及原 PDF 下载均通过 |
| 备份与恢复分段 | 逻辑导出 0.890 秒，备份对象复制 0.016 秒，恢复端初始化 7.375 秒、启动 2.062 秒、逻辑导入 4.922 秒，API 启动与指纹核验合计 1.484 秒 |
| 原 PDF | 2,496 字节，SHA-256 `e0ba6cdb000ad3c34c11bd782bd64125d95d39c6d22a08ef6ecd3315bd9eab0d` |
| 逻辑归档 | 588,413 字节，SHA-256 `c1dba76b97c593e877a878ebf5d9c2ba88569d8b9c153486cc1e8904201be5e5` |
| 恢复回执 | 1,755 字节，SHA-256 `b62f22fd0402e70ebbe0b6bcb051c24d198f1df513269a77498c2f65e981f89a` |

时间段取同一进程的单调时钟。UTC 时间点为 03:15:55.908717 的一致备份点、03:15:57.798598 的故障注入和 03:16:16.573221 的正常入口恢复。RPO 样本从最后确认后进入停写的可恢复状态起算。RTO 样本包含确认源库失效、目标空库初始化、导入与恢复验证，截止于第一次成功读取恢复后的会话和原 PDF。

首轮已初始化并停掉隔离源库，在写入前因临时编排错误地将健康接口的后端名断言为 `postgres` 而终止。接口实际使用 `postgresql`。首轮回执 518 字节，SHA-256 `a21247161365093d5895453504c3343d94a16ca8808ee20b827d9c9bfc02fbc2`。修正探针后从新槽重跑。两轮均确认各自的 PostgreSQL 实例停止、PID 文件消失且回环端口无监听。

## Parser 版本回退

受管 runner 执行 `test_actual_a_b_a_release_and_historical_reparse_with_unchanged_labels`，1 项通过，runner 和 pytest 退出码均为 0，874 项输入稳定，无意外拒绝，资源关闭。用例用隔离 SQLite 和固定来源材料执行真实封存 Parser 子进程，审核并从 A 切到 B。在 B 生效时回放 A 的历史材料，核对正式事实数量保持一致。拒绝未审核回退目标后回退到审核过的 A，再次采纳原事实并核对执行回执的包身份与第 4 版部署修订。

回执 22,561 字节，SHA-256 `4f38736504427b4b1fc0383babf6ccc549c0ce2387e9c7f4de169a2617328e16`。用例调用耗时 90.632825 秒，涵盖准备、子进程执行、审核与历史回放。Parser 切流时间及数据库与 Parser 的联合回退仍待独立验收。

## 复用入口与发布边界

仓库的正式综合入口为 `pwsh -NoProfile -File scripts/verify-postgres.ps1 -PostgresBin <本机已有 PostgreSQL bin> -Port <空闲回环端口> -Suite core`。核心验收的 `dump_restore_all_evidence_and_audit_tables` 阶段包含归档、逐表比较、报告和证据对象核验。本轮临时编排复用了项目的正常 API、表指纹和合成 PDF 生成器，并加入停写时间点、故障写入对照、独立空集群和真实 HTTP 计时。正式综合入口自身未提供上述故障计时。

Parser 专项复验可用 `apps/api/.venv/Scripts/python.exe -X utf8 -B scripts/run_api_worker_regression.py --phase run --output-root .artifacts/<新槽> --targets apps/api/tests/test_parser_releases.py::test_actual_a_b_a_release_and_historical_reparse_with_unchanged_labels`。

生产发布仍待验证真实发布拓扑、远端对象存储、实际数据规模与备份策略、生产角色和 ACL、WAL/PITR、流量切回及连续运行。原始规格中的 RPO ≤ 15 分钟、RTO ≤ 60 分钟仍待生产验收。

产物：本次 0.243172 GB，已清理 0.243172 GB，保留 0 GB。三个自产槽共 7,468 个文件，清理后均核对不存在。
