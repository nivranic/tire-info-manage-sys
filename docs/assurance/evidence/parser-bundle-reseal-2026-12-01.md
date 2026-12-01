# 解析包重新封存与旧格式拒绝 2026-12-01

分发打包需要“用当前运行时策略重新封存解析包”，而早期封存的 15 个包会因 `limits` 不符被拒（`parser_bundle_policy_incompatible`）。本轮在交付提交 `506d196` 上直接验证这条路径。

## 执行方式

在 `apps/api` 工作目录用该应用虚拟环境运行最小探针：`seal_deployed_bundle()` → 打印清单 → `verify_bundle()` → 构造一个把 `max_concurrent` 改大的旧式清单交给 `checked_manifest()` → 删除本次写入的存储。

## 结果

| 项 | 值 |
| --- | --- |
| `bundle_id` | `f90b6b7833845ecac02a88314fb508b6e044198882dc45701d92661a64464a49` |
| 文件数 | 208 |
| 解析器 | **18**（含 eu-safety-gate、samr-cn-recalls、workspace-pdf-text 等） |
| 协议 | `parser-json@2` |
| 限额 | `wall_seconds 10.0`、`cpu_seconds 5`、`max_concurrent 2`、`memory_bytes 402,653,184`、`input_bytes 8,388,608`、`output_bytes 4,194,304`、`stderr_bytes 65,536` |
| `verify_bundle(manifest)` | 通过，无异常 |
| 改动限额的旧式清单 | **拒绝**，`BundleError parser_bundle_integrity_failed` |

封存写入 `apps/api/data/parser-bundles/sha256/<bundle_id>`，探针结束即删除该存储；仓库与 `data/` 未留下产物。

## 结论与边界

- 新封存的包带有当前 `limits`（10 s／2 并发），可被 `verify_bundle` 接受，说明“重新封存后旧包被拒”的问题在分发侧有明确解法：打包时重新封存，而不是复用历史包。
- 本探针验证的是**字节与策略层**；它不覆盖正式安装包内的路径布局、服务启动顺序与实际分发签名，那些仍属正式部署验收。
- 探针未触发任何真实来源请求或模型调用。
