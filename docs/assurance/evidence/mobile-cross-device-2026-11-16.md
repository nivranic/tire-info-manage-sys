# 移动端跨设备真实E2E验收

2026-11-16，基线5a48c02。本阶段补齐前阶段余项「移动端跨设备」：真实Android应用（offlineQa专用QA构建）与Web生产构建在同一真实账户下双向交换车库数据，全部经各自真实UI完成。[Android验收](android-instrumentation-2026-11-15.md)｜[Native宿主验收](native-desktop-host-e2e-2026-11-15.md)

## 链路

- 真实API：隔离SQLite全新slot的fixture API（本机127.0.0.1:8000，`MATERIAL_QA_TOKEN`控制关停），同一实例同时服务两个平台。
- 移动端：pvoice AVD（Android 14 API 34，emulator-5554）安装offlineQa应用与测试APK（与Android验收同一产物，app sha256 `273549745323e0b497007e985eaf07fa7290bd2488ca84077ceda627613dabb2`）。App经其设计内建的本机调试通道连接：`adb reverse tcp:8000 tcp:8000`（App设置页明文「当前调试包使用固定本机端口，经ADB reverse连接开发机API」），请求走真实原生transport（Android Keystore加密会话）。
- 驱动：offlineQa继承debug可调试性，WebView调试开启；宿主经`webview_devtools_remote_<pid>`套接字转发后用项目既有原始CDP方式在真实App WebView内执行UI脚本。移动端挂载与Web同源的共享Workbench组件，选择器与桌面E2E一致。
- Web端：生产Next.js（`next start` :3000，代理API走:8000）+ 无头Chrome CDP驱动真实页面。

## 九项检查（run-f556b870，三阶段全部通过）

| 阶段 | 检查 | 结果 |
| --- | --- | --- |
| 移动端创建 | mobile_native_transport_connected_via_adb_reverse | 真实App原生transport经reverse连接成功（连接栏「本机调试已连接」） |
| 移动端创建 | register_qa_mob_a_admin | App内注册首个账户qa_mob_a为管理员 |
| 移动端创建 | garage_vehicle_created_via_mobile_ui | 车库经App UI创建「QA移动轿车」（QA Mobile · QA Cross 型） |
| Web消费+创建 | web_login_same_mobile_account | Web生产构建以同一账户qa_mob_a登录 |
| Web消费+创建 | web_garage_shows_mobile_created_vehicle | Web车库显示移动端创建的车辆 |
| Web消费+创建 | web_garage_shows_mobile_vehicle_fields | 车辆品牌/车型字段完整 |
| Web消费+创建 | garage_vehicle_created_via_web_ui | Web侧创建「QA Web 版」（QA Web Motors · QA Web 型） |
| 移动端消费 | mobile_garage_shows_web_created_vehicle | App重开车库显示Web创建的车辆 |
| 移动端消费 | mobile_garage_keeps_mobile_created_vehicle | App自身创建的车辆仍在 |

双向闭环：移动端设备A创建→Web设备B消费，Web设备B创建→移动端设备A消费，同账户、同一数据库、两个真实平台各自走真实UI与真实网络栈。

## 资源与清理

| 项 | 结果 |
| --- | --- |
| 进程与端口 | fixture API优雅关停（exit 0）、Chrome正常关闭（exit 0）、next经进程树强杀；8000/3000无监听残留 |
| adb映射 | reverse与forward均已移除（`--list`为空） |
| 模拟器 | 两个QA包（app+androidTest）已卸载，AVD无残留 |

回执位于`.artifacts/mobile-cross-device-20261116/`：run-f556b870为完整报告（report.json含三阶段检查、进程生命周期与页面URL），移动端两遍驱动为mobile-ui.js/mobile-ui2.js、Web侧为web-ui.js、编排器mobile-cross-device.mjs。本轮未修改任何仓库源码（QA脚本全在忽略目录）。

