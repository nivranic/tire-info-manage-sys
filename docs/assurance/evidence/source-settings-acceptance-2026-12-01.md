# 来源管理验收复跑 2026-12-01

`scripts/source_settings_acceptance.py` 是来源启用、暂停、归档与回退的私有 HTTP 验收工装。它不在默认清单内，因此权限批次和来源目录扩充后没有自动跟进，本轮运行暴露两处陈旧假设并修复：

1. 目录总数硬编码为 11。实际目录由注册表 17 条加车型管理键 1 条组成，共 **18** 条；改为由夹具在 `/fixture/state` 报告 `catalog_total`，客户端与该值比较，目录再扩充时无需改断言。
2. 写路径仍按匿名会话设计。权限批次后来源设置修订要求管理员，夹具原先只建了普通 `UserSession`；改为同时建管理员 `User` 并让会话绑定该账户。

修复后在 `369dde5` 上以合成夹具复跑（端口 8011，独立临时 SQLite 与对象目录）：

- **6／6 检查通过**：只读目录与领域归属、UTF-8 备注与 UUID 重放、暂停阻断并保留历史、暂停／恢复使旧授权代数失效、归档与恢复及待定能力区分、飞行中暂停只保留原件不采纳且备注不取消。
- 夹具计数：`external_network_attempts = 0`、`real_parser_children = 0`、`normal_database_used = false`、`private_storage_removed = true`；目录总数 18；生成 11 条来源设置修订、2 条回退同意（使用 1 条）、3 条原件捕获。旧证据摘要未变。
- 该验收使用合成来源，**不是**任何厂商或车型连接的证明，也不覆盖正式部署权限。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `api-report.json` | 2,383 | `8fe8f568efbc110dec1f085e6380ee808864b555c14e8934007bfa432e212d60` |
| `fixture-final.json` | 1,145 | `73a5dba41894ad44ff2b7f362e5b48c4d20a95fb821012a70087251c1f797d77` |
| `fixture.json` | 840 | `aa7e12ab9462cf4c54fddb1e7d46d491e558d4776a7eb79615123d5505e63387` |
| `fixture-before-shutdown.json` | 841 | `2cee9f10eca1383e4f1780939932c64bbd67167ce114d73d5370ecc6f77913a4` |
