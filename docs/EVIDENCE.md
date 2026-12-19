# Evidence in HCB v0.5

> **Scope: DSH-ENTRY only.** One row is one package version. Evidence is not a
> score, not a certification, and not a substitute for a runtime test.

> **Runtime-tested layer (separate dataset, v0.15.0).** HCB also stores
> isolated install + dump-config + web-boot runs for DSH 0.3.0-rc.2 and
> 0.3.0-rc.3 under `data/runtime/<host>/`, indexed by
> `data/runtime/index.json`. These records are keyed by package name@version
> and are **not** `row.evidence` on the 143-row declared matrix. They do not
> relabel rc.2 results as rc.3, and they do not re-review the declared rows.
> See §11.

HCB v0.4 could only say what a package **declared**. A `dsh.standards` entry of
`not-run` meant "the author did not claim a run"; it did not tell a reader
whether anybody had looked at the package. HCB v0.5 adds an explicit evidence
layer so that three very different things can never be confused:

| Level | What happened | What it proves |
|---|---|---|
| `declared` | HCB read npm metadata / `package.json#dsh.standards` | What the author claims, nothing more |
| `checked` | a named checker ran against the **published tarball** | Static ENTRY structure was examined; **no boot** |
| `tested` | a real DSH host booted the plugin (ENTRY G0–G3) | Runtime ENTRY behaviour was observed |

`checked` is **not** `tested`. `declared` is **not** `checked`. A static pass is
not a runtime pass.

## 1. The three levels

### `declared`

The row comes from package metadata: `engines.dsh`, `peerDependencies`,
`dsh.capabilities`, `dsh.standards`. No independent checker ran.

- `checkedAt`, `host`, `checker`, `reportPath` are all `null`.
- `standards.entry.status` may be `not-run`, `unknown`, or an author claim such
  as `runtime`. It is still only a declaration.
- `not-declared` / `unknown` rows are also `declared`: the provenance level is
  "package metadata", not "a claim exists".

### `checked`

A checker ran against the bytes that npm actually publishes:

1. `npm pack <name>@<version>` into a throwaway directory;
2. verify and extract the tarball (no install, no lifecycle scripts);
3. run `npx -y dsh-standards@1.6.10 <dir> --scope entry --entry-claim static --format json`;
4. store the raw report and a patch with its SHA-256.

A `checked` result proves that the static ENTRY shape was examined at a named
host anchor. It does **not** prove that the plugin installs, boots, or works.
That is why the checker is invoked with `--entry-claim static`: the resulting
`DSH-ENTRY recognized` level is a static-recognition claim, never `runtime`.

### `tested`

A real DSH host executed the plugin (ENTRY G0–G3). `tested` requires a runtime
report with the host, artifact, and result. FLOW journeys are a separate track
and would need their own evidence; this field is ENTRY-scoped.

`tested` is defined here so the ladder has a top rung, but **v0.5's
`audit-entry.mjs` does not produce it**: the script deliberately runs the static
claim only. A future runtime harness must produce a report before a row may
move to `tested`.

## 2. Rules that do not bend

1. **Record the highest level actually obtained.** A declaration is never
   relabelled as a check. A failed or blocked check is still a check: its
   `source` stays `checked`.
2. **No skipping.** `declared -> checked -> tested`. A runtime test does not
   excuse the static checks, and a row may not jump from `declared` to `tested`.
3. **Failure is evidence.** A checker `FAIL` maps to `failed` with
   `source: checked`; it is not hidden by resetting the row to `declared`.
4. **`blocked` is an evidence gap, not a package verdict.** It means the checker
   could not complete a mandatory check (or a requested runtime did not
   complete). It blocks the gate conservatively; it does not prove the package
   is broken.
5. **Version- and host-bound.** Evidence is for exactly one package version and
   one DSH host. A version bump resets the row to `declared`; a host change
   makes the old check historical, not current.
6. **No score.** Evidence never changes FLOW or BOOST, and ENTRY/FLOW/BOOST are
   never summed.

## 3. Field contract

```json
"evidence": {
  "source": "declared",
  "checkedAt": null,
  "host": null,
  "checker": null,
  "reportPath": null
}
```

