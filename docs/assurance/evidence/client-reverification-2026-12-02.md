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

## Windows／Web 桌面核心链路（06:41–06:54）

07:00 前以当前 `main` 的 Tauri debug 宿主（`npm run desktop:dev`，Tauri 0.1.0）＋ Vite 前端 1420 ＋ 生产 Next 18977 ＋ 隔离夹具 API 18976 ＋ 无头 Chrome 19921 运行 `scripts/native_desktop_core_qa.mjs`，**12／12 全部通过**，状态 `passed`，离线包 12,471 B。

| 检查 | 结果 |
| --- | --- |
| 桌面宿主就绪与系统安全会话 | 通过 |
| 首个原生账户为管理员 | 通过 |
| 原生界面创建车库车辆 | 通过 |
| 离线计划包含一个车库上下文 | 通过 |
| 离线包写入本机 | 通过 |
| 安全会话重置回到匿名 | 通过 |
| 第二个原生账户为研究员 | 通过 |
| 旧所有者槽位锁定并标记 | 通过 |
| 旧所有者解锁保留旧标记 | 通过 |
| Web 登录同一原生账户 | 通过 |
| Web 车库显示原生创建车辆 | 通过 |
| Web 车库保留原生车辆字段 | 通过 |

回执 749 B，`ccaf9d1077f663d6e35f94de4680dcf89f7364c01f3d60e4edc73fa3879926d0`。

### 启动要求与本次踩到的点

`scripts/native_desktop_core_qa.mjs` 的 `attach` 要求两个 CDP 端点**各自恰好有一个页面**，且 URL 与参数完全一致。本轮第一次失败是缺少 19921 上的 Web 页面；补起无头 Chrome 后仍失败，原因是桌面宿主读的是 `TI_DESKTOP_API_PORT`（只接受端口，`security.rs:22`），而不是主机名＋端口的 URL；设成 `18976` 后 `desktop_status.api_base_url` 变为 `http://127.0.0.1:18976`，QA 通过。会话命名空间必须是全小写字母、数字与连字符。

### 边界

- 这是 **dev-server 形态**的 Tauri debug 宿主，与仓库既有复验口径一致；NSIS 安装包、正式签名、Win10／macOS／Linux 仍未验证。
- 本轮 Rust 工具链可用（`cargo 1.93.0`），`src-tauri/target` 是空的，debug 宿主从源码重建；旧文档“本地未安装 Rust”的说法已过时。
- Android 模拟器没有可用 AVD（`adb devices` 里的 `10AG9K2P9S002J1` 是已连接的物理设备，按要求不操作），模拟器复验仍待办。
