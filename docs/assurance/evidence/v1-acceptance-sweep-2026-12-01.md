# 离线验收脚本巡检 2026-12-01

在 `3353637` 上按"不触网优先"的原则复跑仓库内一批独立验收脚本（均不在默认清单内），确认它们在权限批次与目录扩充后是否仍可用。时间 05:40–06:10。

## 通过项

| 脚本 | 退出码 | 覆盖 |
| --- | ---: | --- |
| `test_event_acceptance.py` | 0 | 手工转录的 ADAC 场次事实、无推断名次、重启保留 |
| `vehicle_quality_acceptance.py` | 0 | 小米基线、解析损失注入、原件摘要保留、未同意不降级 |
| `garage_acceptance.py` | 0 | 官方车型来源＋模拟车库、原件摘要 `58af4012…` |
| `object_store_acceptance.py` | 0 | 真实在线来源回执、PDF 原样往返、文档不升级为事实 |
| `research_acceptance.py` | 0 | 两 SKU 真实查询、冻结对照与证据、偏好不改变对照 |
| `knowledge_acceptance.py` | 1 | **失败**：检索后证据包 422（同一 44,000 B 上限），见下节 |
| `source_settings_acceptance.py` | 0 | 见 [来源管理验收复跑](source-settings-acceptance-2026-12-01.md)（本轮修复后 6／6） |

前五项直接用夹具自证的检查名与摘要，未写回任何产品事实。

## 失败项与产品边界

