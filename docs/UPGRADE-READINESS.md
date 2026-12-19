# Upgrade readiness (`hcb-upgrade-readiness/1`)

> Date of this contract: 2026-12-19. It describes the checked-in snapshot:
> declared matrix 143 rows at `latestHost=0.3.0-rc.4` (2026-12-19) and the
> separate runtime-tested layer for `0.3.0-rc.2` (2026-12-15) and
> `0.3.0-rc.3` (2026-12-17), 83 rows per host.

`hcb readiness` answers one profile-level question from checked-in data only:

> For these exact plugins (`name@version`) upgrading to DSH host X, which are
> **ready**, which have a **risk** signal, and which are **unknown**?

It is deliberately not a profile parser, a host boot, a model call or a network
command. The same inputs and checked-in files always produce byte-identical
JSON/Markdown.

```bash
node scripts/readiness.mjs plugins.json --target-host 0.3.0-rc.3 --format json
node scripts/readiness.mjs plugins.json --target-host 0.3.0-rc.3 --format markdown
node scripts/readiness.mjs plugins.json --target-host 0.3.0-rc.2 --pex ../plugin-evidence-exchange/feeds/v0.1
```

The same command is available through the main CLI:

```bash
node scripts/hcb-cli.mjs readiness plugins.json --target-host 0.3.0-rc.3
npx dsh-hcb readiness plugins.json --target-host 0.3.0-rc.3
```

## Input

A simplified profile/plugin list. All of these are accepted:

```json
["dsh-auto-review@0.15.6", "dsh-remote@1.6.10"]
```

```json
{ "plugins": ["dsh-auto-review@0.15.6", { "name": "dsh-remote", "version": "1.6.10" }] }
```

```json
{ "dependencies": { "dsh-auto-review": "0.15.6", "dsh-remote": "1.6.10" } }
```

```text
# one name@version per line; commas/whitespace separate tokens
dsh-auto-review@0.15.6
dsh-remote@1.6.10
```

Versions must be exact semver strings (no ranges, tags or `v` prefix). A range
in a real `package.json` dependencies block is rejected with a diagnostic; use
a list of resolved versions. Duplicate specs are evaluated once and listed
under `input.duplicates`. Scoped packages use the last `@` as the separator.

Options:

| Option | Meaning |
|---|---|
| `--target-host <version>` | DSH host to evaluate. Default: `data/runtime/index.json#latestHost` (currently `0.3.0-rc.3`). |
| `--format json\|markdown` | Output format. Default: `json`. |
| `--out <file>` | Also write the rendered report to a file. |
| `--pex <feed-or-dir>` | Optional PEX feed path. A directory reads `evidence.jsonl`. Joins by exact `name@version`. |
| `--source-ref <ref>` | Git ref used in evidence URLs. Default: `main` (or `HCB_SOURCE_REF`). Pin a commit for audit trails. |
| `--help` | Usage. |

Exit codes: `0` successful report (regardless of plugin statuses), `2` usage or
manifest/target/option error, `3` unreadable HCB data.

## Status definitions

The report emits exactly three statuses:

- **ready** — positive HCB evidence exists for the exact `name@version` on the
  target host, and no negative signal was found. Positive evidence is a
  runtime row with `pass`/`pass-install-dump`, or a reviewed declared-matrix
  row with `declared-compatible`.
