// HCB runtime-tested evidence layer.
//
// The declared compatibility matrix in data/matrix.json answers "what does the
// package author claim?". The runtime layer under data/runtime/ stores the
// results of isolated install + dump-config + web-boot runs produced by the
// dsh-hcb-runtime-matrix runner. Rows are kept by name@version (resolved or
// attempted) and keep their original host version; an rc.2 result is never
// rewritten as rc.3.
//
// Nothing here re-runs plugins. The import script copies a complete run
// directory (matrix.json, plugins.json, evidence/) verbatim and records
// provenance plus SHA-256 hashes; verify recomputes them.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import semver from 'semver';

export const RUNTIME_INDEX_SCHEMA = 'hcb-runtime-index/1';
export const RUNTIME_PROVENANCE_SCHEMA = 'hcb-runtime-provenance/1';
export const RUNTIME_REPOSITORY = 'https://github.com/PerryLink/dsh-hcb-runtime-matrix.git';
export const RUNTIME_ROW_STATUSES = ['pass', 'pass-install-dump', 'partial', 'fail'];
export const MIN_RUNTIME_ROWS = 60;
export const MIN_RUNTIME_CORE_ROWS = 40;
export const MIN_RUNTIME_CONTROL_ROWS = 1;

export function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

// Same digest as the runtime-matrix runner: order-independent over evidence keys.
export function evidenceDigest(evidenceMap) {
  const lines = Object.entries(evidenceMap || {})
    .filter(([, value]) => value && value.sha256)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}:${value.sha256}`);
  return sha256(lines.join('\n'));
}

export function toPosix(value) {
  return value.split(path.sep).join('/');
}

export function runtimeVersionOf(matrix) {
  return matrix?.runtime?.version || matrix?.environment?.dshVersion || null;
}

export function isRuntimeHostVersion(value) {
  return typeof value === 'string' && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(value) && semver.valid(value) !== null;
}

export function deriveRowVersion(row) {
  return row?.resolved?.version || row?.install?.attemptedVersion || row?.requestedVersion || null;
}

export function deriveRowIdentity(row) {
  const name = row?.name || row?.spec || row?.id || 'unknown';
  const version = deriveRowVersion(row);
  return version ? `${name}@${version}` : name;
}

export function summarizeRuntimeRows(rows) {
  const count = (fn) => rows.filter(fn).length;
  const statusCounts = {};
  for (const row of rows) statusCounts[row.status] = (statusCounts[row.status] || 0) + 1;
  return {
    total: rows.length,
    core: count((row) => row.role === 'core'),
    control: count((row) => row.role === 'control'),
    installOk: count((row) => row.install?.status === 'ok'),
    dumpOk: count((row) => row.dump?.status === 'ok'),
    bootOk: count((row) => row.boot?.status === 'ok'),
    bootFailed: count((row) => ['failed', 'timeout'].includes(row.boot?.status)),
    bootSkipped: count((row) => row.boot?.status === 'skipped'),
    passed: count((row) => row.status === 'pass'),
    partial: count((row) => row.status === 'partial'),
    failed: count((row) => row.status === 'fail'),
    corePassed: count((row) => row.role === 'core' && row.status === 'pass'),
    coreFailed: count((row) => row.role === 'core' && row.status !== 'pass'),
    statusCounts,
  };
}

function safeRelativeFile(root, relative, label, problems) {
  if (typeof relative !== 'string' || !relative.trim()) {
    problems.push(`${label}: file path must be a non-empty string`);
    return null;
  }
  const normalized = relative.replace(/\\/g, '/');
  if (normalized.startsWith('/') || /^[A-Za-z]:/.test(normalized) || normalized.split('/').includes('..')) {
    problems.push(`${label}: file path must stay inside the run directory (${relative})`);
    return null;
  }
  const absolute = path.resolve(root, normalized);
  const rel = path.relative(root, absolute);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    problems.push(`${label}: file path escapes the run directory (${relative})`);
    return null;
  }
  return absolute;
}

export function scanFiles(root) {
  const files = [];
  let bytes = 0;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) {
        files.push(full);
        bytes += fs.statSync(full).size;
      }
    }
  };
  if (fs.existsSync(root)) walk(root);
  return { files: files.length, bytes, paths: files };
}

export function readRuntimePlugins(matrixDir) {
  const file = path.join(matrixDir, 'plugins.json');
  if (!fs.existsSync(file)) return null;
  const raw = fs.readFileSync(file, 'utf8');
  const data = JSON.parse(raw);
  return { file, raw, data, plugins: Array.isArray(data) ? data : data?.plugins };
}

// Verify a complete runtime-matrix run directory. Mirrors the upstream
// run.mjs/verify.mjs invariants, without needing the runner at import time.
export function verifyRuntimeMatrix(matrixDir, options = {}) {
  const minRows = options.minRows ?? MIN_RUNTIME_ROWS;
  const minCore = options.minCore ?? MIN_RUNTIME_CORE_ROWS;
  const minControl = options.minControl ?? MIN_RUNTIME_CONTROL_ROWS;
  const problems = [];
  const matrixPath = path.join(matrixDir, 'matrix.json');
  let matrix;
  try {
    matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
  } catch (error) {
    return { ok: false, problems: [`cannot read ${matrixPath}: ${error.message}`], matrix: null, rows: [] };
  }

  if (typeof matrix.schema !== 'string' || !matrix.schema.startsWith('hcb-runtime-matrix/')) {
    problems.push(`matrix.schema must start with "hcb-runtime-matrix/" (got ${JSON.stringify(matrix.schema)})`);
  }
  if (matrix.inProgress === true) problems.push('matrix.json is a mid-run checkpoint (inProgress=true); finalize the run');
  if (!Array.isArray(matrix.rows)) {
    problems.push('matrix.rows is missing');
    return { ok: false, problems, matrix, rows: [] };
  }

  const host = runtimeVersionOf(matrix);
  const environmentVersion = matrix.environment?.dshVersion;
  if (!isRuntimeHostVersion(host)) problems.push(`matrix runtime version is missing or invalid: ${JSON.stringify(host)}`);
  if (environmentVersion && host && environmentVersion !== host) {
    problems.push(`environment.dshVersion ${environmentVersion} != runtime.version ${host}`);
  }

  const rows = matrix.rows;
  const seenIds = new Set();
  for (const row of rows) {
    if (!row || typeof row !== 'object') {
      problems.push('matrix.rows contains a non-object row');
      continue;
    }
    const label = row.id || row.name || '<row>';
    if (!row.id || seenIds.has(row.id)) problems.push(`duplicate or missing row id: ${row.id}`);
    seenIds.add(row.id);
    if (!RUNTIME_ROW_STATUSES.includes(row.status)) problems.push(`${label}: invalid row status ${JSON.stringify(row.status)}`);
    if (!row.name) problems.push(`${label}: row.name missing`);
    if (!row.spec) problems.push(`${label}: row.spec missing`);
    if (!row.evidence?.rowJson) problems.push(`${label}: evidence.rowJson snapshot missing`);

    if (row.status === 'pass' && (row.install?.status !== 'ok' || row.dump?.status !== 'ok' || row.boot?.status !== 'ok')) {
      problems.push(`${label}: status=pass but install/dump/boot is not ok/ok/ok`);
    }
    if (row.status === 'pass-install-dump'
      && (row.install?.status !== 'ok' || row.dump?.status !== 'ok' || row.boot?.status !== 'skipped')) {
      problems.push(`${label}: status=pass-install-dump but install/dump/boot is not ok/ok/skipped`);
    }
    if (row.status === 'fail' && !['failed', 'timeout'].includes(row.install?.status)) {
      problems.push(`${label}: status=fail but install.status is ${JSON.stringify(row.install?.status)}`);
    }
    if (row.status === 'partial' && row.install?.status !== 'ok') {
      problems.push(`${label}: status=partial but install.status is ${JSON.stringify(row.install?.status)}`);
    }

    for (const [key, entry] of Object.entries(row.evidence || {})) {
      if (!entry || typeof entry !== 'object' || !entry.file || !entry.sha256) {
        problems.push(`${label}: evidence.${key} has no file/sha256`);
        continue;
      }
      const file = safeRelativeFile(matrixDir, entry.file, `${label}: evidence.${key}`, problems);
      if (!file) continue;
      if (!fs.existsSync(file)) {
        problems.push(`${label}: evidence.${key} file missing: ${entry.file}`);
        continue;
      }
      const actual = sha256(fs.readFileSync(file));
      if (actual !== entry.sha256) {
        problems.push(`${label}: evidence.${key} hash mismatch: stored ${entry.sha256}, actual ${actual}`);
      }
    }
    if (row.evidence && row.evidenceDigest) {
      const digest = evidenceDigest(row.evidence);
      if (digest !== row.evidenceDigest) {
        problems.push(`${label}: evidenceDigest mismatch: stored ${row.evidenceDigest}, recomputed ${digest}`);
      }
    } else if (row.evidence && !row.evidenceDigest) {
      problems.push(`${label}: evidenceDigest missing`);
    }
  }

  const bootstrap = matrix.runtime?.bootstrap;
  if (bootstrap && (bootstrap.logFile || bootstrap.logSha256)) {
    if (!bootstrap.logFile || !bootstrap.logSha256) {
      problems.push('runtime bootstrap logFile/logSha256 must be recorded together');
    } else {
      const file = safeRelativeFile(matrixDir, bootstrap.logFile, 'runtime bootstrap log', problems);
      if (file) {
        if (!fs.existsSync(file)) problems.push(`runtime bootstrap log missing: ${bootstrap.logFile}`);
        else if (sha256(fs.readFileSync(file)) !== bootstrap.logSha256) {
          problems.push('runtime bootstrap log hash mismatch');
        }
      }
    }
  }

  const derivedSummary = summarizeRuntimeRows(rows);
  if (!matrix.summary) problems.push('matrix.summary missing');
  else {
    for (const [key, expected] of Object.entries(derivedSummary)) {
      if (key === 'statusCounts') continue;
      if (matrix.summary[key] !== expected) {
        problems.push(`summary.${key} mismatch: stored ${JSON.stringify(matrix.summary[key])}, derived ${expected}`);
      }
    }
  }
  if (derivedSummary.total < minRows) problems.push(`expected >=${minRows} matrix rows, found ${derivedSummary.total}`);
  if (derivedSummary.core < minCore) problems.push(`expected >=${minCore} core rows, found ${derivedSummary.core}`);
  if (derivedSummary.control < minControl) problems.push(`expected >=${minControl} control row(s), found ${derivedSummary.control}`);

  const plugins = readRuntimePlugins(matrixDir);
  if (!plugins) problems.push('plugins.json is missing');
  else {
    if (!Array.isArray(plugins.plugins)) problems.push('plugins.json has no plugins array');
    else {
      const byId = new Map(plugins.plugins.map((plugin) => [plugin.id, plugin]));
      if (plugins.plugins.length !== rows.length) {
        problems.push(`plugins.json has ${plugins.plugins.length} plugins but matrix has ${rows.length} rows`);
      }
      for (const row of rows) {
        const plugin = byId.get(row.id);
        if (!plugin) {
          problems.push(`${row.id}: plugin input row is missing from plugins.json`);
          continue;
        }
        if (plugin.spec !== row.spec) problems.push(`${row.id}: plugins.json spec ${plugin.spec} != matrix spec ${row.spec}`);
        if (plugin.role !== row.role) problems.push(`${row.id}: plugins.json role ${plugin.role} != matrix role ${row.role}`);
        if (plugin.class !== row.class) problems.push(`${row.id}: plugins.json class ${plugin.class} != matrix class ${row.class}`);
      }
    }
  }

  return { ok: problems.length === 0, problems, matrix, plugins, rows, host, summary: derivedSummary };
}

export function buildHostRecord(host, matrix, rows, evidenceStats) {
  const summary = summarizeRuntimeRows(rows);
  return {
    host,
    dir: `data/runtime/${host}`,
    matrix: `data/runtime/${host}/matrix.json`,
    plugins: `data/runtime/${host}/plugins.json`,
    provenance: `data/runtime/${host}/provenance.json`,
    schema: matrix.schema,
    task: matrix.task || null,
    generatedAt: matrix.generatedAt || null,
    runDurationMs: matrix.runDurationMs ?? null,
    runtimeSource: matrix.runtime?.source || null,
    summary,
    evidence: evidenceStats,
    rows: rows.map((row) => ({
      id: row.id,
      name: row.name,
      spec: row.spec,
      role: row.role,
      class: row.class,
      status: row.status,
      requestedVersion: row.requestedVersion ?? null,
      resolvedVersion: row.resolved?.version ?? null,
      attemptedVersion: row.install?.attemptedVersion ?? null,
      version: deriveRowVersion(row),
      identity: deriveRowIdentity(row),
      evidenceDigest: row.evidenceDigest ?? null,
    })),
  };
}

export function verifyRuntimeProvenance(hostDir, host, matrix, rows) {
  const problems = [];
  const provenancePath = path.join(hostDir, 'provenance.json');
  let provenance;
  try {
    provenance = JSON.parse(fs.readFileSync(provenancePath, 'utf8'));
  } catch (error) {
    return { ok: false, problems: [`cannot read provenance.json: ${error.message}`], provenance: null };
  }
  if (provenance.schema !== RUNTIME_PROVENANCE_SCHEMA) {
    problems.push(`provenance.schema must be ${RUNTIME_PROVENANCE_SCHEMA}`);
  }
  if (provenance.host !== host) problems.push(`provenance.host ${provenance.host} != ${host}`);
  if (!provenance.source || typeof provenance.source !== 'object') problems.push('provenance.source missing');
  if (!provenance.files || typeof provenance.files !== 'object') problems.push('provenance.files missing');
  if (!provenance.evidence || typeof provenance.evidence !== 'object') problems.push('provenance.evidence missing');
  if (provenance.rows !== rows.length) problems.push(`provenance.rows ${provenance.rows} != ${rows.length}`);

  for (const name of ['matrix.json', 'plugins.json']) {
    const recorded = provenance.files?.[name];
    const absolute = path.join(hostDir, name);
    if (!recorded) {
      problems.push(`provenance.files.${name} missing`);
      continue;
    }
    if (!fs.existsSync(absolute)) {
      problems.push(`${name} missing`);
      continue;
    }
    const bytes = fs.readFileSync(absolute);
    if (recorded.sha256 !== sha256(bytes)) problems.push(`${name} sha256 does not match provenance`);
    if (recorded.bytes !== bytes.length) problems.push(`${name} bytes do not match provenance`);
  }

  const stats = scanFiles(path.join(hostDir, 'evidence'));
  if (provenance.evidence?.files !== stats.files) {
    problems.push(`evidence file count ${stats.files} != provenance ${provenance.evidence?.files}`);
  }
  if (provenance.evidence?.bytes !== stats.bytes) {
    problems.push(`evidence bytes ${stats.bytes} != provenance ${provenance.evidence?.bytes}`);
  }
  if (provenance.source?.host !== host && provenance.source?.host !== undefined) {
    problems.push(`provenance.source.host ${provenance.source.host} != ${host}`);
  }
  return { ok: problems.length === 0, problems, provenance };
}

function readDeclaredReference(repoRoot, runtimeRows = []) {
  const matrixPath = path.join(repoRoot, 'data', 'matrix.json');
  if (!fs.existsSync(matrixPath)) return null;
  const matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
  const reference = {
    path: 'data/matrix.json',
    schemaVersion: matrix.schemaVersion || null,
    latestHost: matrix.latestHost || null,
    rows: Array.isArray(matrix.rows) ? matrix.rows.length : 0,
    evidence: matrix.summary?.evidence || null,
    note: 'Declared-compatibility snapshot. It is not re-reviewed for the 0.3.0-rc.* runtime hosts and is not runtime-tested evidence.',
  };
  if (Array.isArray(matrix.rows) && runtimeRows.length) {
    const declaredByName = new Map(matrix.rows.map((row) => [row.name, row]));
    const runtimeNames = new Set(runtimeRows.map((row) => row.name));
    const sharedNames = [...runtimeNames].filter((name) => declaredByName.has(name)).sort();
    let sameNameAndVersion = 0;
    for (const row of runtimeRows) {
      const declared = declaredByName.get(row.name);
      if (declared && declared.version === deriveRowVersion(row)) sameNameAndVersion++;
    }
    reference.runtimeOverlap = {
      runtimeRows: runtimeRows.length,
      runtimeDistinctNames: runtimeNames.size,
      namesInDeclaredMatrix: sharedNames.length,
      sameNameAndVersionRows: sameNameAndVersion,
      names: sharedNames,
      note: 'Only names are shared; runtime rows are not merged into declared rows and the declared rows were not re-reviewed for these hosts.',
    };
  }
  return reference;
}

function assertNoProblems(problems) {
  if (problems.length) throw new Error(`runtime verification failed:\n  - ${problems.join('\n  - ')}`);
}

// Recompute the index from the directories on disk. Verifies every host unless
// verify: false is passed (tests/build tools only).
export function computeRuntimeIndex(repoRoot, options = {}) {
  const runtimeDir = path.join(repoRoot, 'data', 'runtime');
  const now = options.now || new Date().toISOString();
  const verify = options.verify !== false;
  const problems = [];
  const entries = fs.existsSync(runtimeDir)
    ? fs.readdirSync(runtimeDir, { withFileTypes: true }).filter((entry) => entry.isDirectory())
    : [];
  const hostRecords = {};
  const allRuntimeRows = [];
  for (const entry of entries) {
    const host = entry.name;
    if (!isRuntimeHostVersion(host)) continue;
    const hostDir = path.join(runtimeDir, host);
    const checkout = verifyRuntimeMatrix(hostDir, options.verifyOptions);
    if (verify) problems.push(...checkout.problems.map((problem) => `${host}: ${problem}`));
    else if (!checkout.matrix) continue;
    const matrix = checkout.matrix;
    const rows = Array.isArray(matrix?.rows) ? matrix.rows : [];
    allRuntimeRows.push(...rows);
    if (verify) {
      const provenance = verifyRuntimeProvenance(hostDir, host, matrix, rows);
      problems.push(...provenance.problems.map((problem) => `${host}: ${problem}`));
    }
    const evidence = scanFiles(path.join(hostDir, 'evidence'));
    const evidenceStats = { files: evidence.files, bytes: evidence.bytes };
    hostRecords[host] = buildHostRecord(host, matrix, rows, evidenceStats);
  }
  if (!Object.keys(hostRecords).length) problems.push('no runtime host directories found under data/runtime');
  if (verify) assertNoProblems(problems);

  const hosts = Object.keys(hostRecords).sort((a, b) => semver.rcompare(a, b));
  const ordered = Object.fromEntries(hosts.map((host) => [host, hostRecords[host]]));
  const totals = {
    hosts: hosts.length,
    rows: 0,
    core: 0,
    control: 0,
    passed: 0,
    partial: 0,
    failed: 0,
    evidence: { files: 0, bytes: 0 },
    statusCounts: {},
  };
  for (const host of hosts) {
    const summary = hostRecords[host].summary;
    for (const key of ['total', 'core', 'control', 'passed', 'partial', 'failed']) {
      totals[key === 'total' ? 'rows' : key] += summary[key] || 0;
    }
    for (const [status, count] of Object.entries(summary.statusCounts || {})) {
      totals.statusCounts[status] = (totals.statusCounts[status] || 0) + count;
    }
    totals.evidence.files += hostRecords[host].evidence.files;
    totals.evidence.bytes += hostRecords[host].evidence.bytes;
  }
  const index = {
    schema: RUNTIME_INDEX_SCHEMA,
    generatedAt: now,
    latestHost: hosts[0] || null,
    hosts: ordered,
    summary: totals,
    declaredMatrix: readDeclaredReference(repoRoot, allRuntimeRows),
  };
  return index;
}

export function writeRuntimeIndex(repoRoot, options = {}) {
  const index = computeRuntimeIndex(repoRoot, options);
  const file = path.join(repoRoot, 'data', 'runtime', 'index.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(index, null, 2)}\n`);
  return index;
}

