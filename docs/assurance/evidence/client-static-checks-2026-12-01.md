# 客户端静态检查与单元测试 2026-12-01

在交付提交 `c00143c` 上对三端与共享包执行工作区级检查。客户端源码自 `a9f411c` 起无改动，本轮补的是 Python 全量清单之外的 JavaScript 侧回执。

## 类型检查

`npm run typecheck`（`tsc --noEmit`，四个工作区）退出码 **0**，耗时 43.8 s：`@tire/web`、`@tire/desktop`、`@tire/mobile`、`@tire/native-client` 全部通过。

## 单元测试

| 命令 | 结果 | 耗时 |
| --- | --- | ---: |
| `npm run test --workspace @tire/web` | **69 通过／0 失败／0 跳过** | 0.47 s |
| `npm run test:desktop` | **22 通过／0 失败** | 0.47 s |
| `npm run test:mobile` | **24 通过／0 失败** | 0.83 s |
| `npm run test:pwa` | **8 通过／0 失败** | 0.19 s |

合计 **123 项通过、0 失败**。

## 范围说明

这些是 Node 的单元与契约测试，不替代 R120 的浏览器验收（WCAG 双浏览器各 29／29、SU7 核心 9／9），也不覆盖 Windows／Android 打包宿主与真机行为；`ec.europa.eu` 的 DNS 限制仍使 Safety Gate 周报路径无法复验。