```json
"evidence": {
  "source": "checked",
  "checkedAt": "2026-11-14T09:33:59.624Z",
  "host": "0.2.2-rc.3",
  "checker": "dsh-standards@1.6.10 (dsh-plugin-verify@0.1.0)",
  "reportPath": "evidence/dsh-plugin-guide/0.5.8/0.2.2-rc.3/2026-11-14T09-33-59-624Z/report.json"
}
```

| Field | Meaning |
|---|---|
| `source` | `declared` / `checked` / `tested` — the highest level actually obtained |
| `checkedAt` | UTC instant the checker finished; `null` for declared |
| `host` | **DSH host version** the checker anchored on (not the machine hostname); `null` for declared |
| `checker` | tool + scanner version; `null` for declared |
| `reportPath` | repo-relative path to the raw checker report, stored with SHA-256; `null` for declared |

Related fields:

- `standards.entry.status` — the effective ENTRY state for the row.
- `standards.entry.declaredStatus` — the author's claim that was overridden by a
  check. Present only when it differs from `status`. Example: author declared
  `runtime`, a static check produced `recognized`; `declaredStatus: "runtime"`
  keeps the claim visible without treating it as evidence.
- `standards.entry.evidence` (boolean) — the **author's** declared evidence flag
  copied from `package.json`. It is not HCB's evidence. Use `row.evidence` for
  provenance.
- `summary.evidence` — `{declared, checked, tested}` counts across rows.

The matrix is `schemaVersion: "0.5"`.

## 4. Checker -> HCB mapping

`audit-entry.mjs` uses this table; it is implemented in
`scripts/lib/evidence.mjs` and covered by `scripts/audit-entry.test.mjs`.

| Checker `conclusion.status` | Checker exit | HCB `standards.entry.status` | `evidence.source` | Notes |
|---|---:|---|---|---|
| `pass` | 0 | `recognized` | `checked` | no blocking FAIL, no warning |
| `warn` | 0 | `recognized` | `checked` | warning IDs stay in the report |
| `fail` | 1 | `failed` | `checked` | at least one blocking FAIL; gate becomes `blocked` |
| `incomplete` | 2 | `blocked` | `checked` | mandatory check did not run / runtime did not complete |
| checker could not run | other | no patch | — | audit error, CLI exits 3 |

A `pass` with `--entry-claim static` is `recognized`, not `static` and not
`runtime`. `--entry-claim runtime` is the only path to a runtime claim, and that
belongs to `tested`, not to this script. If a checker reports
`DSH-ENTRY static` (runtime claim without runtime evidence), the mapping records
`static`; a `checked` row may therefore be `recognized`, `static`, `failed`, or
`blocked`, but never `runtime`.

Known checker limitation (1.6.10): with a package profile, `C-3.5` is not
produced, so `coverage.entryBlocking.pass` can be `false` even when the
conclusion is `pass` (observed `prereq 5/6`). HCB records the conclusion and
keeps the entire `coverage.entryBlocking` block in the report; it does not turn
that gap into a pass claim.

## 5. Failure and `blocked` semantics

| State | Means | Gate | What to do |
|---|---|---|---|
| `failed` | The checker completed and found a blocking static ENTRY defect. | `blocked` | Read `report.buckets.blocking` and fix the package. |
| `blocked` | The checker could not establish a verdict: a mandatory check did not run, or a requested runtime/host did not complete. | `blocked` | Fix the environment/input and re-run; do not call it a package failure. |
| no patch (exit 3) | The audit itself could not run: `npm pack` failed, the checker crashed, output was not JSON, the anchor is suspect, or the subject does not match the tarball. | unchanged | Fix the audit; do not write a status. |

A `blocked` row is deliberately conservative: "we could not establish ENTRY"
must not become `pilot` or `production-candidate`. A `failed` row is a finding,
not an absence of evidence; its source remains `checked`.

## 6. Re-running an audit

Requirements: Node **>= 24.9** for `dsh-standards@1.6.10`; HCB itself supports
Node >= 20. The checker is pinned to `1.6.10` even when a newer release exists,
so results stay comparable; report bytes can still differ in the temporary
`subject.path` and timestamps.

```bash
# 1. confirm the checker CLI (once per environment)
npx -y dsh-standards@1.6.10 --help

# 2. dry run: pack, check, write report + patch, do not touch the matrix
node scripts/audit-entry.mjs dsh-plugin-guide

# 3. review evidence/<pkg>/<version>/<host>/<stamp>/patch.json, then merge
node scripts/audit-entry.mjs dsh-plugin-guide --merge

# 4. verify the matrix and the unit tests
npm run validate
npm test
```