vivo真机instrumentation仍待用户批准USB安装（等待器与全自动链已就绪）；iOS/macOS/Linux矩阵、WCAG、长周期监控、生产部署恢复、SLO及真人Golden继续待验。[本轮交接](../../AGENT-HANDOFF-2026-11-15-GOLDEN-PDF.md)

## 2026-11-29 工装固化与模拟器复验

新增 `scripts/native_android_web_core_qa.mjs`，使用同一 `scripts/native_cross_device_fixture.py` 合成 API 和本次重建的生产 Next。使用专用临时 Android 14／API 34 AVD，通过独立租约核对模拟器身份、专用进程和启动状态。每条 ADB 操作都限定在本轮模拟器，未枚举设备或操作物理设备。

```powershell
node scripts/native_android_web_core_qa.mjs --adb <ADB> --aapt <AAPT> --apk <offlineQa-APK> --chrome <Chromium> --emulator-lease .artifacts/<模拟器槽>/lease.json --api-origin http://127.0.0.1:18976 --web-origin http://127.0.0.1:18977 --device-api-port 8000 --output .artifacts/<新QA槽>
```

调用方需要先启动独占本轮使用的可抛弃模拟器、空白 fixture 和指向同一 fixture 的生产 Web。租约为忽略目录中的 `android-web-qa-emulator@1` JSON，字段及前置条件见脚本 `--help`。工装预检 APK、设备归属及两路 fixture 身份后才创建端口映射、安装 QA 包和执行 UI 流程。

| 轮次 | 实测与回执 |
| --- | --- |
| 初次 | 原生连接、移动注册、移动建车、Web 同账户登录 4 项通过。Chrome 默认视口 758×426 显示移动导航，驱动查找了隐藏的桌面入口。`result.json` 633 B，SHA-256 `e45a662397b2f8f2214eebdc066e2003316ddf4fd38e64efd758fa1e011d6137` |
| 新槽复验 | 指定测试窗口大小，并按实际可见导航定位车库。九项全部通过，退出 0。API 最终为 1 用户和 2 条车库记录，双方分别创建并读回对方的记录。`result.json` 822 B，SHA-256 `090b6363b2b45caf219b5c6e26927362051e8916d94214b4c51e41f480f9ffea` |

使用保留的历史 `offlineQa` 应用 APK，SHA-256 `273549745323e0b497007e985eaf07fa7290bd2488ca84077ceda627613dabb2`，并在模拟器上核对安装字节。两轮均关闭各自 Chromium、移除本轮 ADB forward 与 reverse、卸载本轮 QA 包。当前源码 APK 重建仍缺可用的 JDK 21 和 Gradle 8.14.3 分发包。真机、iOS 和 Android 15／16／17 平台矩阵仍待验。

专用模拟器和本轮 API、Web 均已关闭，相关端口已释放。生产构建生成文件恢复到运行前字节，Web 与直连记录的最终车库计数一致。服务停止回执 1,440 B，SHA-256 `b5d4d5d52ece33069a61947fbf17ad15a0ed32f47295598c7888533ba260e448`。

## 2026-11-29 当前源码 APK 复验

使用本轮当前源码构建并完成 177 项 instrumentation 的 APK（SHA-256 `071b2493286c2aa7d5cfd68b8353d8ca1e817dd60c7d21082f715fa8943746f2`）与同一批当前源码构建的生产 Next Web。两端各自完成车库创建与对方记录读取，九项均通过。直连和经 Web 转发的 fixture 身份一致，最终为 1 个合成账户、2 条车辆记录。

