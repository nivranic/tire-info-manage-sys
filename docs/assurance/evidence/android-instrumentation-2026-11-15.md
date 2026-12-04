# Android instrumentation构建与设备执行验收

2026-11-15，基线b6b1923。本阶段完成移动端instrumentation测试的完整构建与Android设备执行，此前该项一直因Gradle发行包下载失败与重复类冲突未能构建。[根因确认](first-batch-pdf-failures-and-browser-409-2026-11-15.md)

## 构建链路

Gradle 8.14.3-all发行包在本机网络下多次于约10%处中断（前阶段`personal-records-android-compile.log`即卡死于此，为该项长期待验的直接原因）。本次以8段并行Range请求从镜像取得完整224,584,249字节，SHA-256 `ed1a8d686605fd7c23bdf62c7fc7add1c5b23b2bbc3721e661934ef4a4911d7c`与services.gradle.org官方校验值一致后，种子化到项目`GRADLE_USER_HOME`的wrapper dists目录。

随后`assembleDebug assembleAndroidTest`在生成的`capacitor-cordova-android-plugins`模块androidTest重复类检查失败：`kotlin-stdlib 1.8.22`与旧的`kotlin-stdlib-jdk7/jdk8 1.6.21`传递依赖并存。修复为在[根build.gradle](../../../apps/mobile/android/build.gradle)的subprojects中对全部Kotlin stdlib坐标强制1.8.22（该版本起jdk7/jdk8为空重定位壳）。根build.gradle属于`OFFLINE_HOST_BUILD`摘要输入，该值仅运行时自引用比对，无测试钉死字面量。

前端按合同先`npm run mobile:frontend`再`cap sync android`，gradle的preBuild陈旧资产硬校验通过。

## 设备执行

| 执行 | 设备 | 变体 | 结果 |
| --- | --- | --- | --- |
| 首次connected（debug变体） | vivo V2606A真机，Android 17（API 37） | debug | 安装被厂商USB安装确认弹窗阻塞，收集0项 |
| debug变体探针 | pvoice AVD模拟器，Android 14（API 34） | debug | 175项执行，85通过、90失败，失败均为“Dedicated QA application required”守卫断言 |
| 正式执行 | pvoice AVD模拟器，Android 14（API 34） | offlineQa | **175项通过、0失败、0错误、0跳过**，158.5秒 |

offlineQa专用QA应用变体是全部instrumentation测试的既定要求（测试断言目标包名以`.offlineqa`结尾，不触碰正式应用别名）。19个测试类覆盖OfflinePackStore（23）、OfflineSyncPolicy（17）、OfflineFallbackPolicyStore（16）、NativeQueryDenials（15）、OfflineFallbackV2Store（13）、NativeSecurity（8）等离线包、回退策略、同步合同、原生HTTP桥与安全拒绝路径。测试网络仅绑定127.0.0.1 MockWebServer，无外部调用。

## 真机余项（2026-11-20用户裁定后冻结）

用户2026-11-20明确裁定：**未经用户当次明确允许，一律只允许模拟器验证，禁止在任何真机上执行验证操作**。此前对该真机的安装尝试与前台轮询均属越权操作，已于当日停止：等待器终止、轮询日志与真机屏幕截图删除、设备侧确认无残留包与映射。模拟器instrumentation验收已完成（上表offlineQa 175项），真机instrumentation在获得用户逐次明确授权前保持冻结；如获授权，安装仍需机主在手机批准厂商USB安装确认（或开启USB自动安装），随后以`ANDROID_SERIAL`指向真机重跑`connectedOfflineQaAndroidTest`，回执中的offlineQa APK可直接复用。

## 实际验证

| 验证 | 结果 |
| --- | --- |
| Gradle发行包 | 224,584,249字节，SHA-256与官方一致 |
| assembleDebug/assembleDebugAndroidTest（修复后） | BUILD SUCCESSFUL |
| connectedOfflineQaAndroidTest（模拟器） | 175通过、0失败、0跳过 |
| debug变体守卫探针（模拟器） | 175执行，90项QA守卫失败，证明offlineQa为必要变体 |
| 真机 | 安装被用户确认门阻塞，instrumentation未执行（待用户批准） |

