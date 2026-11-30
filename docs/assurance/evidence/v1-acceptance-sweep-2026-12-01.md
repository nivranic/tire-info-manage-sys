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

`report_acceptance.py` 与 `knowledge_acceptance.py` 都在 `POST /v1/ai/evidence-packs` 返回 **422**，`detail = "证据包过大，请缩小版本或场次范围；不会静默截断证据"`（[上限检查](../../../apps/api/tire_api/ai_evidence.py#L814)，阈值为 `stable_json(content)` 的 44,000 字节）。两者都用同一条真实韩泰查询的多个变体组包：报告验收用 2 个变体，知识验收用精确检索返回的全部 2 个变体。

用同一真实韩泰查询（`Ventus S1 evo3`／`205/45R17`，返回 2 个 SKU）逐项复现：

| 引用数 | 结果 | 说明 |
| ---: | --- | --- |
| 1 | 200，响应体 71,638 B | 单 SKU 证据包可生成 |
| 2 | 422 | 同一查询的第二个 SKU 使内部内容超过 44,000 B |

上限与脚本同源于历史提交 `42c0ffd`；此后每个变体的 `identity_contract`、`field_resolution` 与共享字段材料增长，使常见的两 SKU 组合越界。当前 Web 端对轮胎证据固定只发一个引用（[ai-analysis.tsx:179](../../../apps/web/components/ai-analysis.tsx#L179)），多引用路径用于召回、Safety Gate 与场次（同文件 175–178 行）；因此该 422 目前影响 API 调用方与两个验收脚本，**不是**现有界面的可达路径。若后续提供多 SKU 对比分析，需先解决体积。

**本轮未修改产品上限，也未把脚本改成单 SKU**：提高上限会改变送入模型的证据规模，属于产品决策；把验收改成单 SKU 会掩盖该边界。另需注意 `report_acceptance.py` 的其余断言（三种导出格式、PDF 中文与 SKU 文本、无副作用）尚未在本轮验证。

## 待决策

- 提高 44,000 B 上限，或在选择多个 SKU 时提示并按单 SKU 分批；两者都需评估模型上下文与费用。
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