export function verifyRuntime(repoRoot) {
  const problems = [];
  const indexPath = path.join(repoRoot, 'data', 'runtime', 'index.json');
  let stored;
  try {
    stored = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  } catch (error) {
    return { ok: false, problems: [`cannot read data/runtime/index.json: ${error.message}`], index: null, computed: null };
  }
  if (stored.schema !== RUNTIME_INDEX_SCHEMA) problems.push(`index.schema must be ${RUNTIME_INDEX_SCHEMA}`);
  let computed;
  try {
    computed = computeRuntimeIndex(repoRoot);
  } catch (error) {
    problems.push(error.message);
    return { ok: false, problems, index: stored, computed: null };
  }
  if (computed.latestHost !== stored.latestHost) {
    problems.push(`index.latestHost ${stored.latestHost} != ${computed.latestHost}`);
  }
  for (const key of ['schema', 'latestHost', 'summary', 'declaredMatrix']) {
    if (JSON.stringify(computed[key]) !== JSON.stringify(stored[key])) {
      problems.push(`index.${key} is stale; re-run scripts/import-runtime.mjs or scripts/verify-runtime.mjs --write`);
    }
  }
  const computedHosts = Object.keys(computed.hosts);
  const storedHosts = Object.keys(stored.hosts || {});
  if (JSON.stringify(computedHosts) !== JSON.stringify(storedHosts)) {
    problems.push(`index.hosts ${storedHosts.join(',')} != ${computedHosts.join(',')}`);
  }
  for (const host of computedHosts) {
    if (JSON.stringify(computed.hosts[host]) !== JSON.stringify(stored.hosts?.[host])) {
      problems.push(`index.hosts.${host} is stale`);
    }
  }
  return { ok: problems.length === 0, problems, index: stored, computed };
}

