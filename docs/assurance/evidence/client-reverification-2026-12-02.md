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

## 2026-12-03 全量复验（当前 HEAD，含按需执行副本）

16:20–16:40 香港时间，以当前 `bc18456` 的生产 Web 构建（`TI_NEXT_DIST_DIR=.next-wcag`，`/api` 代理到 18976）复验客户端。夹具分两种：WCAG 与 SU7 核心链路用 `scripts/su7_candidate_qa.py`（`v1-su7-candidate`，字节钉死的两份倍耐力原件与 SU7 官方 PDF），桌面与跨设备用 `scripts/native_cross_device_fixture.py`；桌面宿主是 Tauri debug（`TI_DESKTOP_API_PORT=18976`、WebView2 CDP 19920、Vite 1420），Web 侧是无头 Chrome `158.0.8127.89` 的 CDP 19921（1440×1000）。

| 复验项 | 结果 | 回执 |
| --- | --- | --- |
| WCAG（Chrome `158.0.8127.89`，`--browser-zoom --su7-fixture`） | **29／29**，0 失败 | 7,495 B，`f18aeddf7a61a75ca7de4c071c5ddfa5850fab083ea99e7bc4f3285a14eef6dd` |
| WCAG（Edge `158.0.4370.45`，同上） | **29／29**，0 失败 | 7,492 B，`83658937ba3adb15ff1027c60bdeb5a04f653373a475deb0fcf37cb535fac663` |
| SU7 核心链路（Chrome，同一夹具） | **9／9** | 3,176 B，`b8898476fc2b42290c7d1f0f31d2b34d2008bff9d654a959aba437a95399bfa5` |
| Windows／Web 桌面核心链路（Tauri debug 0.1.0） | **12／12**，离线包 12,471 B | 749 B，`4f3dcccd33199db28d1bad9495bbc1686c90eb2080ea172914b95000e3bf596f` |

WCAG 的 29 项覆盖 14 次 axe 扫描（标签 `wcag2a`／`wcag2aa`／`wcag22a`／`wcag22aa`／`best-practice`）、实际 200% 页面缩放、登录错误焦点与 SU7 原件焦点；桌面 12 项包含原生首个管理员、原生建车、离线包 12,471 B、安全会话重置、第二账户与旧所有者解锁、Web 同账户读回原生车辆字段。

### Safety Gate 周报：自动化停在同意边界

同一构建上跑 `scripts/safety_gate_weekly_browser_qa.mjs` 两次都未进入索引：

- 对 SU7 候选夹具：`index_button_missing`（该夹具不提供 Safety Gate 索引入口，符合其定位）；
- 对全新隔离 API：`index_consent_required`——实时来源抓取需要人工授予同意，自动化脚本按设计不代替人点同意。

因此索引 1,126 份、`Report-2021-15`、45 条告警日期与原件面板这组验证仍只有在交互式会话里可复现；最近一次成功回执是 2026-12-02 的 8／8（见 [Safety Gate 索引回执](safety-gate-index-2026-12-01.md#界面复验03090311)）。本轮没有把“脚本停下”算作产品失败，也没有为绕过同意而改代码或改夹具。

### Android：本轮无可用的模拟器

`emulator -list-avds` 为空，`adb devices` 只有已连接的物理设备 `10AG9K2P9S002J1`，按约定不操作真机，也没有新建 AVD 或下载系统镜像。Android 16／API 36 模拟器 instrumentation 177／177 与 Android／Web 双向车库 9／9 仍是 2026-12-02 的 R12 回执。

### 清理

本轮自产浏览器配置、夹具槽、Next 隔离构建与 Rust `src-tauri/target` 共 6.27 GB（其中 target 5.89 GB）已清理；冻结原件与 `pirelli/research/` 未动。

## 2026-12-04 在 R34 全量之后复跑

产品代码仍是 `bc18456` 的客户端，本机 26% 负载下用当日生产构建（`TI_NEXT_DIST_DIR=.next-wcag`、`TI_API_BASE_URL=http://127.0.0.1:18976`）复跑同一套工装：

| 项 | 结果 | 回执 |
| --- | --- | --- |
| WCAG 核心流程，Chrome `158.0.8127.89` | **29／29** | 7,495 B，SHA-256 `cd1ffb9feb2806fd08c9cd907c92ffdd7eb935110bb8176c2240224d5d811b42` |
| WCAG 核心流程，Edge `158.0.4370.45` | **29／29** | 7,492 B，SHA-256 `3629598b8917a50cd4e172dddf01a0b36a780309e5c8051e27da85601af1dd91` |
| SU7 核心链路 | **9／9** | 3,176 B，SHA-256 `ccf727066fc19d8158b88bc849947db495558deb65b4851779a7133cb02a97a3` |

两次 WCAG 都带 `--browser-zoom` 与 `--su7-fixture`（合成登录错误与按字节固定的小米 SU7 证据）。夹具在 `127.0.0.1:18976` 上提供 `fixture: v1-su7-candidate`，Web 起在 `18977`；跑完关闭浏览器、Next 与夹具，删除 `.next-wcag` 与三个输出槽。本轮没有复跑 Windows／Web 与 Android，12-03 的回执仍对应当前客户端代码。

Windows／Web 与 Android 的回执见 [2026-12-03 段](#2026-12-03-全量复验当前-head含按需执行副本) 与 [Android 仪器记录](android-instrumentation-2026-11-15.md#2026-12-03-模拟器复验当前-head))。

### 2026-12-04 Windows／Web 桌面 12／12

Rust 工具链 `cargo 1.93.0`，`src-tauri/target` 从空目录重建 Tauri 0.1.0 debug 宿主（`TI_DESKTOP_API_PORT=18976`、`TI_DESKTOP_SESSION_NAMESPACE=qa1204`、`TI_DESKTOP_QA_HIDDEN=1`、WebView2 CDP 19920），前端 Vite 1420、生产 Next 18977、夹具 `scripts/native_cross_device_fixture.py` 18976、无头 Chrome `158.0.8127.89` CDP 19921（1440×1000）运行 `scripts/native_desktop_core_qa.mjs`：**12／12 通过**，`status=passed`，加密离线包 12,471 B，`result.json` 749 B、SHA-256 `c1bdaa08ce33fa5a4ce5e5f73644fbfad27843014c2f50d7969005930d3196b2`。

十二项覆盖：宿主就绪与安全会话、首个原生账户为管理员、原生界面创建车辆、离线计划含一条车库上下文、离线包写入本机、会话重置回匿名、第二账户为研究员、旧所有者槽位锁定与解锁标记、同账户 Web 登录、Web 车库读回原生车辆与字段。

踩到的点：第一次用 `Start-Process` 起无头 Chrome 时进程立即退出、19921 无人监听；补 `--no-sandbox`、`--disable-gpu` 并把 stderr 落盘后才看到 `DevTools listening`。另确认 `native_desktop_core_qa.mjs` 只要求两个 CDP 端点里各有匹配 URL 的页面——Chrome 侧有 6 个页面时仍能通过。

收尾：target（5.89 GB）、`.next-wcag`、夹具槽、输出槽、Chrome 配置目录与日志全部删除，`next-env.d.ts` 已还原。