- **risk** — at least one negative signal exists:
  - an exact runtime row with `partial` or `fail`;
  - an exact declared-matrix row with `declared-incompatible` for the target;
  - an exact declared row whose `engines.dsh` range excludes the target when
    that host was not reviewed in the declared snapshot (the range is the
    author's own exclusion, not a runtime result);
  - an optional PEX record whose `yank.status` is `deprecated` or `yanked`.
- **unknown** — no positive or negative evidence was found for the exact
  version on the target host. This is a missing-evidence state, not a failure.

If positive and negative signals coexist (for example runtime pass but a
deprecated PEX record), **risk** wins because the negative signal is reported.

## Evidence sources and precedence

The two HCB datasets are never merged or relabelled:

1. **Runtime layer** — `data/runtime/<host>/matrix.json`, indexed by
   `data/runtime/index.json`. Exact row = `name@version` derived from
   `resolved.version` / `install.attemptedVersion` / `requestedVersion`. A row
   is evidence only for its own host. Base status: `pass` and
   `pass-install-dump` are positive; `partial` and `fail` are negative.
   Evidence carries the host matrix URL at `--source-ref`, its SHA-256, the row
   id/status, install/dump/boot states and, for a failure, the failing stage and
   a clipped message.
2. **Declared matrix** — `data/matrix.json` (143 rows, `latestHost=0.3.0-rc.4`).
   Exact row and reviewed host status are used when the host appears in
   `row.hosts`. When the target host was never reviewed for that row, the
   report says so and evaluates the declared `engines.dsh` range only as an
   author claim: an exclusion is negative (`declared-range-excludes-target`), an
   admission is informational and does not become `ready`.
3. **PEX (optional)** — a feed of independent npm evidence records, joined by
   exact `name@version`. PEX contributes a record reference (id + record_hash),
   yank/review state and advisory count. `deprecated`/`yanked` is a lifecycle
   risk; `active` and `review.status` are reported but do not by themselves
   make a plugin ready. HCB does **not** re-validate PEX record hashes or judge
   advisory affected ranges; that remains PEX's and the advisory feed's job.

Evidence precedence for `evidenceLevel`: exact runtime row for the target host
→ exact declared row → PEX-only → none. The reason list keeps every signal, so
"runtime pass but declared row is for another version" stays visible.

## Output

JSON (`schema: "hcb-upgrade-readiness/1"`):

```jsonc
{
  "schema": "hcb-upgrade-readiness/1",
  "targetHost": "0.3.0-rc.3",
  "input": { "entries": 3, "unique": 3, "duplicates": [] },
  "sources": {
    "hcb": {
      "repository": "https://github.com/PerryLink/dsh-hcb",
      "ref": "main",
      "packageVersion": "0.16.1",
      "declared": { "path": "data/matrix.json", "url": "...", "sha256": "...", "rows": 143, "latestHost": "0.3.0-rc.4", "...": "..." },
      "runtime": { "path": "data/runtime/index.json", "sha256": "...", "latestHost": "0.3.0-rc.3", "hosts": { "0.3.0-rc.3": { "...": "..." } } }
    },
    "pex": { "path": "...", "sha256": "...", "records": 163 }
  },
  "definitions": { "ready": "...", "risk": "...", "unknown": "...", "scope": ["..."] },
  "summary": { "plugins": 3, "ready": 1, "risk": 1, "unknown": 1, "runtimeEvidence": 2, "declaredEvidence": 1, "pexEvidence": 0, "noHcbEvidence": 1 },
  "plugins": [
    {
      "spec": "dsh-auto-review@0.15.6",
      "name": "dsh-auto-review",
      "version": "0.15.6",
      "status": "ready",
      "evidenceLevel": "runtime",
      "reasons": [ { "code": "runtime-pass", "severity": "positive", "message": "..." } ],
      "evidence": [ { "source": "hcb-runtime", "path": "data/runtime/0.3.0-rc.3/matrix.json", "url": "...", "sha256": "...", "row": { "status": "pass" } } ]
    }
  ],
  "notClaimed": ["..."]
}
```

`--format markdown` renders the same data: one table row per plugin, reasons
and evidence level, then per-plugin evidence URLs/hashes, the status definitions
and the scope/not-claimed section. It contains no wall-clock timestamp; the
sources section exposes the data's own `generatedAt` and the runtime provenance
source commit. `sources.hcb.runtime.hosts.<host>.environment` records the
platform/OS/template of each run.

## Determinism and safety

- No network, no model, no clock, no randomness. Output depends only on the
  manifest, target host, options and checked-in bytes.
- No plugin is installed or executed; no profile or `~/.dsh` is read or written.
- Every runtime matrix SHA-256 is checked against its `provenance.json` before
  use; a mismatch is an error (`exit 3`), not a silent verdict.
- Evidence URLs use `--source-ref`; pin a commit for stable external links.
  Never treat the default `main` link as a content hash — verify the SHA-256.

## Coverage and known gaps (2026-12-18)

- **Runtime evidence is WSL2/Linux x64, `web` template, install + dump-config +
  web boot only.** It does not test plugin features, credentials, real SaaS
  connectors, model calls, UI interaction, Windows, macOS, CUA/voice/desktop
  behavior or headless/acp/sdk templates.
- **Windows/macOS runtime evidence is a gap.** No HCB row is produced from them.
  External live reports such as upstream discussion
  [deepseek-ai/deepseek-harness#15866](https://github.com/deepseek-ai/deepseek-harness/discussions/15866)
  (Windows sandbox) are external facts, not HCB rows and not evaluated here.
- **The declared matrix is a 2026-12-19 snapshot** at `0.3.0-rc.4`, with 143
  rows. It was not re-reviewed in runtime for `0.3.0-rc.2`/`rc.3`/`rc.4`; only 7 names
  overlap the runtime layer and none at the same `name@version`.
- **PEX adoption is optional and offline.** No external consumer, profile or
  "10 external profiles" validation has been performed; that remains
  unverified and is not claimed.
- **This is not a security certification, not a quality grade, not a ranking,
  not a safety score and not an official DeepSeek conclusion.** A runtime pass
  proves install + composition + module resolution + Loader mount up to the web
  startup line on the recorded host; `ready` from declared evidence means only
  that the author's declared range admits the host.

## Refresh workflow

1. Import/verify the runtime layer: `npm run verify:runtime` (and
   `node scripts/verify-runtime.mjs --write` after an import).
2. Run the tests: `npm test`.
3. Re-run the readiness report against a pinned `--source-ref <commit>`.
4. When a new host arrives, add its runtime run under `data/runtime/<host>/`
   and update the index; do not relabel an old host's evidence.
5. When PEX updates its HCB refs, pass its feed with `--pex` to join records;
   PEX remains the owner of its records and hashes.
