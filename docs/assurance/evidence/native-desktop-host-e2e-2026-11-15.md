# Native桌面宿主真实E2E验收

2026-11-15，基线34179e7。本阶段完成Tauri桌面宿主的真实运行验收：debug版exe驱动真实WebView2前端，经应用内UI对正常隔离SQLite API完成账户切换与设备离线资料归属变化，覆盖前阶段遗留的"Native真实账户切换、离线owner变化"余项。[Rust基线](../../../apps/desktop/src-tauri)

## 链路

- 前端按debug构建合同走vite dev server（tauri.conf.json的build.devUrl=127.0.0.1:1420）；`cargo test`全量192项通过、0失败、4项默认忽略（lib 174+容量parity 8+E1 parity 10，较前阶段173多1项新增）。
- 真实uvicorn API（隔离SQLite、新slot）+ 真实`tire-desktop.exe`（`TI_DESKTOP_QA_HIDDEN=1`隐藏窗、`WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS`调试端口、随机`qa-*`会话命名空间隔离凭据与offline-v1目录）。
- 驱动采用项目既有生产浏览器验收的原始CDP方式，在真实WebView2内执行UI脚本；未启用任何代理，API仅127.0.0.1。

## 九项检查（run-e326fca1，全部通过）

| 检查 | 结果 |
| --- | --- |
| desktop_host_ready_with_secure_session | 宿主经系统凭据库会话连接本机API |
| register_qa_desk_a_管理员 | 应用内注册首个账户为管理员 |
| garage_vehicle_created_via_ui | 车库经UI创建车辆记录 |
| offline_plan_includes_garage_context | 设备离线计划含车库档案1份 |
| offline_pack_saved_to_device | 包经预览+明确授权保存到设备（0.01 MiB、归属版本1） |
| session_reset_returns_to_new_anonymous_session | 「重置本机安全会话」回到全新匿名会话 |
| register_qa_desk_b_研究员 | 第二账户注册为研究员 |
| previous_owner_slot_locked_and_marked | 旧归属槽位保持密文并标「旧归属 · 已锁定」，归属版本2 |
| previous_owner_unlock_keeps_old_owner_marker | 单独确认后可读旧归属文档，横幅保持旧归属标记不并入当前会话 |

## 调试中确认的环境事实

- 前几轮instrumentation同因的网络问题再现一次：宿主首连失败由**残留fixture进程占用8316端口**造成（旧库返回"用户名已被注册"），编排已加端口预检、绑定错误快检与进程树强杀；已定位并清理残留进程。根因记录于运行回执。
- React重渲染会使缓存的DOM节点失效、库与计划为同类名叠加dialog，驱动脚本已按动态重查与按目标按钮选dialog修正。

## 资源与清理

| 项 | 结果 |
| --- | --- |
| QA凭据清理 | 16个qa-*命名空间×2条目=32条全部删除（cmdkey核对） |
| offline-v1目录 | 本轮16个hash目录删除；历史轮次3个目录未动 |
| 进程与端口 | exe/api/vite全部终止，8316/8318/1420无监听残留 |

回执位于`.artifacts/native-host-20261115/`：receipt.json含输入指纹与产物摘要，run-e326fca1为通过批完整报告，cargo-test-baseline.log为全量Rust基线。本轮未修改任何仓库源码（QA脚本全在忽略目录）。

## 跨设备（桌面→Web）数据消费

同一workspace.sqlite上，生产Next.js（:3000）+ 无头Chrome以同账户qa_desk_a登录Web工作台（fixture API按Web构建代理默认走:8000），三项检查通过：Web同账户登录、车库显示桌面宿主创建的「QA轿跑」、品牌车型字段完整。同账户、同一数据、两个真实平台（Tauri宿主与Web生产构建）完成消费闭环，回执cross-device-2f1fac59。

真机instrumentation仍待用户在vivo手机批准USB安装；iOS/macOS/Linux矩阵、移动端跨设备、WCAG、长周期监控、生产部署恢复、SLO及真人Golden继续待验。[本轮交接](../../AGENT-HANDOFF-2026-11-15-GOLDEN-PDF.md)

## 2026-11-29 工装固化与复验