export function importRuntime(options) {
  const {
    sourceDir,
    version: requestedVersion = null,
    repoRoot,
    sourceRepository = RUNTIME_REPOSITORY,
    sourceCommit = null,
    sourceCommand = null,
    sourcePath = null,
    force = false,
    dryRun = false,
  } = options || {};
  if (!sourceDir) throw new Error('sourceDir is required');
  if (!repoRoot) throw new Error('repoRoot is required');
  const source = path.resolve(sourceDir);
  if (!fs.existsSync(source)) throw new Error(`source directory does not exist: ${source}`);

  const check = verifyRuntimeMatrix(source);
  if (!check.ok) throw new Error(`source runtime matrix failed verification:\n  - ${check.problems.join('\n  - ')}`);
  const version = runtimeVersionOf(check.matrix);
  if (!isRuntimeHostVersion(version)) throw new Error(`invalid runtime version: ${JSON.stringify(version)}`);
  if (requestedVersion && requestedVersion !== version) {
    throw new Error(`requested version ${requestedVersion} != matrix runtime version ${version}`);
  }
  const plugins = readRuntimePlugins(source);
  if (!plugins) throw new Error('source plugins.json is missing');
  const evidenceStats = scanFiles(path.join(source, 'evidence'));
  const provenance = {
    schema: RUNTIME_PROVENANCE_SCHEMA,
    host: version,
    importedAt: new Date().toISOString(),
    source: {
      repository: sourceRepository,
      commit: sourceCommit,
      path: sourcePath,
      command: sourceCommand,
      host: version,
    },
    files: {
      'matrix.json': {
        sha256: sha256(fs.readFileSync(path.join(source, 'matrix.json'))),
        bytes: fs.statSync(path.join(source, 'matrix.json')).size,
      },
      'plugins.json': {
        sha256: sha256(fs.readFileSync(plugins.file)),
        bytes: fs.statSync(plugins.file).size,
      },
    },
    evidence: { files: evidenceStats.files, bytes: evidenceStats.bytes },
    rows: check.rows.length,
    summary: check.summary,
  };

  const runtimeDir = path.join(repoRoot, 'data', 'runtime');
  const target = path.join(runtimeDir, version);
  if (path.dirname(target) !== runtimeDir) throw new Error(`refusing to write outside data/runtime: ${target}`);
  if (fs.existsSync(target) && !force) {
    throw new Error(`${target} already exists; pass --force to replace it`);
  }
  if (dryRun) {
    return { target, version, provenance, rows: check.rows.length, evidence: evidenceStats, dryRun: true };
  }

  fs.mkdirSync(runtimeDir, { recursive: true });
  const temp = path.join(runtimeDir, `.import-${version}-${process.pid}-${Date.now()}`);
  try {
    fs.mkdirSync(temp, { recursive: true });
    fs.copyFileSync(path.join(source, 'matrix.json'), path.join(temp, 'matrix.json'));
    fs.copyFileSync(plugins.file, path.join(temp, 'plugins.json'));
    fs.cpSync(path.join(source, 'evidence'), path.join(temp, 'evidence'), { recursive: true });
    fs.writeFileSync(path.join(temp, 'provenance.json'), `${JSON.stringify(provenance, null, 2)}\n`);
    if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true });
    fs.renameSync(temp, target);
  } catch (error) {
    if (fs.existsSync(temp)) fs.rmSync(temp, { recursive: true, force: true });
    throw error;
  }
  const index = writeRuntimeIndex(repoRoot);
  return { target, version, provenance, rows: check.rows.length, evidence: evidenceStats, index };
}
