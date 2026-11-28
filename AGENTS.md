# AGENTS.md

本文件是 agent 进入本仓库的入口：先说清项目是什么、从哪读、怎么跑，最后是构建产物的磁盘约定。

## 这是什么

胎迹 · 轮胎情报工作台（`tire-intelligence`）：轮胎情报采集、召回监测（中国 SAMR、欧盟 Safety Gate 等）、AI 检索与报告生成。npm workspaces monorepo，`apps/*` 为三端与后端，`packages/*` 为共享契约。

## 先读哪里

| 场景 | 先读 |
|---|---|
| 接手当前进度 | [`docs/AGENT-HANDOFF-CURRENT.md`](docs/AGENT-HANDOFF-CURRENT.md)（README 顶部逐条列了最新交接卡） |
| 需求与验收标准 | `docs/requirements/`、`docs/assurance/`（`assurance/evidence/` 是逐轮验收证据） |
| 阶段计划 | `docs/plans/` |
| 历史交接 | `docs/AGENT-HANDOFF-*.md`、`docs/HANDOFF.md` |

## 目录与职责

| 路径 | 职责 | 技术栈 / 端口 |
|---|---|---|
| `apps/web` | Web 前台 | Next.js，`127.0.0.1:3000` |
| `apps/desktop` | 桌面端 | Vite + Tauri，`127.0.0.1:1420` |
| `apps/mobile` | 移动端 | Vite + Capacitor，`127.0.0.1:1421` |
| `apps/api` | 证据优先 API | Python ≥3.12 + FastAPI，uv 管理（`pyproject.toml`、`uv.lock`） |
| `apps/worker` | 后台监控 | Python（`monitor.py`） |
| `packages/api-client`、`domain-types`、`native-client` | 共享契约与客户端 | TypeScript |
| `scripts/` | 验收 / QA 脚本 | `*.py`、`*.mjs`、`build-*.ps1` |
| `compose.yaml` | 本地 PG17 + pgvector | 仅本地验证，不是生产部署 |

## 常用命令

根目录（npm workspaces）：

- `npm run dev` ／ `npm run build` ／ `npm run start` —— Web
- `npm run typecheck` —— 所有 workspace 的类型检查
- `npm run test:pwa` —— PWA 测试
- `npm run desktop:dev` ／ `desktop:build` ／ `desktop:frontend` ／ `test:desktop`
- `npm run mobile:frontend` ／ `mobile:sync` ／ `mobile:android` ／ `test:mobile`

子包与后端：

- `npm run test --workspace @tire/web`（`node --test`）、`npm run typecheck` 同理按 workspace 调
- `apps/api` 用 uv：依赖见 `apps/api/pyproject.toml`，测试用 pytest（`dev` 可选依赖）
- 验收脚本直接跑 `scripts/` 下对应文件，用例与期望见 `docs/assurance/` 同日期记录

## 约定

- 提交信息用 Conventional Commits（`fix:` / `feat:` / `docs:` / `chore:`），说明行为变化。
- 主分支 `main`，远端 `origin`（GitHub）。
- `.gitignore` 已覆盖 `node_modules/`、`.next/`、`dist/`、`apps/desktop/src-tauri/target/`、`.artifacts/`、`.venv/`、`__pycache__/`、`.pytest_cache/`、`data/`、`*.log` —— 产物不入库。
- 仓库根曾堆积过 `chrome-headless-shell.*.log` 之类的运行日志，属一次性产物，不要继续留在版本库根目录。

## 构建与测试产物（磁盘卫生）

`.artifacts/<run>/`、`.mimosa/`、`pytest-tmp/`、`bundles/` 等均为**可重建产物**，且体积不受控：2026-11-27 实测 `.artifacts` 达 **98.31 GB / 240 万文件**（其中约 23 GB 是 postgres 测试库实例，另有 1671 个 ACL 受限的 `private/pytest-tmp`、`bundles/sha256` 目录）。

- 每轮任务或测试结束前，删除本次生成的 run 目录；只保留当天产物，超过 7 天的轮次目录一律清。
- 测试库实例（`.artifacts/postgres`）用后即清，不得常驻；确需保留时在交付说明里写明原因和保留期限。
- 交付说明写一行：`产物：本次 X GB，已清理 Y GB，保留 Z GB（原因）`。
- 只删自己产生的目录。ACL 受限目录若不再需要，交由人工确认后删除，不要绕过权限硬删。
- 判定标准见 `~/.agents/standards/artifact-hygiene.md`。

## 私有材料（禁删，不按可重建产物处理）

下列目录存放测试硬性依赖的私有原件，2026-11-28 用户裁定继续放在 `.artifacts/<冻结路径>`，并在本文件登记为禁删清单；**仓库外不再保留第二份备份**，因此这些文件是唯一副本。清理 `.artifacts` 时必须排除下列目录，删除或移动前必须经人工确认。

| 路径 | 内容 | 冻结摘要 |
| --- | --- | --- |
| `.artifacts/r81-source-and-regression-1e21a0bd37e447c39c7b934ead5a299f/` | 官方车型 PDF（小米 SU7 参数配置表） | 3,240,150 B，SHA-256 `0ab998099f84760224071ba9fbefee9c61650d44b994fc82979bed76e086c60f` |
| `.artifacts/r74-live-c726bf6f944a4e6fb094e7ec79188e23/` | R74 论文 PDF；同目录另需 `capture-response.json`（历史回执，当前缺失且不可再生） | PDF 3,302,848 B，SHA-256 `33471a0b0d0a8c2f172b61b034a8300c65e3ff2372c79782562048133606f635` |
| `.artifacts/r74-pdf-review-8ef032fe57a44573b3c1f5e7cb771ad5/` | R74 独立复核 `findings.json`（当前缺失且不可再生） | 6,583 B，SHA-256 `3387534e41103f9b2d4e34b92631f2e9661243a1ceacb3f8fe0bc08eca0692c8` |
| `.artifacts/real-crr2017-20261115-r6/` | 2017 论文 PDF | 2,413,872 B，SHA-256 `85d6850a21e912d345b9eda8b9ce18564a76a020ed2e4c2a201a15a9bd616a91` |
| `.artifacts/professional-tire-source-20261115/` | Dunlop 规范页正文（当前缺失；页面已变，不可按字节重得） | 520,023 B，SHA-256 `70deacb4f9c1f89023c8d7348888aaf272a18f14d88b6176f25d4e6b4f517fed` |

- 原件缺失时按测试既有的失败或条件跳过处理，不得用合成文件、截断文件或改摘要替代。
- 除上表路径外，`.artifacts/<run>/` 仍是可重建产物，按上一节规则用后即清。
- 恢复方法：按冻结摘要从官方或出版方重新取得相同字节，核对字节数与 SHA-256 后再放入对应路径；摘要不符时不得覆盖或放宽断言。