Useful options:

```bash
# pin a package version and a host anchor
node scripts/audit-entry.mjs dsh-plugin-guide --version 0.5.8 --host-version 0.2.2-rc.3

# CI-friendly machine output (exit 1 = failed, 2 = blocked, 3 = audit error)
node scripts/audit-entry.mjs dsh-plugin-guide --json

# inspect the throwaway pack/unpack directory
node scripts/audit-entry.mjs dsh-plugin-guide --keep-temp
```

Default host anchor is `data/matrix.json#latestHost`. Default install spec is
`<name>@<packed-version>`; use `--no-install-spec` to omit it. `--merge` creates
`data/matrix.v0.4.backup.json` on first use and never overwrites an existing
backup. The merge writes through a temp file + rename (with a copy fallback where
rename-over-existing is unavailable) and refuses if the row version differs, if
the report bytes changed, or if the package is not in the matrix.

### Evidence layout

```text
evidence/<pkg>/<version>/<host>/<stamp>/
  report.json          raw dsh-conformance/1 report (the bytes that are hashed)
  pack.json            npm pack JSON (filename, shasum, integrity, unpackedSize)
  checker.stdout.json  duplicate of report.json for easy grepping
  checker.stderr.log   only when the checker wrote to stderr
  audit.json           command, Node/platform, checker exit, report SHA-256
  patch.json           hcb-evidence-patch/1 (before/after, evidence, report summary)
```

`report.subject.path` points at the throwaway unpack directory and is expected
to disappear. The report bytes, `pack.json` integrity, and `audit.json` are the
durable evidence.

## 7. What is **not** evidence

- A README badge, a CHANGELOG line, or an author's `dsh.standards` declaration.
- A local `node index.js` run with no DSH host; that is not a boot.
- `--no-exec`, `--static-only`, or partial coverage presented as a runtime pass.
- A checker report for a different package version, different host, or a
  different artifact (the merge checks the version; the report records the host).
- A `pass` conclusion with `entryBlocking.pass: false` presented as a fully
  checked ENTRY. The gap stays visible in `coverage.entryBlocking`.
- `standards.entry.evidence` used as if it were HCB evidence. It is the author's
  flag; `row.evidence` is the provenance record.

## 8. Staleness and demotion

- **Package version change:** `scripts/collect.mjs` preserves checked evidence
  only when the new `latest` equals the version that was audited. Any version
  bump resets the row to `declared`.
- **Host change:** `evidence.host` names the DSH version that was checked. When
  a newer host becomes `latestHost`, the evidence is historical. It is still
  `checked` for its recorded host, but it is **stale** for the new latest host
  until re-run.
- **Demotion:** merging a static check over a declared `runtime` changes the
  effective `standards.entry.status` to the checked result (`recognized`,
  `failed`, or `blocked`) and preserves the claim in `declaredStatus`. This is
  intentional: a claim is not evidence, and HCB must not show a declared
  `runtime` as if it had been tested.

## 9. Reproducibility and safety

- `npm pack` of the published artifact; the unpacked tree is never installed and
  no package lifecycle script is executed by this script.
- Tarball entries are rejected if absolute, drive-letter, or containing `..`;
  symlinks in the unpacked tree are rejected; unpacked size is capped at 64 MiB.
- The checker runs with `--entry-claim static`; it does not boot the plugin.
- Reports are stored with SHA-256; `--merge` re-hashes the report and refuses to
  write if the bytes changed after the audit.
- The temporary directory is removed unless `--keep-temp` is used.

## 10. File map

| File | Role |
|---|---|
| `scripts/audit-entry.mjs` | pack, check, write report/patch, optional merge |
| `scripts/lib/evidence.mjs` | evidence contract, mapping, patch application, summary refresh |
| `scripts/lib/gate.mjs` | shared `hcb-gate/1` implementation used by collector and merger |
| `scripts/migrate-v05.mjs` | one-shot v0.4 -> v0.5 field migration |
| `scripts/validate.mjs` | matrix, summary, evidence and gate consistency checks |
| `scripts/audit-entry.test.mjs` | unit tests for mapping and merge invariants |
| `scripts/import-runtime.mjs` | verify + copy a runtime-matrix run into `data/runtime/<host>/` |
| `scripts/verify-runtime.mjs` | re-hash the runtime layer and check index/provenance |
| `scripts/lib/runtime.mjs` | runtime layer verification/index helpers |
| `scripts/readiness.mjs` | offline profile upgrade-readiness CLI (`hcb-upgrade-readiness/1`) |
| `scripts/lib/readiness.mjs` | readiness manifest parser, evaluator and formatters |
| `docs/UPGRADE-READINESS.md` | readiness contract, precedence and scope limits |
| `scripts/readiness.test.mjs` | readiness unit/CLI tests |
| `schema/hcb.schema.json` | JSON Schema (v0.5) |
| `docs/EVIDENCE.md` | this document |

