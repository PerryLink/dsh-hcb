# 异议复核与纠错流程（Dispute & Re-check Policy）

> **Best-effort community maintenance — no fixed response SLA.**  
> 本仓库为社区独立维护的只读事实汇编，与 DeepSeek 官方无关，不构成安全审计、质量评分、排名或官方认证。本流程不设定固定响应时限（无 72 小时或其他 SLA 承诺）。

## 1. 适用范围

如果你是插件作者或社区使用者，认为 `data/matrix.json` 或 `feed/v1/` 中的某条客观记录存在以下偏差，欢迎提交异议：
- `declaredRange` / `capabilities` 与当前 npm 已发布版本不符；
- `evidence`（静态 `checked` 或运行时 `tested`）存在工具误报、宿主环境异常或可复现性问题；
- `observed` 机械观测项（`hasPostinstall` / `staticImports`）解析错误。

## 2. 提交方式

请使用仓库的 **[Dispute / Re-check Request](.github/ISSUE_TEMPLATE/dispute-recheck.yml)** Issue 模板，并尽量提供：
1. 包名与精确版本号（如 `dsh-example@1.2.3`）；
2. 有异议的具体字段路径与当前记录值；
3. 本地复跑命令输出或可验证的公开依据链接。

## 3. 处理与留痕原则

1. **客观事实表述**：本仓库不使用“恶意 / 不安全 / 劣质”等主观定性措辞，仅修正可核验的客观字段。
2. **标记异议而非静默删除**：确认收到有效异议后，维护者可将对应记录的 `dispute` 置为 `{"status": "open", "issueUrl": "<issue-link>"}`；历史快照与失败证据不会静默篡改或抹除。
3. **复跑与更正**：经主仓隔离环境重新拉取 npm tarball 复跑确认后，发布新快照更正数据并在 Issue 中记录复跑日志哈希与更正说明，同时将 `dispute.status` 更新为 `resolved`。