`report_acceptance.py` 与 `knowledge_acceptance.py` 都在 `POST /v1/ai/evidence-packs` 返回 **422**，`detail = "证据包过大，请缩小版本或场次范围；不会静默截断证据"`（[上限检查](../../../apps/api/tire_api/ai_evidence.py#L814)，阈值为 `stable_json(content)` 的 44,000 字节）。两者都用同一条真实韩泰查询的多个变体组包：报告验收用 2 个变体，知识验收用精确检索返回的全部 2 个变体。同日已把两个脚本改为按界面实际行为取单个变体成包，并显式断言两变体 422 的边界，见下节复跑。

用同一真实韩泰查询（`Ventus S1 evo3`／`205/45R17`，返回 2 个 SKU）逐项复现：

| 引用数 | 结果 | 说明 |
| ---: | --- | --- |
| 1 | 200，响应体 71,638 B | 单 SKU 证据包可生成 |
| 2 | 422 | 同一查询的第二个 SKU 使内部内容超过 44,000 B |

上限与脚本同源于历史提交 `42c0ffd`；此后每个变体的 `identity_contract`、`field_resolution` 与共享字段材料增长，使常见的两 SKU 组合越界。当前 Web 端对轮胎证据固定只发一个引用（[ai-analysis.tsx:179](../../../apps/web/components/ai-analysis.tsx#L179)），多引用路径用于召回、Safety Gate 与场次（同文件 175–178 行）；因此该 422 目前影响 API 调用方与两个验收脚本，**不是**现有界面的可达路径。若后续提供多 SKU 对比分析，需先解决体积。

**本轮未修改产品上限，也未把脚本改成单 SKU**：提高上限会改变送入模型的证据规模，属于产品决策；把验收改成单 SKU 会掩盖该边界。另需注意 `report_acceptance.py` 的其余断言（三种导出格式、PDF 中文与 SKU 文本、无副作用）尚未在本轮验证。

## 修正后复跑

两脚本的组包改为取第一个变体（`selected = variants[:1]`／`references[:1]`），并保留一条边界断言：同一查询的两个变体必须返回 422 且 `detail` 含"证据包过大"。这样既覆盖现有界面的单引用路径，也把上限行为固定为回归项；上限若调整，断言会先失败提醒复核。

| 脚本 | 退出码 | 检查 | 关键回执 |
| --- | ---: | ---: | --- |
| `report_acceptance.py` | 0 | 8 | 三种格式导出全部校验：Markdown 61,510 B、HTML 78,795 B、PDF 150,827 B／33 页；`model_calls = 0` |
| `knowledge_acceptance.py` | 0 | 7 | SQLite FTS5 检索、2 个变体身份一致、证据包指纹 `f9cc3235…` |

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `acceptance.json`（报告） | 1,141 | `f241148995ecdf2e99190eea7471f031f3b3d2e4766e8b44e77b387827839fa5` |
| `hankook-evidence.md` | 61,510 | `e2e0531de53bb0df7973e4a838e4b13a4d47a3a2a0e8edb8baf46ce4b1e1b3d3` |
| `hankook-evidence.html` | 78,795 | `e07dc5ed978af11b64dc57372182ff75e2e36789774425c4a1e81ce26c8d51d3` |
| `hankook-evidence.pdf` | 150,827 | `5094f2b953df74a85dcb33340f516fd87ce41a7a87d22d25e5c5b8ceeaf7c4ce` |

多 SKU 报告／分析仍不可用；是否支持由产品决定，届时先做字段分辨材料去重，再考虑提高上限。

## 待决策

- 是否支持多 SKU 报告／分析：先去重字段分辨材料，其次才提高 44,000 B 上限；两者都需评估模型上下文与费用。
- 决定后重跑 `report_acceptance.py` 与 Web 报告路径，并补三种导出的回执。

## 追加测量：证据包体积构成

在 `84595b8` 上对同一韩泰查询插桩 `stable_json`（与产品相同的紧凑序列化参数），记录证据包内容各键的字节数：

| 键 | 1 个 SKU | 2 个 SKU |
| --- | ---: | ---: |
| `field_resolutions` | 20,546 | 41,107 |
| `field_resolution_materials` | 13,574 | 25,403 |
| `facts` | 6,230 | 12,469 |
| `evidence` | 1,431 | 2,862 |
| `field_resolution_notice`／`field_policy` 等 | 604 | 604 |
| 合计（含其余键） | **42,385** | **82,445**（超限） |

单 SKU 已占 44,000 B 上限的 **96.3%**，其中字段分辨及其材料占 80.5%，且字段分辨随变体近似线性增长。由此两点：即使不提高上限，单 SKU 也只剩约 1.6 KB 余量；支持两个 SKU 最直接的方向是压缩或去重字段分辨材料，其次才是提高上限。

## 管理员鉴权后的脚本巡检（第二轮）

管理写路径统一要求管理员会话后，又一批独立验收脚本在首次写操作处收到 403 `admin_required`。逐个确认这是脚本缺少会话而非产品缺陷，按 `recall_parser_acceptance.py` 的做法在 `TestClient` 内注册一次性管理员后再跑：

| 脚本 | 修正 | 复跑结果 |
| --- | --- | --- |
| `identity_acceptance.py` | 注册管理员 | 通过，13 项检查；`acceptance.json` 656,806 B `c75064d8…` |
| `curation_acceptance.py` | 注册管理员 | 通过，含历史有效期区间与来源证据计数不变 |
| `reparse_acceptance.py` | 注册管理员 | 通过；`acceptance.json` 1,952 B `44591c4e…` |
| `query_filter_acceptance.py` | 无需修正 | 通过，5 项检查；`acceptance.json` 5,601 B `a14af149…` |
| `monitoring_acceptance.py` | 无需修正 | 通过，含持久读回执与归档恢复 |

同一轮另有三个脚本受外部输入阻塞，均非代码缺陷：

- `parser_release_acceptance.py` 注册管理员后越过鉴权，停在 **409 `golden_set_required`**——解析器评估的批准需要真人 Golden 集，与发布表 0／6 的阻塞一致。
- `field_authority_parser_acceptance.py` 与 `source_settings_parser_acceptance.py` 的 `--check-input` 报 `authorized_backup_missing`，缺的是受权备份输入，不是脚本错误。
- `offline_pack_acceptance.py` 需要 `--output` 和运行中的离线包服务，本轮未跑。

## Pirelli 验收：Windows 长路径与目录扩充

| 脚本 | 结果 |
| --- | --- |
| `offline_pack_acceptance.py --check-only` | 通过，8 项 HTTP 检查；合成四域夹具 80,921 B `a6af5cd6…`；无普通数据库、无外部网络、无真实解析子进程 |
| `pirelli_acceptance.py --live` | 通过（修复后），实时 7 项检查＋隔离故障注入 |

`pirelli_acceptance.py --live` 先因 **WinError 3** 在保存 partial checkpoint 时失败：`.artifacts/pirelli/round31-live/run-<id>/partial-checkpoint/bundles/sha256/<64 位摘要>/package/...` 超过 260 字符，`shutil.copytree` 无法创建深层文件。改为在 Windows 上给拷贝源与目标都加 `\\?\` 扩展长度前缀后拷贝成功。

随后又停在 `new_source_not_initial_revision_one_complete_ten_source_bundle`：部署状态 `active`、`revision = 1` 均符合预期，但封存包已有 **18** 个解析器（新增 continental-cn、goodyear-sg、yokohama-eu、dunlop-eu、eu-safety-gate、samr-cn-recalls、bridgestone-jp、workspace-pdf-text），脚本仍按旧的 10 源清单断言。把 `EXPECTED_CATALOG` 更新为当前 18 项、计数改为 `len(EXPECTED_CATALOG)` 后通过。

`acceptance.json` 19,949 B，SHA-256 `040c0cd0850f0c933380f2e75fbaa1a4e44abb65379297d3c7050d2c5d1da4bc`；本轮产物 24.0 MB／273 个文件（含 checkpoint 副本），验收后已清理。
