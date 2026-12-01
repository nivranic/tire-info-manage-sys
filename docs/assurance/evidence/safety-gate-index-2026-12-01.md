# Safety Gate 周报索引与日期核对 2026-12-01

21:24 香港时间，本机对 `ec.europa.eu` 的解析恢复（`147.67.210.30`），此前多轮因 DNS 失败无法验证的 Safety Gate 周报路径可以继续核对。

## 索引

| 项 | 值 |
| --- | --- |
| URL | `https://ec.europa.eu/safety-gate-alerts/api/download/weeklyReport/list/xml/en` |
| HTTP | **200** |
| 字节 | **393,312** |
| SHA-256 | `360ac716ba779e69ac3d52400e75783d110400974ace8840e7e4dd6e9f32f5e4` |
| 周报数 | **1,126** |
| 目标周报 | `Report-2021-15`，`publicationDate` **16/04/2021**，详情 URL `.../weeklyReport/detail/xml/10000042` |

393,312 B 与 R12 文档记录的索引字节数一致，说明官方索引本身未变。

## 详情与解析

| 项 | 值 |
| --- | --- |
| 详情 URL | `.../weeklyReport/detail/xml/10000042?language=en&search=WEB_REPORT%7C:%7C10000042,` |
| 字节 | **99,785** |
| SHA-256 | `dd22c880310439b1a52f9686f1d8be280d55eefc9e41fd23ebf925364a1b5caf` |

用产品自身的 `tire_api.adapters.safety_gate.parse_xml` 解析该详情：

- `report.reference = Report-2021-15`，`report.published_date = **2021-04-16**`（原始 `16/04/2021`）；
- **45 条告警**，`alert_id` 互不重复；
- 每条带 `alert_id`、`case_number`、`published_date`、`source_url` 与字段表，符合适配器契约。

这与浏览器验收脚本的默认断言（`--reference Report-2021-15 --expected-date 2021-04-16 --expected-alerts 45`）在数据与解析层完全对齐。

## 界面复验（03:09–03:11）

以当前 `main`（`b4a9d76`）的生产 Web 构建和隔离 SQLite 环回 API，用 `scripts/safety_gate_weekly_browser_qa.mjs` 在 Chrome `158.0.8127.89` 与 Edge `158.0.4370.45` 各跑一遍正常界面。两台浏览器均 **8／8 通过**，无控制台或页面错误，浏览器与 CDP 套接字均已关闭：

| 检查 | 结果 |
| --- | --- |
| 索引状态 | `LIVE`，**1,126** 份周报，核验时间 `2026-12-01T19:10:46Z` |
| 选中周报 | `Report-2021-15 · 2021-04-16`，面板为 `LIVE` |
| 告警行 | **45** 行，同时覆盖空日期（`来源未标明`）与已知日期（`2021-04-08`） |
| 原件面板 | `safety-gate-weekly-xml@1.0.1`、CC0、正文 89,102 字符 |

隔离 API 的 `parser_executions` 记录了四次子进程解析，全部退出码 0、已回收（`reaped`），限额 `wall_seconds = 10.0`：

四次解析的耗时依次为 **8,984、7,250、6,516、5,516 ms**（两台浏览器各读一次索引、各取一次周报），全部在 10.0 s 预算内。最慢一次距预算只剩约 1.0 s。这正是 R12 把预算从 8.0 s 调到 10.0 s 的原因：索引本身纯解析约 113 ms，其余开销在封存 bundle 复制、并发槽等待与子进程启动／复核。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| Chrome `result.json` | 2,691 | `6a0a2f73f198a3eb63033b68cd1521d83f99fd6a10bdb88742606a11d7e53805` |
| Edge `result.json` | 2,703 | `aaad06adf3472f5c7e8c59bcda4fe586fc09fcf0836035b019211db54eb02d2b` |

## 边界

- 本轮用隔离 SQLite API 与环回地址，验证的是产品代码和界面行为；正式部署、反向代理与生产数据库仍未验证。
- 两次运行期间本机没有其它并发负载；高负载下的 `parser_timeout` 风险仍在，最慢一次只剩约 1.0 s 余量。
- 采集与浏览器配置目录文件仅用于核对，记录摘要后即删，不入库。