首次 Web 构建副本漏复制了 TypeScript 声明文件，补齐后构建通过，PWA 白名单 19 项。分别启动的沙箱环回服务未能从调用方连通，关闭后把 fixture、Web 和测试在同一编排中启动，复验通过。最终 `result.json` 822 B，SHA-256 `d8b5dd5e42d13e77e9d3903283081c73981c1d4642d3bbd8d29b1cce458cca33`。工装记录浏览器关闭、两条 ADB 映射移除及 QA APK 已卸载；fixture 和 Web 端口均可重新绑定。模拟器已关闭。[当前 APK 仪器验收](android-instrumentation-2026-11-15.md#2026-11-29-toyo-hl-当前源码复验)

## 2026-11-29 Android 15、16、17 候选复验

使用最新候选 Web 生产构建、同一个重建的 OfflineQa APK、每轮独立环回 API，以及排除 USB 的临时 ADB 服务。三个模拟器均核对实际版本与已安装 APK 字节。每轮用新合成账号从两端分别建车，并在另一端读回。

| 轮次 | 证据 |
| --- | --- |
| Android 16 初次与重试 | 初次 9 项车库检查均通过，工装未确认 Chromium 退出。回执 824 B，SHA-256 `fcc18f62ce88a9ad6227877eec79345e9edec0440401c57c18c0d65c7f9dcb01`。一次重试在首项前返回 `execution_error`，回执 409 B，SHA-256 `a6cffbae00850adf5b0760775523f900568c8de4f05819f6e53c578d3123f52d` |
| Android 15 启动诊断 | WebView 启动阶段出现不可解析的调试目标 URL，`webview_target` 返回 `ERR_INVALID_URL`。工装修订后等待有效的 `https://localhost` 页面。回执 513 B，SHA-256 `958804e27d3ee0e62343af8c066eafa13f80649d8a6c212e47126ddd2fb3acd1` |
| Android 17 与 Chromium 诊断 | URL 修订后 9 项通过，Chromium 退出仍未确认。回执 824 B，SHA-256 `8634a5a39037388b37a27a08c56f41fafdc23f2e738e51a073dcfa0d940a3ec7`。另在 Android 15 的隔离诊断中，关闭命令 2 ms 应答，宽限期结束时操作系统已返回 `ESRCH`，当时 Node 尚未收到退出事件。诊断回执 1,360 B，SHA-256 `3b8d2e13a9e4716193b33b875e073aeb5ddabd2091885572241e190865484ac9` |
| 最新工装复验 | Android 15、16、17 每轮均 9／9，退出 0，Chromium 退出、ADB forward／reverse 移除、QA 包卸载均确认。三份结构化回执均为 822 B、SHA-256 `60384deafaf941f9affcce8994cf41b75ce21cc34f00d06c28d57b80fa978a24`。回执记录同一套断言和结果，实际系统版本见各轮搭配的 instrumentation 回执 |

工装在退出事件超时后以只读进程存在性探测补充确认，接受操作系统报告该进程已不存在。三次运行结束后均关闭专用模拟器、临时 ADB、环回 API 与 Web。正式端点、签名包和真机仍待验。[候选构建与 instrumentation](android-instrumentation-2026-11-15.md#2026-11-29-本机候选与-release-https)

## 2026-11-29 R9 Android 16 与 Web

在仅使用专用 Android 16／API 36 模拟器的条件下，使用 R9 重建的 OfflineQa APK 和与本轮 SU7 相同的生产 Web，双向车库流程 **9／9**，进程退出 0。应用走原生传输，双方以同一合成账户各建一辆车并读回对方记录。工装核对已安装 APK 的 SHA-256 为 `4d3214bfeebbf952fcd21ca13990aea8f8d7498594ef256618f79eb01ab61456`。

`result.json` 为 822 B，SHA-256 `675344c15dce5b8fcdc06f1d295daec748ffcb255fbb159f63e411548fed816a`。Chromium 关闭，ADB 两类映射解除，QA 包已卸载，专用模拟器、ADB、API 和 Web 均关闭，环回端口可重新绑定。[Android instrumentation](android-instrumentation-2026-11-15.md#2026-11-29-r9-android-16-模拟器) · [R9 SU7](v1-local-candidate-2026-11-29.md#r9-su7-浏览器复验)

## 2026-11-30 R12 Android 16 与 Web

当前 `main` `a9f411c` 的生产 Web（构建 ID `8bda820a…`）与交叉设备夹具（18986）配合，Android 16／API 36 模拟器上的 offlineQa APK 经 `adb reverse tcp:18986` 访问同一夹具，独立 ADB 服务端口 15037。九项同账户车库检查全部通过：移动端原生通道连接、移动端注册管理员、移动端建车、Web 同账户登录并读回移动车辆及字段、Web 建车、移动端读回 Web 车辆并保留原记录。

`result.json` 为 822 B，SHA-256 `9019e08e8ffb387f2428b8bdfa87ecb067593ac78e4f984e550cf36e5bc46d8e`，APK 摘要 `09a7c96c…` 与构建一致。清理回执确认 Chromium 关闭、ADB 正反向映射移除、offlineQa 包卸载；模拟器随后关闭，本轮 AVD 已删除。

## 2026-12-02 Android 16 与 Web 双向车库

同一账户在移动端原生通道与 Web 之间双向建车、互读记录，**9／9** 通过。设备是专用模拟器 `ti-qa-36`（Android 16／API 36），应用为本轮 `assembleOfflineQa` 产物（`-PtireApiPort=18986`），经 `adb reverse tcp:18986` 访问交叉设备夹具；Web 是同一夹具的生产 Next 构建（18987）。物理设备未操作。

| # | 检查 | 实测 |
| --- | --- | --- |
| 1 | 移动端原生通道连接 | 应用内显示「本机调试已连接」 |
| 2 | 移动端注册管理员 | 首个账户 `qa-garage-mx5b7j0o`，角色管理员 |
| 3 | 移动端建车 | `移动端车辆`，小米 SU7 · 2024，前 245/40R20／后 265/40R20 |
| 4 | Web 同账户登录 | 匿名会话登录后显示管理员、`会话 2` |
| 5 | Web 读回移动车辆及字段 | 昵称、品牌车型年款、前后轴尺寸逐项一致 |
| 6 | Web 建车 | `网页端车辆`，小米 SU7 · 2025 |
| 7 | 移动端读回 Web 车辆 | `刷新车库` 后显示 2／2 辆，含 `网页端车辆` 与 2025、245/40R20、265/40R20 |
| 8 | 移动端保留原记录 | `移动端车辆` 仍在，仍为 `修订 #1` |
| 9 | 同账户双会话 | 移动端与 Web 会话并存于同一账户 |

回执 2,287 B，`a0f4a1560811ac31bc82198b63245d1905f4c689eba9a9d51a357fa37113d905`；APK 11,614,767 B，`889534ca…`。夹具计数中 `real_source_calls=0`、`real_model_calls=0`。

### 过程中的两个坑

- `adb forward tcp:9229` 被本机另一个应用（ZCode）占用，改到 **9231** 才拿到移动 WebView 的调试目标；`9229` 上的内容不属于本项目，没有触碰。
- Web 登录按钮与「登录」标签页同名，按文本点击会命中标签页；必须按 `button[type=submit]` 或表单提交。

### 边界

双向车库只覆盖同一本机夹具上的车库读写，不涉及正式端点、签名包与真机；离线包与设备同步能力另由 instrumentation 与桌面链路覆盖。

## 2026-12-03 Android 16 与 Web 双向车库（当前 HEAD）

同一 AVD `ti-qa-36` 与当前 `bc18456` 的生产 Web 构建（`/api` 代理到 18976 的 `native_cross_device_fixture`）运行 `scripts/native_android_web_core_qa.mjs`，使用独立 ADB 服务端口 `15037` 与 `--device-api-port 8000`（APK 内端口）＋脚本自建 `adb reverse`：

**9／9 通过**，回执 822 B、`7c1fa4c06cd596b2ee54a43b8b62478c1a0f649da9fa88a78af8816847db2b63`。九项覆盖移动原生通道、移动端注册管理员、移动端建车、Web 同账户登录并读回移动车辆及字段、Web 建车、移动端读回 Web 车辆、以及移动端保留自己创建的车辆。收尾状态：Chromium 关闭、`adb forward`／`reverse` 映射移除、`offlineqa` 包移除。

边界：这是隔离 SQLite 夹具与模拟器，不是生产部署；物理设备未操作。
