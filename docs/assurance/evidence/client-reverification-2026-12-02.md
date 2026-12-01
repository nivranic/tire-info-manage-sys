# 客户端复验：WCAG 与 SU7 核心链路 2026-12-02

06:18–06:30 香港时间，以当前 `main`（`f3e4c16`）的生产 Web 构建和 `scripts/su7_candidate_qa.py` 的隔离环回夹具（API 18986、Web 18987）复验客户端。客户端源码自 `a9f411c` 起没有改动，本轮验证的是当前构建与当前夹具状态。

## WCAG 双浏览器

| 浏览器 | 结果 | 回执 |
| --- | --- | --- |
| Chrome `158.0.8127.89` | **29／29** | 7,495 B，`6857ec933d4b72bede5654fd426a1067723b087fcea96c7e11a62f61ef44602e` |
| Edge `158.0.4370.45` | **29／29** | 7,492 B，`6ea164ca142bceba2e7ee55480d57df502f63eed653706abbbfb53f94e1ddad5` |

两次都带 `--browser-zoom --su7-fixture`，覆盖 14 次 axe 扫描、实际 200% 缩放、登录错误焦点与 SU7 原件焦点。

## SU7 核心链路

`scripts/su7_core_browser_qa.mjs` 一次运行 **9／9** 全过：

| 检查 | 结果 |
| --- | --- |
| 合成账户注册 | 通过 |
| SU7 前后轴参数 | 通过 |
| 官方 PDF 字节与摘要 | 通过 |
| 车库保存与回读 | 通过 |
| 同尺寸两个 SKU（3791000、3973300） | 通过 |
| 两个同尺寸 SKU 对比 | 通过 |
| 关注规格回读 | 通过 |
| 尺寸兴趣启用 | 通过 |
| 受控变更通知 | 通过 |

回执 3,176 B，`ca3342f7655320058b17d4dec7f81f91ef7c3868a7b0ac4d6d258b95297301ad`。

## Pirelli 捕获：新抓的字节不能用

本轮先按新抓的页面重建了 `.artifacts/pirelli/research/`（590,511 B／599,216 B），`test_pirelli` 能过，但 SU7 核心链路在“查询轮胎”一步失败（`query_results_missing`），直接调 API 得到 `data_state = consent_required`、`reason = source_fetch_failed`。

原因在夹具的字节钉死：`scripts/su7_candidate_qa.py` 把两个原始捕获的字节数与 SHA-256 写死在 `details` 里（589,650 B `ed008f76…`、598,355 B `62ad2512…`），新抓的页面比原始版本各多 861 字节，摘要不符即抛错，查询自然失败。

原始字节仍在本机一份早前 QA 运行留下的副本里：`.artifacts/v1r7qa/.artifacts/pirelli/research/`，两份都与钉死摘要逐字节一致。把它们复制回 `.artifacts/pirelli/research/` 后：

- `test_pirelli` **114／114** 通过；
- SU7 核心链路 **9／9** 通过。

`.http.json` 回执按原始字节重写，注明来源与被恢复的事实，并记录“2026-12-02 同 URL 重抓已是 590,511／599,216 字节”，说明官网页面已经变化、钉死的原始字节仍以夹具为准。

## 边界

- 双浏览器只覆盖 Chrome 与 Edge；Safari、人工读屏与正式平台仍未验证。
- SU7 核心链路走的是隔离 SQLite 夹具与字节钉死的原件，不是生产部署。
- 新抓的页面字节未入夹具，只作为“官网已变化”的证据记录在案。
