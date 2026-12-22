<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/dsh-hcb-hero-en-dark.webp">
  <img src="docs/assets/dsh-hcb-hero-en-light.webp" width="100%" alt="dsh-hcb: the matrix row for dsh-auto-review@0.15.3 at host 0.2.2-rc.3 — compat declared-compatible, tracks ENTRY=runtime FLOW=manual, tested evidence, risk medium, gate production-candidate — with the three tracks and three evidence levels on the right">
</picture>

# HCB — Host Compatibility Baseline for DeepSeek Harness plugins

**Declared compatibility + declared adoption tracks, with an explicit `declared / checked / tested` evidence ladder — plus a separate runtime-tested layer for DSH 0.3.0-rc.2 and 0.3.0-rc.3.**

*Not a score, not a certification, and not a runtime guarantee. Independent community project — not affiliated with DeepSeek.*

[简体中文](README-zh.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![self-check](https://github.com/PerryLink/dsh-hcb/actions/workflows/self-check.yml/badge.svg)](https://github.com/PerryLink/dsh-hcb/actions/workflows/self-check.yml)
[![npm](https://img.shields.io/npm/v/dsh-hcb.svg)](https://www.npmjs.com/package/dsh-hcb)
[![license](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

</div>

> **HCB is the data/gate subproject of [dsh-standards](https://github.com/PerryLink/dsh-standards).**
> Rules, checker and ENTRY/FLOW/BOOST definitions live in dsh-standards. This repo holds the compatibility matrix, tracks data, the v0.5 evidence layer, risk and `hcb-gate/1`.
> Independent community project. **Not affiliated with DeepSeek.**

**Official:** [GitHub (canonical)](https://github.com/PerryLink/dsh-hcb) · [npm](https://www.npmjs.com/package/dsh-hcb) · [Gitee mirror](https://gitee.com/perrylink/dsh-hcb) · [GitCode mirror](https://gitcode.com/PerryLink/dsh-hcb)

**Latest declared host:** 0.3.0-rc.4 (143-row declared snapshot, 2026-12-19) · **Latest runtime-tested host:** 0.3.0-rc.3 (separate layer; see below)

```bash
npx dsh-hcb check dsh-auto-review
```

DSH ships fast and breaks compatibility often. Plugin authors and enterprise buyers have no single place to answer:

- Which DSH versions does this plugin *declare* support?
- Does it declare **DSH-ENTRY / DSH-FLOW / DSH-BOOST** status — and with what evidence?
- Has anybody independently **checked** the published tarball, or is the row still only a claim?
- What capability surface does it request?
- Is it ready to pilot, or does it need review first?

HCB answers these from package metadata (`engines.dsh`, `peerDependencies`, `dsh.capabilities`, `dsh.standards`), DSH GitHub releases, and — for rows that have been audited — a stored checker report.

---

<!-- automd:npm-downloads -->
> npm 累计下载量：**5,387**（2026-11-14 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-11-14:2026-12-21/dsh-hcb)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

## Three tracks, not three levels

HCB follows the [dsh-standards](https://github.com/PerryLink/dsh-standards) model. **ENTRY / FLOW / BOOST are independent tracks; they are never summed into a score.**

| Track | Question | Gates | Evidence states |
|---|---|---|---|
| **DSH-ENTRY** | can it be recognized, installed, booted? | G0–G5 | runtime / recognized / static / blocked / failed / not-run / stale |
| **DSH-FLOW** | can a user install, configure, use, recover, uninstall? | J1–J8 | runtime / manual / not-run / failed / stale |
| **DSH-BOOST** | does it use Cordis natively and efficiently? | LEV-1–8 | measured / not-measured / failed / stale |

Rules: **a skip is not a pass**; `static` is not `runtime`; **BOOST is not a gate**; compatibility is a claim by the package author, not a test result. See [docs/TRACKS.md](docs/TRACKS.md).


<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/dsh-hcb-flow-v5-dark.svg">
  <img src="docs/assets/dsh-hcb-flow-v5-light.svg" width="100%" alt="dsh-hcb structure: npm metadata and DSH release data are collected into the matrix, a static tarball audit from dsh-standards produces an evidence patch, ENTRY/FLOW/BOOST stay independent tracks, and the hcb-gate/1 decision is derived from compatibility and risk; declared/checked/tested is the evidence layer">
</picture>

*Structure: collect → audit → gate; `data/matrix.json` is the source, `row.evidence.checker` labels every audit, and declared/checked/tested are the three evidence levels — a skip is not a pass and static is not runtime. The token labels inside the diagram are the real file, script and track names, so the same picture serves all five languages.*

## What is in v0.16.2 (schema v0.5)

| File | Meaning |
|---|---|
| `data/hosts.json` | DSH releases (tag → version → date) |
| `data/matrix.json` | plugin × host compatibility **plus** `standards` tracks, `evidence`, `risk`, and `gate` |
| `data/tracks.json` | counts per ENTRY/FLOW/BOOST state and gate decision |
| `data/capabilities.json` | capability / risk aggregation |
| `spec/tracks.json` | HCB's consumer mapping of `dsh-levels/1` |
| `schema/hcb.schema.json` | JSON Schema (v0.5) for the data format |
| `data/roster.json` | canonical dsh-kit family roster (112) + external |
| `data/coverage.json` | coverage vs roster |
| `scripts/coverage.mjs` | reproducibility check |
| `scripts/collect.mjs` | reproducible collector; preserves checked evidence for the same version |
| `scripts/audit-entry.mjs` | **v0.5**: pack + static ENTRY check -> evidence patch (optional `--merge`) |
| `scripts/migrate-v05.mjs` | one-shot v0.4 -> v0.5 matrix migration |
| `scripts/validate.mjs` | validates the matrix, evidence, summary and gate |
| `data/runtime/index.json` | runtime-tested layer index: hosts, summaries, provenance pointers, declared-matrix overlap |
| `data/runtime/<host>/` | verbatim rc.2 / rc.3 run output (`matrix.json`, `plugins.json`, `provenance.json`, `evidence/`) |
| `scripts/import-runtime.mjs` | verify and import a completed runtime run into `data/runtime/<host>/` |
| `scripts/verify-runtime.mjs` | re-hash the runtime layer, verify provenance and the index |
| `scripts/readiness.mjs` | offline profile upgrade-readiness CLI (`hcb-upgrade-readiness/1`, JSON + Markdown) |
| `scripts/lib/readiness.mjs` | readiness manifest parser, evaluator and formatters (no network, no model) |
| `docs/UPGRADE-READINESS.md` | readiness contract, precedence, evidence scope and limits |
| `docs/EVIDENCE.md` | evidence contract and re-run guide |
| `.github/actions/check` | drop-in CI check |
| `index.html` | static viewer (GitHub Pages) |

**Evidence levels**:

| Level | Produced by | Proves |
|---|---|---|
| `declared` | npm metadata / `package.json#dsh.standards` | the author's claim only |
| `checked` | `scripts/audit-entry.mjs` -> `dsh-standards@1.7.0 --scope entry --entry-claim static` (default **1.7.0**; historical rows are labeled by `row.evidence.checker` — v0.6–v0.8.2 rounds used `1.6.10`, except `dsh-permission-rules` in v0.8.2) | the published tarball was statically examined; **no boot** |
| `tested` | a real DSH host boot (ENTRY G0–G3; future harness) | runtime behaviour was observed |

v0.5 ships the `declared` and `checked` machinery. `tested` is defined but is
not produced by `audit-entry.mjs`; the script is intentionally static-only.
See [`docs/EVIDENCE.md`](docs/EVIDENCE.md) for the field contract, failure /
blocked semantics, and the exact re-run commands.

## Declared coverage (2026-12-19, v0.16.2 data)

This section is the **declared compatibility matrix**: 143 rows at
`latestHost=0.3.0-rc.4`. Compatibility with rc.4 is computed from each package's
declared `engines.dsh` / DSH peer range; the rows were **not** runtime-reviewed
for DSH 0.3.0-rc.4, and the runtime evidence is a separate dataset below. The
2026-12-19 `collect` refreshed 126 rows to newer npm versions; because it carries
`checked`/`tested` evidence only for the exact same version, those rows reset to
`declared`. No 0.3.0 stable existed at this snapshot. The hero and demo images
are historical illustrations; the numbers in this section are current.

- **143 plugins** = the full 112-package dsh-kit family (34 mainline-default + 53 opt-in + 10 catalog-only + 15 domain) + 31 external
- **123** declare `engines.dsh`; **20** are `unknown`
- **6** declare `dsh.standards`; **137** are `not-declared`
- ENTRY: **17 `recognized` + 1 `failed` + 4 `not-run` + 121 `unknown`** (17 checked + 126 declared); no `runtime` row in this snapshot
- FLOW: **0 `manual` + 6 `not-run` + 137 `unknown`** — `manual` is not `runtime`; no plugin has a runtime FLOW claim
- BOOST: **0 `measured` + 6 `not-measured` + 137 `unknown`**
- Evidence: **126 `declared`, 17 `checked`, 0 `tested`**. The 126 rows reset because their versions changed; earlier-version `checked`/`tested` reports remain in git history and `evidence/`.
- Checker: **17/143 rows** carry a static `dsh-standards@1.7.0` report; 126 rows are `declared` with no stored report. "checked" means only the static tarball inspection.
- Risk: 3 high, 67 medium, 73 unknown
- Gate: 1 `blocked` (`dsh-session-fork@0.4.0`, `failed` ENTRY), 22 `review`, 120 `pilot`, 0 `production-candidate`. The two rows that were `production-candidate` on 2026-11-15 (`dsh-auto-review` and `dsh-plugin-guide`) moved to newer versions and now sit at `pilot`.

> The near-zero `dsh.standards` adoption is itself a finding. The gate is a **compatibility/risk heuristic**, not a quality grade.

## Coverage vs canonical roster (2026-12-19)

HCB is measured against the canonical `dsh-kit` family roster (112 packages), not an ad-hoc list:

| Group | Total | Covered by HCB | Checked | Missing | Declared tracks | Compat declared |
|---|---:|---:|---:|---:|---:|---:|
| mainline-default | 34 | 34 | 1 | 0 | 6 | 34 |
| mainline-opt-in | 53 | 53 | 0 | 0 | 0 | 53 |
| catalog-only | 10 | 10 | 0 | 0 | 0 | 10 |
| domain | 15 | 15 | 0 | 0 | 0 | 15 |
| external | 31 | 31 | 16 | 0 | 0 | 11 |

**All 143 rows are covered** (112/112 family + 31 external); 17 are `checked` (1 mainline-default + 16 external) and 126 are `declared`. Coverage is complete, but **evidence depth is low**: only 6 plugins declare tracks and no row carries ENTRY runtime in this declared layer. The long v0.6–v0.11.1 audit history is in `CHANGELOG.md`; earlier snapshots and their evidence remain in git history.

Run `npm run coverage` to reproduce; the matrix-derived output is authoritative (the committed `data/coverage.json` was regenerated for this snapshot).

## Runtime-tested layer (2026-12-17)

The [dsh-hcb-runtime-matrix](https://github.com/PerryLink/dsh-hcb-runtime-matrix)
runner performed isolated install + dump-config + web-boot runs against real
DSH hosts. Its results are a **separate dataset** copied into
`data/runtime/<host>/` (matrix, plugin list, provenance, evidence), indexed by
`data/runtime/index.json`. Rows keep their host and package version; rc.2
evidence is never relabeled rc.3.

| Host | Rows (core / control) | pass | pass-install-dump | partial | fail | Evidence | Run (UTC) |
|---|---:|---:|---:|---:|---:|---|---|
| 0.3.0-rc.2 | 83 (76 / 7) | 76 | 2 | 0 | 5 | 567 files / 4,849,872 B | 2026-12-15 |
| 0.3.0-rc.3 | 83 (76 / 7) | 75 | 2 | 0 | 6 | 564 files / 4,823,233 B | 2026-12-17 |
| **total** | **166 (152 / 14)** | **151** | **4** | **0** | **11** | **1,131 files / 9,673,105 B** | |

- **Latest runtime-tested host: 0.3.0-rc.3** (`data/runtime/index.json#latestHost`). The declared matrix's `latestHost` is **0.3.0-rc.4** after the 2026-12-19 refresh; the two layers are not merged (see the coverage boundary below).
- **rc.3 re-run:** the same 83-row list, with the 30 official `@deepseek-ai/*`
  rows and the tencent-meeting build-gate control re-pinned to `0.3.0-rc.3`
  (31 spec pins in total). Community and PerryLink/HCB versions were held at
  their 2026-12-15 pins for comparison; bare-name controls stayed bare. Command
  (from `data/runtime/0.3.0-rc.3/provenance.json`):

  ```bash
  node run.mjs --bootstrap-runtime --dsh-version 0.3.0-rc.3 \
    --plugins runs/0.3.0-rc.3/plugins.json --out runs/0.3.0-rc.3 \
    --checkpoint --install-timeout-ms 120000
  ```

  Run window 2026-12-17 04:42:12–04:48:58 UTC (6m34s; bootstrap 32.1s), Node
  v24.22.3 / npm 11.19.1 / pnpm 12.21.0 / WSL2 Linux x64, registry npmmirror.
  The host runtime was a temporary Linux-native npm copy of
  `@deepseek-ai/dsh@0.3.0-rc.3`, not the Windows global install and not
  `~/.dsh`.
- **rc.3 failures (6):** `community-remote` (`dsh-remote@1.6.10`, its
  `engines.dsh` excludes rc.3), `control-remote-unpinned` (bare name resolved
  to 1.6.11 and was rejected), `control-tencent-meeting-build-gate` (pnpm
  build-approval gate still blocks `@tencentcloud/tmeet@1.1.3`),
  `official-cua-mcp` (same gate blocks 3 packages), `community-agent-compare`
  (4.0.0 declares only up to rc.2) and `community-ops` (0.5.8 declares only up
  to rc.2). There were **0 boot failures/timeouts**; 2 rows are
  `pass-install-dump` by design (non-bundle `dsh-plugin-catalog` and `dsh-hcb`).
- **Status changes vs rc.2 (5):** `community-remote` pass -> fail,
  `community-agent-compare` pass -> fail, `community-ops` pass -> fail;
  `control-union-search-unpinned` fail -> pass (resolved 0.41.81) and
  `control-cost-meter-unpinned` fail -> pass (resolved 1.9.117); both are
  release-age control flips, not plugin fixes.
- **rc.2 failures (5):** `official-cua-mcp` plus 4 controls
  (`control-remote-unpinned`, `control-tencent-meeting-build-gate`,
  `control-union-search-unpinned`, `control-cost-meter-unpinned`).
- **rc.3 defaults:** starting with 0.3.0-rc.3, computer use is on by default and
  the Chat preset is restricted to web search/fetch in DSH. This run only does
  install + dump-config + web boot: all 75 bootable rows passed; `dsh-cua-mcp`
  itself remains blocked at install, so no CUA-feature conclusion is drawn, and
  Chat mode was not exercised interactively. Results are recorded as observed,
  not inferred from the defaults.
- **Coverage boundary (not 143 tested):** the declared matrix has 143 rows at 0.3.0-rc.4; the runtime layer covers 83 package versions per host. Only 7 names overlap and **none at the same name@version** (`data/runtime/index.json#declaredMatrix.runtimeOverlap`). The declared rows were **not** runtime-reviewed for 0.3.0-rc.2/rc.3/rc.4, so no claim is made that they are runtime-tested. The declared matrix now records 0 `tested` rows (the historical 14 were anchored at 0.2.2-rc.3 and remain in git history).
- **What a pass proves:** install + package layer composition + module
  resolution + full Loader-tree mount up to the `dsh web:` startup line on the
  `web` template. It does not test plugin features, credentials, real SaaS
  connectors, model calls, UI interaction, Windows/CUA/voice/desktop behavior,
  or headless/acp/sdk templates.
- **Provenance and verification:** each host directory carries `provenance.json`
  (source repo/commit/command, matrix/plugin hashes, evidence count/bytes);
  every evidence file is hashed from `matrix.json`. Run `npm run verify:runtime`
  to re-hash the whole layer and validate the index against the declared matrix.
  See [`docs/EVIDENCE.md`](docs/EVIDENCE.md) §11.

## Upgrade readiness (profile / plugin list)

`hcb readiness` answers a profile-level question from checked-in data only: for
a list of exact `name@version` plugins and a target DSH host, is each plugin
`ready`, `risk` or `unknown`?

```bash
cat > plugins.json <<'EOF'
["dsh-auto-review@0.15.6", "dsh-remote@1.6.10", "dsh-plugin-catalog@2026.1215.35449"]
EOF
node scripts/hcb-cli.mjs readiness plugins.json --target-host 0.3.0-rc.3 --format json
node scripts/hcb-cli.mjs readiness plugins.json --target-host 0.3.0-rc.3 --format markdown
```

- **ready** — positive HCB evidence for the exact version on the target host
  (runtime pass/pass-install-dump, or a reviewed declared-compatible row) and no
  negative signal.
- **risk** — a negative signal: runtime fail/partial, a reviewed
  declared-incompatible row, a declared `engines.dsh` range that excludes the
  target, or an optional PEX record marked `deprecated`/`yanked`.
- **unknown** — no exact evidence for the target host (not a failure verdict).

The manifest accepts a plain `name@version` list, a JSON array,
`{"plugins":[...]}` or `{"dependencies":{"name":"version"}}`. The report is
deterministic, offline and model-free. `--pex <feed-dir>` optionally joins PEX
records by `name@version` and attaches their id/hash, yank/review state and
refs. Evidence references carry the repo-relative path, the pinned
`--source-ref` URL and the file SHA-256; the row status is the HCB value, never
inferred. The default target is the latest runtime host.

Scope: runtime evidence is WSL2/Linux x64, `web` template, install +
dump-config + web boot only. Declared rows are the 143-row snapshot at
`latestHost=0.3.0-rc.4` (2026-12-19); they were not runtime-reviewed for
0.3.0-rc.2/rc.3/rc.4. Windows and macOS runtime evidence is not present. External live issues (for example
upstream discussion
[deepseek-ai/deepseek-harness#15866](https://github.com/deepseek-ai/deepseek-harness/discussions/15866),
a Windows sandbox report) are external facts, not encoded as HCB rows. No
external profile (and no "10 external profiles") validation has been run or is
claimed. This is **not a security certification and not an official DeepSeek
conclusion**. See [`docs/UPGRADE-READINESS.md`](docs/UPGRADE-READINESS.md) for
the full contract, precedence and limitations.

## CLI

![dsh-hcb: historical CLI run — check output for dsh-auto-review, then coverage over the 143-row matrix grouped by roster group](docs/assets/dsh-hcb-demo.gif)

*Historical capture (2026-11-21) of the checked-in scripts' real output over the then-current matrix (`node scripts/hcb-cli.mjs check dsh-auto-review`, then `node scripts/coverage.mjs`; no network). The current output differs after the 2026-12-19 refresh; every number is read from `data/matrix.json` by the scripts, not typed into the README.*

```bash
node scripts/hcb-cli.mjs check dsh-auto-review
node scripts/badge.mjs dsh-auto-review > badge.svg
node scripts/hcb-cli.mjs readiness plugins.json --target-host 0.3.0-rc.3

# v0.5 evidence audit (dry run by default)
node scripts/audit-entry.mjs dsh-plugin-guide
node scripts/audit-entry.mjs dsh-plugin-guide --merge   # review the patch first
npm run validate
npm test
```

## Quick start

```bash
npm install
npm run collect   # needs GITHUB_TOKEN for higher rate limits
npm run validate
npm run verify:runtime   # re-hash and verify the runtime-tested layer
python3 -m http.server 8080   # open index.html
```

## Use in CI

```yaml
- uses: PerryLink/dsh-hcb/.github/actions/check@main
  with:
    package: your-npm-package
```

It prints compatibility + tracks + gate; fails only on `declared-incompatible` by default. See [docs/CI.md](docs/CI.md).

## How to add a plugin

1. Add the npm package name to `data/plugins.seed.json`.
2. Run `npm run collect`.
3. Optional but encouraged: run `node scripts/audit-entry.mjs <package>` and,
   after reviewing the patch, `--merge`; commit the raw report under `evidence/`.
4. Open a PR with the regenerated `data/*.json`, the evidence report/patch, and
   the reason. A checked row must include its `reportPath`.

## What this is not

- Not a security audit. Declared capabilities ≠ actual behavior.
- Not feature testing. `checked` is a static tarball check. The separate runtime layer records install + dump-config + web boot on Linux/WSL for the named host; it does not exercise plugin features, credentials, SaaS connectors, model behaviour, or non-web templates.
- Not a ranking. No total score; ENTRY/FLOW/BOOST are separate.
- Not a certification. `production-candidate` only means HCB found no blocker in the checks it knows.
- Not a security certification or official DeepSeek conclusion. `ready` in a
  readiness report is a compatibility/evidence signal, not a safety verdict;
  PEX deprecation/yank is a lifecycle signal, not a safety audit.
- Not a profile validator. `hcb readiness` evaluates a `name@version` list; it
  does not parse a real profile, compose a host or validate 10 external
  profiles (no external profile validation is claimed).
- Not official. Do not use the DeepSeek name/logo to imply endorsement.

## Roadmap

- **v0.4** full 112-package family coverage + three tracks + risk/gate.
- **v0.5** evidence layer: `declared` / `checked` / `tested`, static audit pipeline, patches.
- **v0.6** full mainline-default static `checked` coverage (34/34; 41 checked overall); runtime `tested` matrix, capability diff and stale alerts remain future work.
- **v0.7** first 19 of 53 mainline-opt-in rows statically `checked` (60 checked overall).
- **v0.8** finish mainline-opt-in (53/53) and add the first 2 of 10 catalog-only rows statically `checked` (96 checked overall); the remaining 8 catalog-only, 15 domain and 24 external rows plus runtime `tested` remain future work.
- **v0.8.1** refresh `dsh-auto-review@0.15.2`, `dsh-permission-rules@0.8.1` and `dsh-plugin-guide@0.5.9` from npm; re-audit all three (`checked` stays 96); hold `dsh-permission-rules` ENTRY `blocked` until a 16-ID checker can validate `sessions:write`; record FLOW `manual` for auto-review and permission-rules (never `runtime`).
- **v0.9** finish the family: 8 remaining catalog-only + 15 domain rows statically `checked` with `dsh-standards@1.7.0` (23 new; 119 checked overall; 112/112 family `checked`); 24 external rows stay `declared`, runtime `tested` remains future work.
- **v0.10** finish the matrix: all 24 remaining external rows statically `checked` with `dsh-standards@1.7.0` (119 -> 143 checked; **0 `declared`**), 23 `recognized` + 1 `failed` (`dsh-session-fork@0.4.0`, missing built entry). No `tested` evidence; runtime `tested`, capability diff and stale alerts remain future work.
- **v0.10.2** unify the checker: re-audit the 95 rows still on `dsh-standards@1.6.10` with `1.7.0` (143/143 now 1.7.0; ENTRY stays 141 `recognized` + 2 `failed`), make 1.7.0 the default, and label historical rows by `row.evidence.checker`.
- **v0.10.3** absorb `dsh-lsp-actions@0.5.21`, `dsh-doublecheck@0.9.32`, `dsh-memento@0.5.31` and `dsh-session-sync@0.3.2`: four `1.7.0` re-audits, all `recognized` (13/14, 0 blocking); declared tracks 5 -> 9; ENTRY/gate unchanged (141 `recognized` + 2 `failed`; 2 blocked / 21 review / 120 pilot).
- **v0.11.1** absorb 12 new releases (`dsh-research-report@0.4.2` through `dsh-test-drive@0.3.26`): 12 `1.7.0` re-audits, all `recognized` (13/14, 0 blocking), 52 capability entries, declared tracks 9 -> 21; nine high-capability rows move `pilot` -> `review`, so gate is 2 blocked / 30 review / 110 pilot / 1 production-candidate. `dsh-mcp-panel` (0.6.32 not published) and `dsh-click` (0.3.29; 0.3.30 was staged at scope time) stay at their old versions.
- **v0.15.0** add the separate runtime-tested layer: import the rc.2 83-row run, re-run the same list on rc.3, add provenance/evidence verification, and keep the declared 143-row matrix unchanged at its 0.2.2-rc.3 snapshot.
- **v0.16.0** add offline profile upgrade readiness (`hcb-upgrade-readiness/1`) joining the declared matrix, both runtime hosts and an optional PEX feed; keep the datasets separate and every verdict evidence-scoped.
- **v1.0** stable schema + CI action + weekly refresh + DOI.

## License

MIT (code and data). See `LICENSE`. The track model is Apache-2.0 from dsh-standards; see `NOTICE.md`.