新增 `scripts/native_desktop_core_qa.mjs`，与 `scripts/native_cross_device_fixture.py` 配合。每轮使用空白合成 SQLite 库。工装先核对直接和 Next 转发的 fixture 身份、用户和车库均为空、Web 写入 Origin 获准，然后运行实际 UI 和 Native IPC 检查。生产 Web 在新 Next 目录构建，Vite 从当前工作区提供桌面前端。

```powershell
apps/api/.venv/Scripts/python.exe -X utf8 -B scripts/native_cross_device_fixture.py --port 18976 --web-port 18977 --output .artifacts/<新fixture槽>
node scripts/native_desktop_core_qa.mjs --native-cdp-port 19920 --native-url http://127.0.0.1:1420/ --web-cdp-port 19921 --web-url http://127.0.0.1:18977 --fixture-url http://127.0.0.1:18976 --output .artifacts/<新QA槽>
```

运行前启动该 fixture、指向其端口的生产 Next、`npm run dev --workspace @tire/desktop` 对应的 Vite 前端，以及各有独立 QA 数据目录的 Tauri 和无头 Chrome。Tauri 用独有 `qa-*` 的 `TI_DESKTOP_SESSION_NAMESPACE`、实际 `TI_DESKTOP_API_PORT`、`TI_DESKTOP_QA_HIDDEN=1`，通过 `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS` 指定专用本机调试端口；Chrome 使用不同端口。完成后关闭本轮进程，只清理该随机命名空间对应的凭据、离线槽和临时配置。

复验使用保留的 Windows Tauri 0.1.0 debug 可执行文件，SHA-256 `01dfc36a1c9bad952d1cb73a5994e59eef3af3b47cdac0023b7169d6c074c0fc`。本地 Rust 工具链当前未安装，未重建该可执行文件。Windows 安装包和 Win10／macOS／Linux 未验。

| 轮次 | 实测与回执 |
| --- | --- |
| 初次 | 桌面九项通过，Web 登录被测试 fixture 的 Origin 策略拒绝，HTTP 403。`receipt.json` 713 B，SHA-256 `cb4f99517090af113cee4c3c4090c6abb205fcc209f3b3f1d4776bb366d7df74` |
| 新槽复验 | 将实际 Web 环回 Origin 传入新 fixture 并在工装中预检。桌面 9 项及桌面到 Web 3 项全部通过，退出 0。加密离线包 12,471 B。`receipt.json` 749 B，SHA-256 `cb8c6a015fbdad4e57d0ca6ec06302d99a8913b9f6d85e803e90a53167c2c99a` |

两轮各自的 Tauri 和 Chrome 均已退出。四条本轮凭据、两个本轮加密离线目录及各自的浏览器配置和回执槽已清理，回执摘要保留在本文。

## 2026-11-29 当前源码宿主复验

使用 Rust 1.95.0 和锁定依赖构建隔离 Windows Tauri debug 宿主，退出 0，用时 51.19 秒。EXE 25,430,016 B，SHA-256 `f840a94f9c67f8f15e1f29681bbc201d4bf6b128da8bad21a3a00005982d0ff9`。Tauri 加载当前 Vite 前端，Chrome 加载同轮生产 Next Web。两端使用同一个空白环回 fixture。旧归属的离线包仍为 12,471 B。

早期尝试在 WebView2 原生 IPC 注入完成前检查环境。工装现有界等待 IPC；诊断确认桌面和 Web 均可连接调试器，而提前打开的 Web 在首次健康请求时未连通 fixture。随后先核对直连与 Web 代理均指向同一 fixture，再打开 Web。初始无头视口下，桌面九项与 Web 登录通过，车库导航定位失败。最后以 1440×900 启动 Chrome，**12／12**，包括桌面九项与桌面到 Web 三项，退出 0。