## 11. Runtime-tested layer (separate dataset)

The declared matrix's `row.evidence.source = "tested"` is produced by the
earlier G0–G3 ENTRY checker at host 0.2.2-rc.3. It is not the same record as
the runtime layer described here, and the two are never merged:

```text
data/runtime/index.json                 # hosts, summaries, provenance pointers
data/runtime/<host>/matrix.json         # verbatim runner output for that host
data/runtime/<host>/plugins.json        # verbatim runner input
data/runtime/<host>/provenance.json     # source repo/commit/command + SHA-256
data/runtime/<host>/evidence/           # install logs, dump-config, boot logs, row.json
```

Each runtime row keeps its own host and package version. The layer records:

- `status`: `pass` (install + dump + boot), `pass-install-dump` (no boot; by
  design for non-bundle packages), `partial` (install ok, dump or boot not ok),
  `fail` (install failed);
- `install`, `dump`, `boot` details and the per-row `evidenceDigest`;
- evidence file paths (relative to the host directory) and SHA-256 values;
- bootstrap/runtime environment and source provenance.

**What it means.** A `pass` proves that the exact package version installed on
the named host, composed into the `web` profile, and mounted its Loader tree up
to the web startup line. It does not exercise plugin features, credentials,
SaaS connectors, model calls, UI interactions, platform-specific functionality,
or non-web templates. A `fail`/`partial` row is evidence about that exact
run, not a permanent verdict.

**Coverage boundary.** The runtime layer is a separate set of package versions.
Of the 143 declared rows at `latestHost=0.3.0-rc.4`, only 7 names appear in the
runtime layer and none at the same name@version. Therefore the declared matrix
is **not** runtime-tested by these runs. Its `latestHost` is 0.3.0-rc.4 (the
2026-12-19 refresh); the runtime index's `latestHost` is 0.3.0-rc.3. A newer
declared host does not turn the rc.2/rc.3 runs into rc.4 evidence. The index
records this overlap explicitly under `declaredMatrix.runtimeOverlap`.

**Verify and import.**

```bash
# verify every host: matrix/summary consistency, evidence hashes, index, provenance
npm run verify:runtime
# or: node scripts/verify-runtime.mjs --write   (rebuild index.json, then verify)

# import a completed run directory (rc.2 was imported this way; rc.3 as well)
node scripts/import-runtime.mjs \
  --from /path/to/run \
  --version 0.3.0-rc.2 \
  --source-commit <sha> \
  --source-command 'node run.mjs --bootstrap-runtime --checkpoint --install-timeout-ms 120000 --out .' \
  --source-path .
```

The import verifies the complete run (same row/summary/evidence invariants as
the upstream runner), copies files byte-for-byte, writes `provenance.json`, and
refreshes `index.json`. It refuses a partial run, a version mismatch, or an
existing host directory unless `--force` is given. Re-importing is explicit,
not silent.

## 12. Upgrade readiness (profile / plugin list)

`hcb readiness <manifest> --target-host <host>` writes
`hcb-upgrade-readiness/1` from the two separate HCB datasets (declared matrix +
runtime layer) and, optionally, a PEX feed. It is offline, deterministic and
never installs or executes a plugin. Statuses are `ready` / `risk` / `unknown`;
`ready` from a declared row is still declaration-only and `unknown` is missing
evidence, not a failure. Every evidence object carries a repo-relative path, a
`--source-ref` URL and a SHA-256. The declared matrix and the runtime layer are
not merged; Windows/macOS runtime evidence is absent and external issues (for
example upstream discussion #15866) are not encoded as rows. No external
profile validation is claimed. See [`UPGRADE-READINESS.md`](UPGRADE-READINESS.md)
for the full contract, precedence and limitations.