回执位于`.artifacts/android-instrumentation-20261115/`：receipt.json含全部产物SHA-256，results/含模拟器两份JUnit XML，connected-*.log为三次gradle执行完整输出。offlineQa应用APK摘要`273549745323e0b497007e985eaf07fa7290bd2488ca84077ceda627613dabb2`，测试APK摘要`51a57e242f6a0fec9490acd966777e8f88f48b094ee72b794b7d963847e9aca4`。

本阶段修改仅`apps/mobile/android/build.gradle`（Kotlin对齐）与文档；JS/Rust/API源码未动，未重跑API回归（无涉改动）。跨设备E2E、iOS、Windows/macOS/Linux矩阵及真机instrumentation继续待验。[本轮交接](../../AGENT-HANDOFF-2026-11-15-GOLDEN-PDF.md)

## 2026-11-29 Toyo HL 当前源码复验

以 JDK 21.0.2、Gradle 8.14.3-all 和 Android SDK 从独立项目副本构建当前 Vite 前端、`:app:assembleOfflineQa` 和 `:app:assembleOfflineQaAndroidTest`。Gradle 单流下载超时，直连官方分发地址的八段取件完成，合计 224,584,249 B，SHA-256 与官方值 `ed1a8d686605fd7c23bdf62c7fc7add1c5b23b2bbc3721e661934ef4a4911d7c` 一致。Gradle 8.14 的初始探针因 PowerShell 参数传递错误未运行构建任务。8.14.3 构建执行 105 个任务，退出 0。

| 验证 | 实测 |
| --- | --- |
| QA 应用 | 11,613,835 B，SHA-256 `071b2493286c2aa7d5cfd68b8353d8ca1e817dd60c7d21082f715fa8943746f2` |
| QA 测试包 | 1,016,607 B，SHA-256 `3e56e032c7de199acd5582f137aa8f99502d8c2c3c5c441a0f0f6a7a492b0618` |
| Android 14／API 34 | 177 通过、0 失败、0 跳过，235.639 秒。包含 `highLoadMatchesExplicitEvidenceAndExactGeometry` 与 `legacyIntentDoesNotAcceptQualifiedGeometry` |
| 回执 | `instrumentation.txt` 129,895 B，SHA-256 `b42555827a16522a5424a496e5b91ef65271d1107459a00a6ee8bcdd60596dd4`。Android instrumentation 返回码 -1，外层命令退出 0 |

两份 APK 的安装后摘要均和构建产物一致，两份包验证后已卸载。操作限定到专用临时模拟器。真机、签名发布包和其他 Android 版本仍待验。[Toyo HL 验收](toyo-hl-2026-11-29.md)

## 2026-11-29 本机候选与 Release HTTPS

隔离副本用 JDK 21.0.2、Gradle 8.14.3-all 和 Android SDK 36 重建 Vite、Capacitor、QA APK 与测试 APK。分发源单流和分段均有传输超时，最终从直连镜像取得 224,584,249 B，并通过官方 SHA-256 `ed1a8d686605fd7c23bdf62c7fc7add1c5b23b2bbc3721e661934ef4a4911d7c`。构建 131 个任务全部执行，退出 0。

