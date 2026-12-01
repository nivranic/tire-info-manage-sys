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

## 边界

- 本页只验证**索引与解析**。界面层的索引状态、日期文案、45 行告警与原件面板仍需浏览器脚本 `safety_gate_weekly_browser_qa.mjs` 复验；本轮默认全量正在运行，界面复验排在它结束之后。
- 采集文件仅用于核对，记录摘要后即删，不入库。