10 项的回执为 742 B，SHA-256 `732adc1cc86b4a838ae595619e29ffc0964e036c36afaa62bd11e7b82a5fc394`。最终回执 749 B，SHA-256 `2805bc0392f25fc3b104b22fda1a0c63b17bcc07e8d9aaed4b19d6f04a8c912d`。各轮关闭本次创建的进程并确认环回端口可重新绑定，只清理本轮各自的 QA 凭据和离线槽。Windows 签名安装包与 Win10／macOS／Linux 仍待验。[Toyo HL 离线专项](toyo-hl-2026-11-29.md#web-与-native-离线消费)

## 2026-11-29 Windows x64 MSIX 构建与解包

同一 `1f737b6` 工作区的候选桌面前端已构建，独立 Windows Tauri Release 构建在 21 分 02 秒完成。253 项构建输入在工作区重新核对均一致，输入清单为 29,708 B，SHA-256 `0e5f75d782e7283f5bd7059e6238654adfdd48f46ca4c4adec434028c64c3567`。Release EXE 为 9,613,312 B，SHA-256 `8cd673362cfddde561cb7cacf5bc0da259fc12acdab8e626ad9fd73724b60215`。

PowerShell 7 下使用仓库工装与 Windows SDK MakeAppx 10.0.26100.9457 完成打包和解包，均退出 0。包标识 `org.taiji.tireintelligence`，版本 `0.1.0.0`，x64，最低系统声明 `10.0.19045.0`。解包后区块表存在，内置 EXE 的摘要与构建产物一致。发布者使用本机 QA 声明，签名检查为 `NotSigned`。MSIX 为 4,628,371 B，SHA-256 `cd3665ba1d25b05e1d766edbd2f5c0e93d55d3286e96309d7d7e875e410af4f6`。`result.json` 为 458 B，SHA-256 `520478b9d5ce91c8a9c06de4df31a91047e18a77fef28f80eaee8147b1a2e202`。[打包工装](../../../scripts/build-desktop-msix.ps1)

## 2026-11-29 R9 打包宿主与 Web 复验

锁定 R9 用 Rust 1.95.0、MSVC 和 Tauri 2.12.0 构建内置 Vite 前端的 debug 宿主，Cargo 以锁文件和离线依赖完成。EXE 为 25,985,024 B，SHA-256 `06efa051340ea2c8be4b381d761d74ce9f729787f7bea0b84b9a80ddc75f27dc`。实际系统为 Windows 11 26H2（26300.10075）。生产 Next 构建 ID 文件 SHA-256 `67e88342ec9eadd815845c7d2ceaf52cf4ce98b336948edd6b830e326a9db948`，与本轮 SU7 浏览器复验一致。

香港时间 23:23，WebView2 从打包入口加载界面，正常 IPC 使用专用会话和隔离 SQLite API，Chrome 走生产 Web 代理。桌面 9 项与桌面到 Web 3 项全部通过。覆盖注册、设备离线包、切换账户后的旧所有者锁定、同账户 Web 端回读车库。加密离线包 12,471 B。`receipt.json` 为 752 B，SHA-256 `6cee87aa8590fc3b4d2a84eb3431d4141a63447c81c2e563cf1883752eecc62e`。

首轮未产生流程回执，包装脚本在凭据清理检查报错。复跑改用 Windows API 按三个精确目标清理本轮命名空间，并重新核对前后两轮的进程、环回端口和独立数据目录。两份 `cleanup.json` 均为 78 B，SHA-256 `4ebefed98dbd7031fc8449aed5b819b78878592bf74bd3764f2174633a30e883`。正式签名安装、Win10、macOS 与生产端点继续待验。[R9 源码及 SU7](v1-local-candidate-2026-11-29.md#r9-su7-浏览器复验)

回执归档后已回收本轮 Windows 构建和四个测试槽，共 4,874 个文件、4,907,580,978 B。

正式证书、签名和安装升级仍待验。当前桌面桥接使用固定环回 API。接正式服务时需要配置发布 API 与对应的会话和离线数据范围。[桌面服务配置](../../../apps/desktop/src-tauri/src/security.rs#L15)

归档摘要后已清理打包和 Release 构建槽，分别为 23,888,487 B 和 1,785,113,607 B。

## 2026-11-30 R12 打包宿主与 Web 复验

以当前 `main` `a9f411c` 构建 Tauri 2.12.0 的 debug 打包宿主（Rust 1.93.0、MSVC，`--no-bundle`）。EXE 为 25,682,432 B，SHA-256 `2b2cee6a8227b37662f5c186e240ea4ec171974cc602d87746e9107183d050b1`。生产 Next 构建 ID 文件 SHA-256 为 `8bda820a0ce17be148267975fdb7a9ca19122138d00805ee156b4e274c656c8a`，与同轮 WCAG 和 SU7 夹具使用同一构建。

香港时间 10:19–10:21，WebView2 从打包入口加载，正常 IPC 使用专用会话命名空间和隔离 SQLite 交叉设备夹具，Chrome 走同一生产 Web 代理。12 项全部通过：首个本机账户为管理员、原生界面创建车库车辆、离线计划包含一条车库上下文、加密离线包 12,471 B、会话重置回到匿名、第二账户为研究员、旧所有者槽位锁定与解锁标记、同账户 Web 登录、Web 车库读回原生车辆及字段。`result.json` 为 752 B，SHA-256 `9769494bf1718ac164984d043b677e69cbdc12880455cac2fd0e48465ae1ab1f`。

首轮在 Web 车库读回步骤失败，原因是无头 Chrome 默认 800×600 视口触发窄屏导航，工装按桌面导航标签找不到入口；改为 1440×1000 后同一构建与夹具通过。该差异属工装视口，不改产品。宿主、Chrome、夹具随后退出，19222／19223／18986 端口均可重新绑定。正式签名安装、Win10、macOS 与生产端点继续待验。

## 2026-12-03 NSIS 打包尝试与阻塞

首次对当前 `main`（`18262aa`）执行 `npm run desktop:build`，目标是拿到未签名 NSIS 安装包，验证打包布局（签名与正式部署仍不在本机范围）。

**结论：release 构建通过，NSIS 打包卡在工具下载，属环境问题。**

| 尝试 | 结果 | 耗时 |
| --- | --- | ---: |
| 1 | Rust release 构建成功，打包阶段下载 `nsis-3.11.zip` 报 `io: os error 10055`（WSAENOBUFS，套接字缓冲区不足） | 6.7 分钟 |
| 2 | 重新构建成功；NSIS 下载并解压成功，随后下载 `nsis_tauri_utils.dll` 报 `timeout: global` | 13.0 分钟 |
| 3 | 重新构建成功；NSIS 目录被判缺失后重下，再次 `timeout: global` | 4.5 分钟 |

构建产物本身是好的：`apps/desktop/src-tauri/target/release/tire-desktop.exe`，9,661,440 B，SHA-256 `76f7356cfca29698cf654e625d1600de2ea5259c2329dc28e3f23d5c29de2ed9`；前端 `apps/desktop/dist` 2,011,214 B；构建 6 个 dead-code 警告、无错误。

阻塞点是 Tauri 打包器从 GitHub Release 拉 `nsis-3.11.zip` 与 `nsis_tauri_utils.dll`：本机当前对这两个下载时好时坏，而打包步骤有 global 超时，超时即整体失败。`useLocalToolsDir` 下 `target/.tauri` 为空，说明工具没落盘就被判超时。

顺带记录一处同类现象：第一次失败的 `os error 10055` 是 Winsock 缓冲区耗尽，和默认全量里那类“负载高时 `<external>:615`／`:623` 抛 `OSError`”指向同一类本机资源压力，但两者没有直接因果关系，这里只作事实记录。

清理：`apps/desktop/src-tauri/target` 共 1.66 GB／3,861 个文件，已删除；`apps/desktop/dist` 是构建中间产物，一并清理。安装包、签名、安装／升级验证仍待正式环境。

## 2026-12-03 解析包封存（HEAD 版本）

`data/parser-bundles/sha256/` 里原有 13 个封存包都是 2026-11-30 之前的源码，与当前 `main` 不匹配。按现行代码重新封存并校验：

| 项 | 值 |
| --- | --- |
| bundle_id | `436b115878b3c9c6b933b3380219e36173e7c222e8dc891d66f187e4312cc588` |
| 文件数 | 208（含 `manifest.json` 共 209 个文件） |
| 体积 | 2.96 MB，`manifest.json` 28,055 B |
| 协议 | `parser-json@2` |
| 限额 | `wall_seconds` 10.0、`cpu_seconds` 5、`memory_bytes` 402,653,184、`max_concurrent` 2 |
| 封存耗时 | 12.25 秒；`verify_bundle` 复核 1.05 秒 |

封存包在 `data/` 下，属构建产物不入库；重新生成只要十几秒。这条解决的是“分发用解析包与源码不一致”，安装包与签名仍待正式环境。
