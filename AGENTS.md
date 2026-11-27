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