| 范围 | 实测 |
| --- | --- |
| WebView 前端 | 移动工作区 24 项测试、类型检查、Vite 生产构建、Capacitor 同步通过 |
| Java 单测 | 157 通过、0 失败、0 错误、0 跳过 |
| 新 QA 应用 | 11,614,487 B，SHA-256 `1b2dd83fdf980cf64067642639570a3603ce43937aaefef63013b69024945c9c` |
| 新 QA 测试包 | 1,016,647 B，SHA-256 `cc35c7f41465207cdf292930fa8af92d401d1fcbabd9611281105891776da826` |
| Android 16／API 36 模拟器 | 177 通过、0 失败、0 跳过，132.994 秒。两包安装字节与构建一致，测试后均已卸载 |
| Instrumentation 回执 | 文本 129,895 B，SHA-256 `790e50612e8b4aef4450db28aac56241b3a8f33441057da726659ae67142a632`，instrumentation 返回 `-1`。结构化摘要 365 B，SHA-256 `956002571172a75560fd7c2c1023898dada6f441d7ca1bd3b4b2b7d1408b2cf2` |
| Gradle 配置 | 空值生成 `release-unconfigured`。正常 HTTPS 规范化主机和默认端口，生成与规范 origin 绑定的 namespace。HTTP、凭据、路径、查询串和片段均拒绝 |
| 未签名 Release APK | 9,509,626 B，SHA-256 `50957008a73c87abe083cef90385234b8045c26406a6dbb7bffa7bdf6f57dd8b`。生成回执 124 B，SHA-256 `1bf9ecff400fbf411616119cb60296bf6a241d3173182281ac0335feebe77713` |

Release 首次离线构建在 `generateReleaseLintModel` 缺少 `androidx.core:core-splashscreen:1.0.1` 的 AAR。按已配置仓库补取后，原始任务完成，退出 0。Release 包使用测试用 HTTPS origin，验证了配置、构建和产物。正式端点握手、商店签名和真实分发继续待验。Android 执行仅用了专用模拟器和排除 USB 的独立 ADB 服务。

同一批 QA 应用和测试 APK 在隔离系统镜像上继续逐版本复验。每次通过实际 `ro.build.version.sdk` 校验版本，安装后重新核对两份 APK 摘要，运行结束移除两包。

| 环境 | 实测与回执 |
| --- | --- |
| Android 15／API 35 | 177／177，208.724 秒，instrumentation 返回 `-1`。文本 129,895 B，SHA-256 `7f65d48103534f7512a9be2590818ed03999bc0d5cdbd48c14f06e6abd08c004` |
| Android 17／API 37 | 177／177，116.793 秒，instrumentation 返回 `-1`。文本 129,895 B，SHA-256 `4fee2c5585d172b7fbb252bf9326d8bdfe89923361658bdbede067afb7eec027` |

