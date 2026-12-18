<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/dsh-hcb-hero-zh-dark.webp">
  <img src="docs/assets/dsh-hcb-hero-zh-light.webp" width="100%" alt="dsh-hcb 配图：host 0.2.2-rc.3 下 dsh-auto-review@0.15.3 的矩阵行 —— compat 为 declared-compatible，tracks 为 ENTRY=runtime FLOW=manual，证据是 tested，风险 medium，gate 为 production-candidate；右侧是三条轨道与三级证据">
</picture>

# HCB —— DeepSeek Harness 插件的宿主兼容基线

**声明的兼容性 + 声明的采用轨道，外加明确的 `declared / checked / tested` 证据阶梯，以及 DSH 0.3.0-rc.2 / 0.3.0-rc.3 的独立 runtime-tested 层。**

*不是评分，不是认证，也不是运行时保证。独立社区项目 —— 与 DeepSeek 无关。*

[English](README.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![self-check](https://github.com/PerryLink/dsh-hcb/actions/workflows/self-check.yml/badge.svg)](https://github.com/PerryLink/dsh-hcb/actions/workflows/self-check.yml)
[![npm](https://img.shields.io/npm/v/dsh-hcb.svg)](https://www.npmjs.com/package/dsh-hcb)
[![license](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

</div>

> **HCB 是 [dsh-standards](https://github.com/PerryLink/dsh-standards) 的数据/闸门子项目。**
> 规则、检查器以及 ENTRY/FLOW/BOOST 定义都在 dsh-standards。本仓库负责兼容性矩阵、轨道数据、v0.5 证据层、风险与 `hcb-gate/1`。
> 独立社区项目。**与 DeepSeek 无关。**

**官方入口：** [GitHub（主仓）](https://github.com/PerryLink/dsh-hcb) · [npm](https://www.npmjs.com/package/dsh-hcb) · [Gitee 镜像](https://gitee.com/perrylink/dsh-hcb) · [GitCode 镜像](https://gitcode.com/PerryLink/dsh-hcb)

**最新声明 host：** 0.2.2-rc.3（143 行声明快照，2026-11-15） · **最新 runtime-tested host：** 0.3.0-rc.3（独立层；见下文）

```bash
npx dsh-hcb check dsh-auto-review
```

DSH 迭代很快，兼容性也经常被打断。插件作者与企业采购方没有一个统一的地方来回答：

- 这个插件*声明*支持哪些 DSH 版本？
- 它是否声明了 **DSH-ENTRY / DSH-FLOW / DSH-BOOST** 状态 —— 又带着什么证据？
- 有没有人独立**核查**过已发布的 tarball，还是这一行仍然只是声明？
- 它申请了哪些能力面？
- 它是可以试点了，还是需要先复核？

HCB 从包元数据（`engines.dsh`、`peerDependencies`、`dsh.capabilities`、`dsh.standards`）、DSH GitHub release，以及（对已审计的行）存档的检查器报告来回答这些问题。

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/dsh-hcb-flow-v5-dark.svg">
  <img src="docs/assets/dsh-hcb-flow-v5-light.svg" width="100%" alt="dsh-hcb 结构图：包元数据与 DSH release 数据被采集进矩阵，dsh-standards 的静态 tarball 审计产出一份证据补丁，ENTRY/FLOW/BOOST 始终是三条独立轨道，hcb-gate/1 判定由兼容性与风险推导；declared/checked/tested 是证据层">
</picture>

*结构：采集 → 审计 → 闸门；`data/matrix.json` 是唯一来源，`row.evidence.checker` 标注每一次审计，declared/checked/tested 是三级证据 —— skip 不算 pass，static 不算 runtime。图内只有真实的文件、脚本与轨道名，五语共用同一张结构图。*

## 三条轨道，不是三个等级

HCB 沿用 [dsh-standards](https://github.com/PerryLink/dsh-standards) 的模型。**ENTRY / FLOW / BOOST 是彼此独立的轨道；它们永远不会被加总成一个分数。**

| 轨道 | 问题 | 闸门 | 证据状态 |
|---|---|---|---|
| **DSH-ENTRY** | 能否被识别、安装、启动？ | G0–G5 | runtime / recognized / static / blocked / failed / not-run / stale |
| **DSH-FLOW** | 用户能否安装、配置、使用、恢复、卸载？ | J1–J8 | runtime / manual / not-run / failed / stale |
| **DSH-BOOST** | 是否原生且高效地使用 Cordis？ | LEV-1–8 | measured / not-measured / failed / stale |

规则：**跳过不是通过**；`static` 不是 `runtime`；**BOOST 不是闸门**；兼容性是包作者的声明，不是测试结果。见 [docs/TRACKS.md](docs/TRACKS.md)。

## v0.16.0（schema v0.5）里有什么

| 文件 | 含义 |
|---|---|
| `data/hosts.json` | DSH 发布版本（tag → version → date） |
| `data/matrix.json` | 插件 × host 兼容性**加上** `standards` 轨道、`evidence`、`risk` 与 `gate` |
| `data/tracks.json` | 各 ENTRY/FLOW/BOOST 状态与 gate 判定的计数 |
| `data/capabilities.json` | 能力 / 风险聚合 |
| `spec/tracks.json` | HCB 对 `dsh-levels/1` 的消费方映射 |
| `schema/hcb.schema.json` | 数据格式的 JSON Schema（v0.5） |
| `data/roster.json` | 官方 dsh-kit 家族 roster（112）+ 外部插件 |
| `data/coverage.json` | 相对 roster 的覆盖率 |
| `scripts/coverage.mjs` | 可复现性检查 |
| `scripts/collect.mjs` | 可复现的采集器；同一版本保留已有 checked 证据 |
| `scripts/audit-entry.mjs` | **v0.5**：打包 + 静态 ENTRY 检查 -> 证据补丁（可选 `--merge`） |
| `scripts/migrate-v05.mjs` | 一次性的 v0.4 -> v0.5 矩阵迁移 |
| `scripts/validate.mjs` | 校验矩阵、证据、汇总与闸门 |
| `data/runtime/index.json` | runtime-tested 层索引：各 host、摘要、来源指针、与声明矩阵的重叠 |
| `data/runtime/<host>/` | 原样保存的 rc.2 / rc.3 运行输出（`matrix.json`、`plugins.json`、`provenance.json`、`evidence/`） |
| `scripts/import-runtime.mjs` | 校验并导入已完成的 runtime 运行到 `data/runtime/<host>/` |
| `scripts/verify-runtime.mjs` | 复算 runtime 层哈希，校验来源与索引 |
| `scripts/readiness.mjs` | 离线的 profile 升级就绪 CLI（`hcb-upgrade-readiness/1`，JSON + Markdown） |
| `scripts/lib/readiness.mjs` | readiness 清单解析、求值与格式化（无网络、无模型） |
| `docs/UPGRADE-READINESS.md` | readiness 契约、优先级、证据范围与限制 |
| `docs/EVIDENCE.md` | 证据契约与复跑指南 |
| `.github/actions/check` | 可直接引用的 CI 检查 |
| `index.html` | 静态查看器（GitHub Pages） |

**证据等级**：

| 等级 | 由谁产出 | 证明了什么 |
|---|---|---|
| `declared` | npm 元数据 / `package.json#dsh.standards` | 只有作者的声明 |
| `checked` | `scripts/audit-entry.mjs` -> `dsh-standards@1.7.0 --scope entry --entry-claim static`（默认 **1.7.0**；历史行由 `row.evidence.checker` 标注 —— v0.6–v0.8.2 各轮用的是 `1.6.10`，v0.8.2 中的 `dsh-permission-rules` 除外） | 已发布的 tarball 被静态检查过；**没有启动** |
| `tested` | 真实的 DSH 宿主启动（ENTRY G0–G3；未来的 harness） | 观测到了运行时行为 |

v0.5 交付的是 `declared` 与 `checked` 机制。`tested` 已定义，但不是由 `audit-entry.mjs` 产出的；那个脚本刻意只做静态检查。字段契约、失败 / blocked 语义以及精确的复跑命令见 [`docs/EVIDENCE.md`](docs/EVIDENCE.md)。

## 声明覆盖（2026-11-15，v0.14.0 数据）

本节是**声明兼容矩阵**：143 行，`latestHost=0.2.2-rc.3`。这些行**没有**针对 DSH 0.3.0-rc.2 / 0.3.0-rc.3 逐行重审；运行时证据在下方独立的数据层中。

- **143 个插件** = 完整的 112 包 dsh-kit 家族（34 个主线默认 + 53 个主线可选 + 10 个仅目录 + 15 个领域）+ 31 个外部插件
- **123** 个声明了 `engines.dsh`；**20** 个是 `unknown`
- **21** 个声明了 `dsh.standards`；**122** 个是 `not-declared`
- ENTRY：**14 个 `runtime` + 127 个 `recognized` + 2 个 `failed`**（129 checked + 14 tested），0 个 `not-run`，0 个 `unknown` —— runtime 行：guide、budget、defend、mask、memento、observe、test-drive、checkpoint-rewind、claude-move、data-quality、doublecheck、session-sync、auto-review、permission-rules（均为 G0–G3，host 0.2.2-rc.3）
- FLOW：**3 个 `manual` + 18 个 `not-run` + 122 个 `unknown`** —— `manual` 不是 `runtime`；没有任何插件给出运行时 FLOW 声明
- 证据：**0 个 `declared`、129 个 `checked`、14 个 `tested`**。14 个 tested 行在 host 0.2.2-rc.3 上通过了真实的 G0–G3 启动；其余是静态 `checked`。
- 检查器：**143/143 行都在 `dsh-standards@1.7.0` 上**（0 行仍停留在 `1.6.10`）。v0.10.2 重审了仍带 `1.6.10` 的 95 行；v0.10.3 重审了四个升级行；v0.11.1 重审了 12 个 release 刷新。ENTRY 现为**14 个 `runtime` + 127 个 `recognized` + 2 个 `failed`**，且每一行都由 `row.evidence.checker` 标注。
- 风险：13 high、66 medium、64 unknown（此前是 3 / 63 / 77 —— 刷新的行现在声明了能力）
- 闸门：2 个 `blocked`（`dsh-checkers` 与 `dsh-session-fork`，两者 ENTRY 都是 `failed`）、31 个 `review`、108 个 `pilot`、**2 个 `production-candidate`**（`dsh-auto-review` 与 `dsh-plugin-guide`：ENTRY runtime + FLOW manual + 风险 medium）。刷新的高能力行中有九个从 `pilot` 移到 `review`。

> 近乎为零的 `dsh.standards` 采用率本身就是一项发现。闸门是一个**兼容性/风险启发式**，不是质量评级。

## 相对官方 roster 的覆盖（2026-11-15）

HCB 以官方 `dsh-kit` 家族 roster（112 个包）为基准来衡量，而不是临时凑的名单：

| 分组 | 总数 | HCB 已覆盖 | 已 checked | 缺失 | 声明轨道 | 兼容性已声明 |
|---|---:|---:|---:|---:|---:|---:|
| mainline-default | 34 | 34 | 34 | 0 | 21 | 34 |
| mainline-opt-in | 53 | 53 | 53 | 0 | 0 | 53 |
| catalog-only | 10 | 10 | 10 | 0 | 0 | 10 |
| domain | 15 | 15 | 15 | 0 | 0 | 15 |
| external | 31 | 31 | 31 | 0 | 0 | 11 |

**112 / 112 个家族包（100%）都已覆盖并 `checked`**，**全部 31 个外部插件**同样如此。覆盖是完整的，但**证据深度不是**：只有 21 个插件声明了轨道，14 个有 ENTRY runtime。v0.6.0 为整个 mainline-default 集合加上静态 `checked` 流水线（34/34）；v0.7.0 开始 mainline-opt-in（19/53）；v0.8.0 完成全部 53 个 opt-in 行并加入最初 2 个 catalog-only 行（整体 96 checked）；v0.8.2 刷新三个变更的包版本，`checked` 保持 96，并用 16-ID 的检查器 1.7.0 重审 `dsh-permission-rules`（恢复 `recognized`）。v0.9.0 用 `dsh-standards@1.7.0` 审计完最后 8 个 catalog-only 与全部 15 个 domain 行（新增 23 个；96 -> 119 checked），家族封闭在 112/112 `checked`。**v0.10.0 用 `dsh-standards@1.7.0` 审计最后 24 个 `declared` 外部行（119 -> 143 checked）：23 个 `recognized`、1 个 `failed`（`dsh-session-fork@0.4.0`，已发布 tarball 缺少其声明的 `lib/index.js`）。** v0.10.2 用 `dsh-standards@1.7.0` 重审仍标 `1.6.10` 的 95 行（0 个 ENTRY/gate 变动；143 行现在全部记录 1.7.0），1.7.0 成为默认检查器。**v0.10.3 吸收了四个新版本 —— `dsh-lsp-actions@0.5.21`、`dsh-doublecheck@0.9.32`、`dsh-memento@0.5.31`、`dsh-session-sync@0.3.2` —— 四者都用 `1.7.0` 重审（全部 `recognized`，13/14 项检查，0 阻塞），并记录它们新的 `dsh.standards` 声明（声明轨道 5 -> 9；闸门分布不变）。** **v0.11.1 吸收 12 个新版本 —— `dsh-research-report@0.4.2`、`dsh-local-ai@0.2.27`、`dsh-industry-research@0.3.26`、`dsh-checkpoint-rewind@0.6.35`、`dsh-defend@0.3.28`、`dsh-claude-move@0.4.20`、`dsh-budget@0.4.26`、`dsh-data-quality@0.3.27`、`dsh-mask@0.2.25`、`dsh-fund-research@0.5.4`、`dsh-observe@0.2.28`、`dsh-test-drive@0.3.26` —— 十二者都用 `1.7.0` 重审（全部 `recognized`，13/14 项检查，0 阻塞），记录 52 条新能力与 12 个新的 `dsh.standards` 声明（声明轨道 9 -> 21）。** 143 个声明行仍缺运行时重审；下方独立的 runtime-tested 层是第一批运行时证据。

运行 `npm run coverage` 可复现；以矩阵推导出的输出为准（已提交的 `data/coverage.json` 是历史快照）。

## 运行时实测层（2026-12-17）

[dsh-hcb-runtime-matrix](https://github.com/PerryLink/dsh-hcb-runtime-matrix) runner 在真实 DSH host 上执行隔离的 install + dump-config + web boot。结果是一套**独立数据集**，按 host 原样复制到 `data/runtime/<host>/`（矩阵、插件清单、来源、证据），由 `data/runtime/index.json` 索引。行保留各自的 host 与包版本；rc.2 证据不会被改标为 rc.3。

| host | 行数（core / control） | pass | pass-install-dump | partial | fail | 证据 | 运行（UTC） |
|---|---:|---:|---:|---:|---:|---|---|
| 0.3.0-rc.2 | 83（76 / 7） | 76 | 2 | 0 | 5 | 567 个文件 / 4,849,872 B | 2026-12-15 |
| 0.3.0-rc.3 | 83（76 / 7） | 75 | 2 | 0 | 6 | 564 个文件 / 4,823,233 B | 2026-12-17 |
| **合计** | **166（152 / 14）** | **151** | **4** | **0** | **11** | **1,131 个文件 / 9,673,105 B** | |

- **最新 runtime-tested host：0.3.0-rc.3**（`data/runtime/index.json#latestHost`）。声明矩阵的 `latestHost` 仍为 **0.2.2-rc.3**，两层不合并。
- **rc.3 复跑**：同一 83 行清单；30 个官方 `@deepseek-ai/*` core 行与 tencent-meeting 构建门控制行改钉 `0.3.0-rc.3`（共 31 个 spec）。社区与 PerryLink/HCB 行沿用 2026-12-15 的版本，bare-name 控制行保持裸名。命令与来源见 `data/runtime/0.3.0-rc.3/provenance.json`。运行时间 2026-12-17 04:42:12–04:48:58 UTC（6m34s；bootstrap 32.1s），Node v24.22.3 / npm 11.19.1 / pnpm 12.21.0 / WSL2 Linux x64；host runtime 是临时 Linux-native npm 副本 `@deepseek-ai/dsh@0.3.0-rc.3`。
- **rc.3 失败 6 行**：`community-remote`（`dsh-remote@1.6.10` 的 `engines.dsh` 不含 rc.3）、`control-remote-unpinned`（裸名解析到 1.6.11 被拒）、`control-tencent-meeting-build-gate`（构建审批门拦 `@tencentcloud/tmeet@1.1.3`）、`official-cua-mcp`（构建审批门拦 3 个包）、`community-agent-compare`（4.0.0 只声明到 rc.2）、`community-ops`（0.5.8 只声明到 rc.2）。**0 次 boot 失败/超时**；按设计有 2 行 `pass-install-dump`（非 bundle 的 `dsh-plugin-catalog` 与 `dsh-hcb`）。
- **相对 rc.2 的 5 个状态变化**：`community-remote`、`community-agent-compare`、`community-ops` 由 pass 变 fail；`control-union-search-unpinned`（解析到 0.41.81）与 `control-cost-meter-unpinned`（解析到 1.9.117）由 fail 变 pass，属于 release-age 窗口变化，不是插件修复。
- **rc.3 失败对照**：rc.2 的 5 个 fail 是 `official-cua-mcp` 加 4 个控制行（remote、tencent-meeting、union-search、cost-meter）。
- **rc.3 默认行为**：DSH 0.3.0-rc.3 起 CUA 默认开启，Chat preset 收紧为 web search/fetch。本轮只做 install + dump-config + web boot：75 个可 boot 行全部通过；`dsh-cua-mcp` 自身仍被安装审批门挡住，因此不对 CUA 功能下结论，Chat 模式也未做交互测试。结果按实测记录，不从默认开关推断插件结论。
- **覆盖边界（不是 143 行都已验证）**：声明矩阵有 143 行，latestHost=0.2.2-rc.3；运行时层每个 host 覆盖 83 个包版本。只有 7 个名字重叠，**没有相同 `name@version`**（见 `data/runtime/index.json#declaredMatrix.runtimeOverlap`）。143 行没有针对 0.3.0-rc.2 / 0.3.0-rc.3 逐行重审，故不宣称它们都经过运行时验证。声明矩阵中 14 个 `tested` 行是另一套 G0–G3 检查器证据（锚定 0.2.2-rc.3）。
- **pass 的含义**：证明 install + 包层组合 + 模块解析 + Loader tree 完整挂载到 `dsh web:` 启动行（`web` 模板）。不验证插件功能、凭据、真实 SaaS、模型调用、UI 交互、Windows/CUA/语音/桌面行为，也不验证 headless/acp/sdk 模板。
- **来源与校验**：每个 host 目录含 `provenance.json`（来源仓库/commit/命令、矩阵与插件哈希、证据数量/字节）；所有证据文件哈希都在 `matrix.json` 中。`npm run verify:runtime` 会复算整个层并校验索引。详见 [`docs/EVIDENCE.md`](docs/EVIDENCE.md) §11。

## 升级就绪（profile / 插件清单）

`hcb readiness` 只用仓库内数据回答一个 profile 级问题：给定精确 `name@version` 插件清单与目标 DSH host，每个插件是 `ready`、`risk` 还是 `unknown`？

```bash
cat > plugins.json <<'EOF'
["dsh-auto-review@0.15.6", "dsh-remote@1.6.10", "dsh-plugin-catalog@2026.1215.35449"]
EOF
node scripts/hcb-cli.mjs readiness plugins.json --target-host 0.3.0-rc.3 --format json
node scripts/hcb-cli.mjs readiness plugins.json --target-host 0.3.0-rc.3 --format markdown
```

- **ready** — 目标 host 对精确版本有正面 HCB 证据（runtime pass/pass-install-dump，或已复核的 declared-compatible 行），且没有负面信号。
- **risk** — 存在负面信号：runtime fail/partial、已复核的 declared-incompatible 行、声明的 `engines.dsh` 范围排除目标 host，或可选 PEX 记录为 `deprecated`/`yanked`。
- **unknown** — 目标 host 没有精确证据（不是失败结论）。

清单接受纯文本 `name@version` 列表、JSON 数组、`{"plugins":[...]}` 或 `{"dependencies":{"name":"version"}}`。报告是确定性的，不联网、不调用模型。`--pex <feed-dir>` 可选地按 `name@version` 关联 PEX 记录，并附上其 id/hash、yank/review 状态与引用。证据引用带仓库相对路径、`--source-ref` 固定的 URL 与文件 SHA-256；行状态直接取自 HCB，不做推断。默认目标是最新 runtime host。

范围：runtime 证据来自 WSL2/Linux x64、`web` 模板、install + dump-config + web boot；不覆盖 Windows/macOS 运行时。声明行是 `latestHost=0.2.2-rc.3` 的 143 行快照，未针对 0.3.0-rc.2/rc.3 重新复核。外部 live 问题（例如上游讨论
[deepseek-ai/deepseek-harness#15866](https://github.com/deepseek-ai/deepseek-harness/discussions/15866)，一个 Windows 沙箱报告）只作为外部事实引用，不编码为 HCB 行。没有执行任何外部 profile 验证，也不宣称“10 个外部 profile”。这**不是安全认证，也不是官方 DeepSeek 结论**。完整契约、优先级与限制见 [`docs/UPGRADE-READINESS.md`](docs/UPGRADE-READINESS.md)。

## CLI

![dsh-hcb 动图：仓库自带 CLI 的真实运行 —— dsh-auto-review 这一行解析为 declared-compatible、ENTRY=runtime FLOW=manual、证据 tested、gate 为 production-candidate；随后 coverage 打印按 roster 分组后的 143 行矩阵](docs/assets/dsh-hcb-demo.gif)

*动图是仓库自带脚本对着已提交矩阵的真实输出（先 `node scripts/hcb-cli.mjs check dsh-auto-review`，再 `node scripts/coverage.mjs`；2026-11-21 复跑，不联网）。所有数字都由脚本从 `data/matrix.json` 读出，不是手写进 README 的。*

```bash
node scripts/hcb-cli.mjs check dsh-auto-review
node scripts/badge.mjs dsh-auto-review > badge.svg
node scripts/hcb-cli.mjs readiness plugins.json --target-host 0.3.0-rc.3

# v0.5 证据审计（默认 dry run）
node scripts/audit-entry.mjs dsh-plugin-guide
node scripts/audit-entry.mjs dsh-plugin-guide --merge   # 先审补丁
npm run validate
npm test
```

## 快速开始

```bash
npm install
npm run collect   # 提高速率上限需要 GITHUB_TOKEN
npm run validate
npm run verify:runtime   # 复算并校验 runtime-tested 层
python3 -m http.server 8080   # 打开 index.html
```

## 在 CI 里使用

```yaml
- uses: PerryLink/dsh-hcb/.github/actions/check@main
  with:
    package: your-npm-package
```

它会打印兼容性 + 轨道 + 闸门；默认只在 `declared-incompatible` 时失败。见 [docs/CI.md](docs/CI.md)。

## 如何加入一个插件

1. 把 npm 包名加进 `data/plugins.seed.json`。
2. 运行 `npm run collect`。
3. 可选但推荐：运行 `node scripts/audit-entry.mjs <package>`，审阅补丁后再 `--merge`；把原始报告提交到 `evidence/` 下。
4. 提 PR，带上重新生成的 `data/*.json`、证据报告/补丁，以及理由。checked 行必须包含它的 `reportPath`。

## 这不是什么

- 不是安全审计。声明的能力 ≠ 实际行为。
- 不是功能测试。`checked` 是静态 tarball 检查；runtime 层记录的是指定 host 上的 install + dump-config + web boot，不验证插件功能、凭据或 SaaS。
- 不是排名。没有总分；ENTRY/FLOW/BOOST 彼此分开。
- 不是认证。`production-candidate` 只表示 HCB 在它所知道的检查里没发现阻塞。
- 不是安全认证，也不是官方 DeepSeek 结论。readiness 里的 `ready` 是兼容性/证据信号，不是安全 verdict；PEX 的 deprecated/yanked 是生命周期信号，不是安全审计。
- 不是 profile 校验器。`hcb readiness` 只评估 `name@version` 列表；不解析真实 profile、不组合宿主，也不验证 10 个外部 profile（未执行任何外部 profile 验证）。
- 不是官方。不要用 DeepSeek 的名字/标志暗示背书。

## 路线图

- **v0.4** 覆盖全家 112 个包 + 三条轨道 + 风险/闸门。
- **v0.5** 证据层：`declared` / `checked` / `tested`、静态审计流水线、补丁。
- **v0.6** 完成 mainline-default 的静态 `checked` 覆盖（34/34；整体 41 checked）；运行时 `tested` 矩阵、能力差异与 stale 告警仍是后续工作。
- **v0.7** mainline-opt-in 53 行中的前 19 行静态 `checked`（整体 60 checked）。
- **v0.8** 完成 mainline-opt-in（53/53），并加入 10 个 catalog-only 行中的前 2 行静态 `checked`（整体 96 checked）；剩余 8 个 catalog-only、15 个 domain、24 个 external 行以及运行时 `tested` 仍是后续工作。
- **v0.8.1** 从 npm 刷新 `dsh-auto-review@0.15.2`、`dsh-permission-rules@0.8.1` 与 `dsh-plugin-guide@0.5.9`；三者重审（`checked` 保持 96）；在 16-ID 检查器能校验 `sessions:write` 之前，`dsh-permission-rules` 的 ENTRY 保持 `blocked`；为 auto-review 与 permission-rules 记录 FLOW `manual`（绝不是 `runtime`）。
- **v0.9** 收尾家族：剩余 8 个 catalog-only + 15 个 domain 行用 `dsh-standards@1.7.0` 静态 `checked`（新增 23；整体 119 checked；112/112 家族 `checked`）；24 个外部行仍为 `declared`，运行时 `tested` 仍是后续工作。
- **v0.10** 收尾矩阵：剩余 24 个外部行全部用 `dsh-standards@1.7.0` 静态 `checked`（119 -> 143 checked；**0 个 `declared`**），23 个 `recognized` + 1 个 `failed`（`dsh-session-fork@0.4.0`，缺少构建产物入口）。没有 `tested` 证据；运行时 `tested`、能力差异与 stale 告警仍是后续工作。
- **v0.10.2** 统一检查器：用 `1.7.0` 重审仍停留在 `dsh-standards@1.6.10` 的 95 行（143/143 现在都是 1.7.0；ENTRY 仍是 141 `recognized` + 2 `failed`），把 1.7.0 设为默认，并用 `row.evidence.checker` 标注历史行。
- **v0.10.3** 吸收 `dsh-lsp-actions@0.5.21`、`dsh-doublecheck@0.9.32`、`dsh-memento@0.5.31` 与 `dsh-session-sync@0.3.2`：四次 `1.7.0` 重审，全部 `recognized`（13/14，0 阻塞）；声明轨道 5 -> 9；ENTRY/gate 不变（141 `recognized` + 2 `failed`；2 blocked / 21 review / 120 pilot）。
- **v0.11.1** 吸收 12 个新版本（`dsh-research-report@0.4.2` 到 `dsh-test-drive@0.3.26`）：12 次 `1.7.0` 重审，全部 `recognized`（13/14，0 阻塞），52 条能力，声明轨道 9 -> 21；九个高能力行从 `pilot` 移到 `review`，因此闸门是 2 blocked / 30 review / 110 pilot / 1 production-candidate。`dsh-mcp-panel`（0.6.32 未发布）与 `dsh-click`（0.3.29；0.3.30 在定范围时尚未发布）保持旧版本。
- **v0.16.0** 新增离线 profile 升级就绪（`hcb-upgrade-readiness/1`），合并声明矩阵、两个 runtime host 与可选 PEX feed；两层数据保持分离，每条结论都限定在证据范围内。
- **v1.0** 稳定 schema + CI action + 每周刷新 + DOI。

## 许可

MIT（代码与数据）。见 `LICENSE`。轨道模型来自 dsh-standards，为 Apache-2.0；见 `NOTICE.md`。