Android 15 使用 Google APIs x86_64 r9，官方 ZIP 1,738,815,903 B 与官方 SHA-1 均一致，ZIP SHA-256 `c67b9ba0ff5bc0eb6d046871bfa228af14d4d47b02f0cdae94f048e511b7566e`。Android 17 使用 `android-37.0`，官方 ZIP 2,143,899,425 B 与官方 SHA-1 均一致，ZIP SHA-256 `75ed072b88f9bb7edde0e3d22427deddbdad8be168b058a79269b55de40f6f25`。Android 17 的官方索引标为 r8，原始包内 `source.properties` 标为 r7。镜像保留官方字节，并以实际启动结果核对 API 37。[官方镜像索引](https://dl.google.com/android/repository/sys-img/google_apis/sys-img2-4.xml)

## 2026-11-29 R9 Android 16 模拟器

从锁定 R9 重建并同步 Vite 前端，使用 JDK 21、Android SDK、Gradle 8.14.3，Gradle 分发包与官方 SHA-256 一致。离线尝试缺少 AGP 8.13.0 依赖的本地缓存，沿用项目配置的公开仓库补齐后，129 个任务全部执行且退出 0。Java 单测 **157 通过、0 失败、0 错误、0 跳过**。本轮专用 Android 16／API 36 模拟器执行 **177 通过、0 失败、0 跳过**，仪器耗时 187.55 秒，`INSTRUMENTATION_CODE` 为 `-1`。

| 产物或回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| 应用 QA APK | 11,649,311 | `4d3214bfeebbf952fcd21ca13990aea8f8d7498594ef256618f79eb01ab61456` |
| 测试 APK | 1,016,647 | `4a63fa6df44e9be5e7d9e019c6d42cc68ecdf6bc9181e1a6faf6f8b4e67d2957` |
| `instrumentation.txt` | 129,894 | `519928b8196b9b07244505b63d765c03be73894ff3d371a5c425c0e94b68e2e3` |
| `instrument-result.json` | 365 | `2ff2b58bcdb4251a3338509b35d08fe53e8d9c300d67af1b22c89f49b938a086` |

两包安装字节均与本轮构建摘要一致，测试后均已卸载。首次 ADB 启动将带监听地址的命令判为远程调用，在启动模拟器前退出。复跑使用专用本机端口，保留 USB 排除限制，校验租约和系统版本后才运行设备命令。两轮进程、模拟器和端口检查均通过，清理回执各为 43 B，SHA-256 `fec3f803a1014bff521903d161c2f95663728e5f9b41183003a9f3d7048e619e`。R9 真机、签名包及其他 Android 版本待验。[R9 跨端](mobile-cross-device-2026-11-16.md#2026-11-29-r9-android-16-与-web)

## 2026-11-30 R11 Release AAB 本机签名检查

用固定 R11 源码、OpenJDK 21.0.2、Gradle 8.14.3 和 Android SDK 36 执行 `:app:bundleRelease`。OpenJDK 与 Gradle 的首轮直连完整下载均超时。以分段取件补齐后，OpenJDK 的 201,328,186 B 与官方 SHA-256 `b6c17e747ae78cdd6de4d7532b3164b277daee97c007d3eaa2b39cca99882664` 一致，Gradle 的 224,584,249 B 与官方 SHA-256 `ed1a8d686605fd7c23bdf62c7fc7add1c5b23b2bbc3721e661934ef4a4911d7c` 一致。[OpenJDK 官方归档](https://jdk.java.net/archive/) · [Gradle 官方摘要](https://services.gradle.org/distributions/gradle-8.14.3-all.zip.sha256)

首轮只复制移动与共享包，缺少移动端直接引用的 Web 源码和构建类型声明，TypeScript 退出 2。补齐 1,633 项固定源码后，输入清单摘要为 `a5f0e71007b4b9b0576ae79a80c25afeb2b334a9c127e563f7c4d59a0d891103`，类型检查、Vite 生产构建和 Capacitor 同步均退出 0。首次 Gradle 构建在 `:app:packageReleaseBundle` 无法读回 `intermediary-bundle.aab`。复跑前已看到该文件，之后以本机权限和相同源码、缓存复跑，用时 65.411 秒，构建退出 0。首次输出读回失败的触发原因未确认。

Release AAB 使用测试用 HTTPS origin。读取 DEX 核对配置，包内有 456 项，包含清单、DEX、Web 入口与签名区。生成一次性测试证书签名后，`jarsigner -verify -strict` 退出 0，包内未含签名私钥。设备操作数为 0。正式 HTTPS 握手、Play 上传证书、商店提交、安装与升级待验。[R11 固定输入](v1-local-candidate-2026-11-29.md#r11-执行副本目录与浏览器工装)

| 产物或回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| 未签名 Release AAB | 7,045,561 | `ac95283eed8d3e38259acde55cef597a78f54f2447d42fd77417263f5003524d` |
| 测试签名 Release AAB | 7,087,919 | `765a31b7234f64fbf9456b833f00f440fcc3423c36a98251e68c9ccc41298199` |
| 首轮构建准备 | 344 | `1653836ca3c00fc80f5a7dfb6c61aeaed72ddf849bf406fb8ff64f514b229989` |
| 补齐固定源码后的准备 | 296 | `dd41a10cf3fc54702ea7ebe0c4a8ba94155dd881f6f3a1a0e748eea477230ca8` |
| 首轮 Gradle 回执 | 1,072 | `86252044c3578ffb3b7106befaa160582d460a204dd88d828c98025330ab5ef4` |
| 首轮 Gradle daemon 日志 | 53,732 | `6586712f69c882510e9689c855a3dbfafcf90aaf8aecb5b365785c4da27ce7b7` |
| 复跑与签名 `build-result.json` | 860 | `65f76d43440aec5d42a9ceaa8e52c72159f86e81ecc8aae34dcb65adf202da5b` |

确认本轮专用 Java 进程均已退出并复核包与回执摘要后，清理隔离源码副本、下载件、私有 Gradle 缓存、测试密钥和签名包，共 34,067 个文件、2,353,459,367 B。

## 2026-11-30 R12 Android 16 模拟器 instrumentation

当前 `main` `a9f411c` 的移动前端由 Vite 生产构建并经 Capacitor 同步，使用 OpenJDK 21.0.2 与 Gradle 8.14.3 构建 `assembleOfflineQa` 和 `assembleOfflineQaAndroidTest`。Gradle 分发包从镜像取得，字节 224,584,249 B，SHA-256 与官方 `ed1a8d686605fd7c23bdf62c7fc7add1c5b23b2bbc3721e661934ef4a4911d7c` 一致。构建 105 个任务、退出 0。

本轮专用 AVD `v1qa31d427` 为 Android 16／API 36（google_apis x86_64），无窗口启动、独立 ADB 服务端口 15037、`-wipe-data`。应用 APK 12,231,879 B／`09a7c96c982c9caa1028821e88a459a1be9cc9c6d35918494832e0aa666a28ad`，测试 APK 1,016,748 B／`9be248faf61f2a320a3e244a8aaf74871f3b8d11ad5b8b84b6cc757daab4f54c`，安装字节与构建一致。仪器执行为 **177 通过、0 失败、0 跳过**，耗时 143.606 秒，`INSTRUMENTATION_CODE` 为 `-1`。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `instrumentation.txt` | 129,895 | `43d5f45e6d0a70abb13fd4b5f295cfeaa84c34df2187afaae35295e25f4920e2` |

测试后两个包均已卸载，模拟器与 15037 ADB 服务关闭，本轮 AVD 已删除；用户既有 AVD 未操作。

## 2026-12-02 Android 16 模拟器 instrumentation

厂商系统里没有现成 AVD，本轮用 `avdmanager` 新建专用 AVD `ti-qa-36`（Android 16／API 36，google_apis x86_64，Pixel 7 设备模板），`-no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -port 5556` 启动，`sys.boot_completed=1` 后开始。已连接的物理设备 `10AG9K2P9S002J1` 全程未操作，`ANDROID_SERIAL` 只指向 `emulator-5556`。

移动前端由 Vite 生产构建并经 `npm run mobile:sync` 同步到 `src/main/assets/public`（Gradle 里有 dist 与 assets 的构建期一致性硬校验，绕过会直接失败）。用 OpenJDK 21.0.2 与 Gradle 8.14.3 构建并执行：

```powershell
gradlew.bat app:connectedAndroidTest -PtireTestBuildType=offlineQa `
  -PtireApiPort=8000 -PtireSessionNamespace=qa1231 --no-daemon
```

**177 通过、0 失败、0 错误、0 跳过**，`BUILD SUCCESSFUL in 2m 45s`，JUnit 套件时间 104.637 s。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `TEST-ti-qa-36(AVD) - 16-_app-.xml` | 29,343 | `9358aa0cc30dd3d12ea9e965d0db9e3d98ee85476c507876ac3d54c36920d8b8` |
| `app-offlineQa.apk` | 11,614,767 | `889534cae9254c7201d3dc8e46eb7bf8389e84ce1684900a9be76c35702f923a` |
| `app-offlineQa-androidTest.apk` | 1,016,635 | `84afa0df220bb16a459975ba0a1542629ca6c69647b32bcdd341e02e4ca8450e` |

### 本轮踩到的点

`offlineQa` 是 build type，`testBuildType` 默认是 `debug`，所以 `connectedOfflineQaAndroidTest` 这个任务名当前并不存在；必须用 `-PtireTestBuildType=offlineQa` 走 `connectedAndroidTest`，否则 Gradle 直接报任务不存在。目录里现成的 `connectedDebugAndroidTest` 是 debug 变体，跑出来会是守卫断言失败，不能当验收。

### 边界

与 Web 的双向车库（同账户各建一辆车并互读）本轮未跑；真机、签名包与正式端点仍未验证。AVD 暂留到双向车库复验完成后再删。

## 2026-12-03 模拟器复验（当前 HEAD）

16:20–16:40 香港时间，以当前 `bc18456` 的移动前端（Vite 生产构建 + `cap sync android`）和 OpenJDK 21.0.2、Gradle 8.14.3 构建 `app-offlineQa.apk`，在本机新建的专用 AVD `ti-qa-36`（Android 16／API 36，google_apis x86_64，Pixel 6 模板，`-no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -port 5556`）上执行：

```powershell
gradlew.bat app:connectedAndroidTest -PtireTestBuildType=offlineQa `
  -PtireApiPort=8000 -PtireSessionNamespace=qa1203 --no-daemon
```

**177 通过、0 失败、0 错误、0 跳过**，`BUILD SUCCESSFUL in 3m 26s`，JUnit 套件时间 142.228 s。物理设备 `10AG9K2P9S002J1` 全程未操作，`ANDROID_SERIAL` 只指向 `emulator-5556`。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `TEST-ti-qa-36(AVD) - 16-_app-.xml` | 29,340 | `e68005df26f73be6d3e35cfa2c007ac50c801d7288c79af95bdb48a097467a9b` |
| `app-offlineQa.apk` | 11,614,767 | `6e9ce7277351ed3d1c4b0784d26b0edcbef52ebb5265453171997359462f6c5c` |
| `app-offlineQa-androidTest.apk` | 1,016,643 | `54a644e436e809b00474a317769985444801879298d364f7aafb3990c41584c3` |

本轮 AVD 是本机新建的：接手时 `emulator -list-avds` 为空，只有物理设备连接。系统镜像用 SDK 里既有的 `system-images;android-36;google_apis;x86_64`，没有下载新镜像。

## 2026-12-04 模拟器复验（当前 HEAD）

11:33–12:03 香港时间，用 `cap sync` 后的移动前端与 OpenJDK 21.0.2、Gradle 8.14.3 重新构建，在本机重新创建的 AVD `ti-qa-36`（Android 16／API 36，google_apis x86_64，Pixel 6 模板，`-no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -port 5556`）上执行：

```powershell
gradlew.bat app:connectedAndroidTest -PtireTestBuildType=offlineQa `
  -PtireApiPort=8000 -PtireSessionNamespace=qa1204 --no-daemon
```

**177 通过、0 失败、0 错误、0 跳过**，`BUILD SUCCESSFUL in 3m 11s`，JUnit 套件时间 126.473 s。物理设备 `10AG9K2P9S002J1` 全程未操作（`ANDROID_SERIAL=emulator-5556`）。

| 回执 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `TEST-ti-qa-36(AVD) - 16-_app-.xml` | 29,344 | `92785a47d49800a2fac7bd3714ca1ea565cafdc2a05b42e1145e73e37c542393` |
| `app-offlineQa.apk` | 11,614,767 | `0592fbc580cf50abeccfaa63f80ec5403e3c464c7315efbda9f138463ea2a945` |
| `app-offlineQa-androidTest.apk` | 1,016,639 | `41966e323d7990f8b87637cb72136fdf893661760a8b7721fe7c141c37aa0fff` |

APK 摘要与 12-03 那轮不同：这轮换了会话命名空间（`qa1204`）并从空的构建目录重建，产物字节因此不等，源码未变。

同一台模拟器与同一份生产 Web 构建（`http://127.0.0.1:18977`，夹具 `native_cross_device_fixture.py` 18976）再跑 `scripts/native_android_web_core_qa.mjs`：**9／9 通过**，`result.json` 822 B、SHA-256 `136526e1a3cf1edc393d8282d135ed7a7542e00a8b45f495766cdd9c304c1762`。lease 用 `android-web-qa-emulator@1` 结构（`serial`、`avd_name`、`launcher_pid`、`exclusive_run_owned`），独立 ADB 服务端口 15037，脚本自建 `adb reverse`。

收尾：模拟器关闭、ADB 15037 销毁、AVD（3.76 GB）与 Gradle／Capacitor 构建目录（约 0.1 GB）删除，`next-env.d.ts` 还原。
