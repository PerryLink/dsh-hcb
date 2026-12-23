// HCB profile upgrade-readiness view.
//
// For a simplified profile/plugin list (name@version) and a target DSH host,
// answer per plugin whether HCB has positive evidence ("ready"), a negative
// signal ("risk"), or no exact evidence ("unknown"). It reads only the
// checked-in data and optionally a PEX feed: no network, no model, no clock.
//
// Sources:
//   data/matrix.json                 declared compatibility rows (latestHost)
//   data/runtime/<host>/matrix.json  runtime-tested rows (separate dataset)
//   data/runtime/index.json          host index + provenance pointers
//   optional PEX evidence feed       independent npm evidence, joined by name@version
//
// The declared matrix and the runtime layer are never merged. A runtime pass is
// scoped to install + dump-config + web boot on the runtime host recorded in
// the provenance; it is not feature testing, a security audit or a ranking.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import semver from 'semver';

export const READINESS_SCHEMA = 'hcb-upgrade-readiness/1';
export const READINESS_STATUSES = ['ready', 'risk', 'unknown'];
export const HCB_REPOSITORY = 'https://github.com/PerryLink/dsh-hcb';

const EXACT_VERSION_RE = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;

function sha256Hex(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function clip(value, max = 400) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function hcbUrl(ref, relativePath) {
  return `${HCB_REPOSITORY}/blob/${ref}/${relativePath}`;
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// ---------------------------------------------------------------------------
// Input: a simplified name@version list.

export function parseSpec(value) {
  if (typeof value !== 'string') throw new Error('plugin spec must be a string');
  const spec = value.trim();
  if (!spec) throw new Error('empty plugin spec');
  const at = spec.lastIndexOf('@');
  if (at <= 0) throw new Error(`plugin spec must be name@version (got ${JSON.stringify(value)})`);
  const name = spec.slice(0, at);
  const version = spec.slice(at + 1);
  if (!name || /\s/.test(name)) throw new Error(`plugin name is invalid in ${JSON.stringify(value)}`);
  if (!EXACT_VERSION_RE.test(version)) {
    throw new Error(`plugin ${name}: version must be an exact semver version (got ${JSON.stringify(version)})`);
  }
  return { spec: `${name}@${version}`, name, version };
}

function entryFromValue(value) {
  if (typeof value === 'string') return parseSpec(value);
  if (isObject(value)) {
    if (typeof value.spec === 'string') return parseSpec(value.spec);
    if (typeof value.name === 'string' && typeof value.version === 'string') {
      return parseSpec(`${value.name}@${value.version}`);
    }
  }
  throw new Error('manifest entry must be "name@version", {spec} or {name, version}');
}

function dedupe(entries) {
  const unique = [];
  const seen = new Set();
  const duplicates = [];
  for (const entry of entries) {
    if (seen.has(entry.spec)) {
      duplicates.push(entry.spec);
      continue;
    }
    seen.add(entry.spec);
    unique.push(entry);
  }
  return { entries: unique, duplicates };
}

export function parseManifest(text) {
  if (typeof text !== 'string') throw new Error('manifest must be text');
  const trimmed = text.trim();
  if (!trimmed) throw new Error('manifest is empty');

  let entries;
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    let value;
    try {
      value = JSON.parse(trimmed);
    } catch (error) {
      throw new Error(`manifest JSON is invalid: ${error.message}`);
    }
    if (Array.isArray(value)) {
      entries = value.map(entryFromValue);
    } else if (isObject(value) && Array.isArray(value.plugins)) {
      entries = value.plugins.map(entryFromValue);
    } else if (isObject(value) && isObject(value.dependencies)) {
      entries = Object.entries(value.dependencies).map(([name, version]) => parseSpec(`${name}@${version}`));
    } else if (isObject(value) && typeof value.name === 'string' && typeof value.version === 'string') {
      entries = [entryFromValue(value)];
    } else if (isObject(value)) {
      const pairs = Object.entries(value);
      if (!pairs.length || !pairs.every(([, version]) => typeof version === 'string')) {
        throw new Error('manifest JSON must be an array of "name@version", {plugins:[...]} or {dependencies:{name:version}}');
      }
      entries = pairs.map(([name, version]) => parseSpec(`${name}@${version}`));
    } else {
      throw new Error('manifest JSON must be an array of "name@version"');
    }
  } else {
    entries = [];
    for (const line of trimmed.split(/\r?\n/)) {
      const withoutComment = line.replace(/#.*$/, '').trim();
      if (!withoutComment) continue;
      for (const token of withoutComment.split(/[,;\s]+/)) {
        if (token) entries.push(parseSpec(token));
      }
    }
  }
  const { entries: unique, duplicates } = dedupe(entries);
  return { entries: unique, duplicates, totalEntries: entries.length };
}

// ---------------------------------------------------------------------------
// Sources.

function readJson(file) {
  const raw = fs.readFileSync(file);
  return { raw, sha256: sha256Hex(raw), data: JSON.parse(raw.toString('utf8')) };
}

function runtimeRowVersion(row) {
  return row?.resolved?.version || row?.install?.attemptedVersion || row?.requestedVersion || null;
}

export function runtimeRowIdentity(row) {
  const name = row?.name || row?.spec || row?.id;
  const version = runtimeRowVersion(row);
  return typeof name === 'string' && typeof version === 'string' ? `${name}@${version}` : null;
}

function failureDetail(row) {
  for (const stage of ['install', 'dump', 'boot']) {
    const state = row?.[stage];
    if (state && state.status && !['ok', 'skipped'].includes(state.status)) {
      const message = state.error || state.reason || (Array.isArray(row.errors) ? row.errors[0] : null) || null;
      return { stage, status: state.status, message: message ? clip(message) : null };
    }
  }
  if ((row?.status === 'partial' || row?.status === 'fail') && Array.isArray(row.errors) && row.errors.length) {
    return { stage: 'unknown', status: row.status, message: clip(row.errors[0]) };
  }
  return null;
}

export function loadReadinessSources(repoRoot) {
  const declaredFile = readJson(path.join(repoRoot, 'data', 'matrix.json'));
  const declaredByName = new Map();
  for (const row of declaredFile.data.rows || []) {
    if (typeof row?.name === 'string') declaredByName.set(row.name, row);
  }

  const runtimeIndexPath = path.join(repoRoot, 'data', 'runtime', 'index.json');
  let runtimeIndex = null;
  let runtimeIndexSha = null;
  const runtimeHosts = {};
  if (fs.existsSync(runtimeIndexPath)) {
    const indexFile = readJson(runtimeIndexPath);
    runtimeIndex = indexFile.data;
    runtimeIndexSha = indexFile.sha256;
    for (const host of Object.keys(runtimeIndex.hosts || {})) {
      const hostDir = path.join(repoRoot, 'data', 'runtime', host);
      const matrixFile = readJson(path.join(hostDir, 'matrix.json'));
      const provenancePath = path.join(hostDir, 'provenance.json');
      let provenance = null;
      if (fs.existsSync(provenancePath)) {
        provenance = JSON.parse(fs.readFileSync(provenancePath, 'utf8'));
      }
      const recordedSha = provenance?.files?.['matrix.json']?.sha256 ?? null;
      if (recordedSha && recordedSha !== matrixFile.sha256) {
        throw new Error(`runtime matrix sha256 mismatch for ${host}: provenance ${recordedSha}, actual ${matrixFile.sha256}`);
      }
      const rows = new Map();
      for (const row of matrixFile.data.rows || []) {
        const identity = runtimeRowIdentity(row);
        if (identity) rows.set(identity, row);
      }
      runtimeHosts[host] = {
        host,
        matrix: matrixFile.data,
        matrixSha256: matrixFile.sha256,
        provenance,
        rows,
        generatedAt: matrixFile.data.generatedAt ?? null,
        environment: matrixFile.data.environment ?? null,
      };
    }
  }

  let packageVersion = null;
  try {
    packageVersion = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')).version ?? null;
  } catch {
    // A fixture or installed copy may not carry package.json; the report then
    // omits the package version instead of inventing one.
  }

  return {
    repoRoot,
    declared: declaredFile.data,
    declaredSha256: declaredFile.sha256,
    declaredByName,
    runtimeIndex,
    runtimeIndexSha256: runtimeIndexSha,
    runtimeHosts,
    packageVersion
  };
}

export function loadReadinessSourcesFromFeed(feedDir) {
  const resolvedDir = path.resolve(feedDir);
  const indexFile = readJson(path.join(resolvedDir, 'index.json'));
  const ndjsonPath = path.join(resolvedDir, 'matrix.ndjson');
  const ndjsonRaw = fs.readFileSync(ndjsonPath);
  const actualSha = `sha256:${sha256Hex(ndjsonRaw)}`;
  const expectedSha = indexFile.data?.artifacts?.['matrix.ndjson']?.sha256 ?? null;
  if (expectedSha && expectedSha !== actualSha) {
    throw new Error(`feed matrix.ndjson sha256 mismatch: index ${expectedSha}, actual ${actualSha}`);
  }
  const rows = ndjsonRaw
    .toString('utf8')
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  const declaredByName = new Map();
  for (const row of rows) {
    if (typeof row?.name === 'string') declaredByName.set(row.name, row);
  }
  return {
    repoRoot: resolvedDir,
    declared: {
      latestHost: indexFile.data.latestHost ?? null,
      generatedAt: indexFile.data.generatedAt ?? null,
      evidenceUpdatedAt: null,
      rows
    },
    declaredSha256: sha256Hex(ndjsonRaw),
    declaredByName,
    runtimeIndex: null,
    runtimeIndexSha256: null,
    runtimeHosts: {},
    packageVersion: indexFile.data.schema ?? null
  };
}

export function readPexFeed(file) {
  const resolved = path.resolve(file);
  let evidenceFile = resolved;
  if (fs.statSync(resolved).isDirectory()) evidenceFile = path.join(resolved, 'evidence.jsonl');
  const raw = fs.readFileSync(evidenceFile);
  const text = raw.toString('utf8').trim();
  let records;
  if (!text) records = [];
  else if (text.startsWith('[')) {
    records = JSON.parse(text);
  } else {
    try {
      const value = JSON.parse(text);
      records = Array.isArray(value) ? value : [value];
    } catch {
      // A JSONL stream of objects (the normal PEX evidence.jsonl shape) is not
      // one JSON document; parse it line by line.
      records = text.split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line));
    }
  }
  return { path: evidenceFile, sha256: sha256Hex(raw), records };
}

// ---------------------------------------------------------------------------
// Evaluation.

function reason(code, severity, message) {
  return { code, severity, message };
}

function runtimeEvidenceRef(hostData, row, sourceRef) {
  const identity = runtimeRowIdentity(row);
  const failure = failureDetail(row);
  return {
    source: 'hcb-runtime',
    host: hostData.host,
    identity,
    path: `data/runtime/${hostData.host}/matrix.json`,
    url: hcbUrl(sourceRef, `data/runtime/${hostData.host}/matrix.json`),
    sha256: hostData.matrixSha256,
    row: {
      id: row.id ?? null,
      spec: row.spec ?? null,
      name: row.name ?? null,
      identity,
      status: row.status ?? null,
      install: row.install?.status ?? null,
      dump: row.dump?.status ?? null,
      boot: row.boot?.status ?? null,
      role: row.role ?? null,
      class: row.class ?? null,
      evidenceDigest: row.evidenceDigest ?? null,
      ...(failure ? { failure } : {})
    }
  };
}

function declaredEvidenceRef(data, row, targetHost, sourceRef, extra = {}) {
  return {
    source: 'hcb-declared',
    host: targetHost,
    identity: `${row.name}@${row.version}`,
    path: 'data/matrix.json',
    url: hcbUrl(sourceRef, 'data/matrix.json'),
    sha256: data.declaredSha256,
    row: {
      name: row.name,
      version: row.version,
      hostStatus: row.hosts?.[targetHost] ?? null,
      declaredRange: row.declaredRange ?? null,
      rangeValid: row.rangeValid ?? null,
      latestHost: data.declared.latestHost ?? null,
      evidenceSource: row.evidence?.source ?? null,
      ...extra
    }
  };
}

function pexEvidenceRef(pex, record, spec) {
  return {
    source: 'pex',
    identity: spec,
    path: pex.path,
    sha256: pex.sha256,
    record: {
      id: record.id ?? null,
      record_hash: record.record_hash ?? null,
      yank: record.yank ?? null,
      review: record.review ?? null,
      advisories: Array.isArray(record.advisories) ? record.advisories.length : 0,
      engines: record.engines ?? null,
      license: record.license?.spdx ?? null
    }
  };
}

function evaluatePlugin({ entry, targetHost, data, pexBySpec, pex, sourceRef, runtimeHosts }) {
  const { spec, name, version } = entry;
  const reasons = [];
  const evidence = [];
  const targetRuntimeHost = data.runtimeHosts[targetHost] ?? null;
  let runtimeRow = null;
  let declaredRow = data.declaredByName.get(name) ?? null;
  const declaredExact = declaredRow && declaredRow.version === version ? declaredRow : null;
  const pexRecord = pex ? pexBySpec.get(spec) ?? null : null;

  // --- runtime layer --------------------------------------------------
  if (targetRuntimeHost) {
    runtimeRow = targetRuntimeHost.rows.get(spec) ?? null;
    if (runtimeRow) {
      evidence.push(runtimeEvidenceRef(targetRuntimeHost, runtimeRow, sourceRef));
      const status = runtimeRow.status;
      if (status === 'pass') {
        reasons.push(reason('runtime-pass', 'positive', `runtime row pass on ${targetHost}: install, dump-config and web boot ok`));
      } else if (status === 'pass-install-dump') {
        reasons.push(reason('runtime-pass-install-dump', 'positive', `runtime row pass-install-dump on ${targetHost}: install and dump-config ok; boot skipped by design for this row`));
      } else if (status === 'partial') {
        const failure = failureDetail(runtimeRow);
        reasons.push(reason('runtime-partial', 'negative', `runtime row partial on ${targetHost}: install ok but dump/boot not ok${failure ? ` (${failure.stage}: ${failure.message || failure.status})` : ''}`));
      } else if (status === 'fail') {
        const failure = failureDetail(runtimeRow);
        reasons.push(reason('runtime-fail', 'negative', `runtime row fail on ${targetHost}${failure ? ` (${failure.stage}: ${failure.message || failure.status})` : ''}`));
      } else {
        reasons.push(reason('runtime-unknown-status', 'info', `runtime row on ${targetHost} has unrecognized status ${JSON.stringify(status)}`));
      }
    } else {
      reasons.push(reason('runtime-no-exact-row', 'info', `no runtime row for ${spec} on ${targetHost}`));
      const otherHosts = runtimeHosts.filter((host) => host !== targetHost && data.runtimeHosts[host].rows.has(spec));
      if (otherHosts.length) {
        reasons.push(reason('runtime-other-host', 'info', `runtime evidence exists on other host(s): ${otherHosts.map((host) => `${host}=${data.runtimeHosts[host].rows.get(spec).status}`).join(', ')} (not evidence for ${targetHost})`));
      }
    }
  } else {
    reasons.push(reason('runtime-host-not-covered', 'info', `no runtime-tested layer for ${targetHost} (runtime hosts: ${runtimeHosts.join(', ') || 'none'})`));
  }

  // --- declared matrix -----------------------------------------------
  if (declaredExact) {
    const hostStatus = declaredExact.hosts?.[targetHost];
    if (hostStatus === 'declared-compatible') {
      evidence.push(declaredEvidenceRef(data, declaredExact, targetHost, sourceRef));
      reasons.push(reason('declared-compatible', 'positive', `declared-compatible in the HCB matrix for ${targetHost} (declared range ${JSON.stringify(declaredExact.declaredRange ?? null)}); declaration only, not runtime-tested`));
    } else if (hostStatus === 'declared-incompatible') {
      evidence.push(declaredEvidenceRef(data, declaredExact, targetHost, sourceRef));
      reasons.push(reason('declared-incompatible', 'negative', `declared-incompatible in the HCB matrix for ${targetHost} (declared range ${JSON.stringify(declaredExact.declaredRange ?? null)})`));
    } else if (hostStatus === 'unknown') {
      evidence.push(declaredEvidenceRef(data, declaredExact, targetHost, sourceRef));
      reasons.push(reason('declared-unknown', 'info', `HCB matrix lists ${targetHost} as unknown for this row`));
    } else {
      reasons.push(reason('declared-host-not-reviewed', 'info', `declared matrix row exists but ${targetHost} is not among its reviewed hosts (latestHost=${data.declared.latestHost ?? 'unknown'}); the row was not re-reviewed for this host`));
      if (declaredExact.rangeValid && declaredExact.declaredRange && semver.validRange(declaredExact.declaredRange, { includePrerelease: true })) {
        const admits = semver.satisfies(targetHost, declaredExact.declaredRange, { includePrerelease: true });
        evidence.push(declaredEvidenceRef(data, declaredExact, targetHost, sourceRef, { rangeAdmitsTarget: admits, assessment: admits ? 'range-admits-target-unreviewed' : 'range-excludes-target' }));
        if (admits) {
          reasons.push(reason('declared-range-admits-target-unreviewed', 'info', `declared engines.dsh range admits ${targetHost}, but there is no reviewed matrix row or exact runtime row for it`));
        } else {
          reasons.push(reason('declared-range-excludes-target', 'negative', `declared engines.dsh range ${JSON.stringify(declaredExact.declaredRange)} excludes ${targetHost}`));
        }
      } else {
        reasons.push(reason('declared-range-invalid-or-missing', 'info', `no valid declared engines.dsh range for this row`));
      }
    }
  } else if (declaredRow) {
    reasons.push(reason('declared-other-version', 'info', `declared matrix covers ${declaredRow.name}@${declaredRow.version}, not ${spec}; exact versions are not inferred`));
  } else {
    reasons.push(reason('declared-not-covered', 'info', `no declared matrix row for ${name}`));
  }

  // --- optional PEX evidence ------------------------------------------
  if (pex) {
    if (pexRecord) {
      evidence.push(pexEvidenceRef(pex, pexRecord, spec));
      const yank = pexRecord.yank?.status ?? 'unknown';
      if (yank === 'yanked' || yank === 'deprecated') {
        const detail = pexRecord.yank?.reason ? `: ${clip(pexRecord.yank.reason, 200)}` : '';
        reasons.push(reason(`pex-${yank}`, 'negative', `PEX record marks this version ${yank}${detail}`));
      } else if (yank === 'unknown') {
        reasons.push(reason('pex-yank-unknown', 'info', 'PEX record yank status is unknown'));
      } else {
        reasons.push(reason('pex-record-active', 'info', 'PEX record present with yank status active'));
      }
      if (pexRecord.review?.status === 'flagged') {
        reasons.push(reason('pex-review-flagged', 'info', 'PEX review status is flagged (reported, not judged here)'));
      }
      const advisoryCount = Array.isArray(pexRecord.advisories) ? pexRecord.advisories.length : 0;
      if (advisoryCount > 0) {
        reasons.push(reason('pex-advisories-present', 'info', `PEX record lists ${advisoryCount} advisor${advisoryCount === 1 ? 'y' : 'ies'}; affected ranges are not judged here`));
      }
    } else {
      reasons.push(reason('pex-record-missing', 'info', `no PEX record for ${spec}`));
    }
  }

  // --- status ---------------------------------------------------------
  const negative = reasons.some((item) => item.severity === 'negative');
  const positive = reasons.some((item) => item.severity === 'positive');
  const status = negative ? 'risk' : positive ? 'ready' : 'unknown';
  let evidenceLevel = 'none';
  if (runtimeRow) evidenceLevel = 'runtime';
  else if (declaredExact) evidenceLevel = 'declared';
  else if (pexRecord) evidenceLevel = 'pex';

  return {
    spec,
    name,
    version,
    status,
    evidenceLevel,
    reasons,
    evidence
  };
}

function sourceSummary(data, targetHost, sourceRef) {
  const runtimeHosts = Object.keys(data.runtimeHosts).sort((a, b) => semver.rcompare(a, b));
  const runtimeRecord = data.runtimeIndex
    ? {
        path: 'data/runtime/index.json',
        url: hcbUrl(sourceRef, 'data/runtime/index.json'),
        sha256: data.runtimeIndexSha256,
        latestHost: data.runtimeIndex.latestHost ?? null,
        targetHostCovered: Boolean(data.runtimeHosts[targetHost]),
        hosts: Object.fromEntries(
          runtimeHosts.map((host) => {
            const hostData = data.runtimeHosts[host];
            const environment = hostData.environment || {};
            return [
              host,
              {
                path: `data/runtime/${host}/matrix.json`,
                url: hcbUrl(sourceRef, `data/runtime/${host}/matrix.json`),
                sha256: hostData.matrixSha256,
                rows: hostData.matrix.rows?.length ?? 0,
                generatedAt: hostData.generatedAt,
                source: hostData.provenance?.source ?? null,
                environment: {
                  platform: environment.platform ?? null,
                  os: environment.os ?? null,
                  arch: environment.arch ?? null,
                  template: environment.template ?? null,
                  dshVersion: environment.dshVersion ?? null,
                  node: environment.node ?? null
                }
              }
            ];
          })
        )
      }
    : null;
  return {
    hcb: {
      repository: HCB_REPOSITORY,
      ref: sourceRef,
      packageVersion: data.packageVersion,
      declared: {
        path: 'data/matrix.json',
        url: hcbUrl(sourceRef, 'data/matrix.json'),
        sha256: data.declaredSha256,
        rows: data.declared.rows?.length ?? 0,
        latestHost: data.declared.latestHost ?? null,
        generatedAt: data.declared.generatedAt ?? null,
        evidenceUpdatedAt: data.declared.evidenceUpdatedAt ?? null,
        targetHostReviewed: data.declared.rows?.some((row) => row.hosts && Object.hasOwn(row.hosts, targetHost)) ?? false
      },
      runtime: runtimeRecord
    }
  };
}

export function buildReadinessReport({ data, targetHost, entries, duplicates = [], totalEntries = entries.length, pex = null, sourceRef = 'main' }) {
  if (typeof targetHost !== 'string' || !EXACT_VERSION_RE.test(targetHost) || semver.valid(targetHost) === null) {
    throw new Error(`target host must be an exact semver version (got ${JSON.stringify(targetHost)})`);
  }
  const runtimeHosts = Object.keys(data.runtimeHosts).sort((a, b) => semver.rcompare(a, b));
  const pexBySpec = new Map();
  if (pex) {
    for (const record of pex.records) {
      const name = record?.subject?.name;
      const version = record?.subject?.version;
      if (typeof name === 'string' && typeof version === 'string') pexBySpec.set(`${name}@${version}`, record);
    }
  }
  const plugins = entries.map((entry) =>
    evaluatePlugin({ entry, targetHost, data, pexBySpec, pex, sourceRef, runtimeHosts })
  );
  const summary = {
    plugins: plugins.length,
    ready: plugins.filter((plugin) => plugin.status === 'ready').length,
    risk: plugins.filter((plugin) => plugin.status === 'risk').length,
    unknown: plugins.filter((plugin) => plugin.status === 'unknown').length,
    runtimeEvidence: plugins.filter((plugin) => plugin.evidenceLevel === 'runtime').length,
    declaredEvidence: plugins.filter((plugin) => plugin.evidenceLevel === 'declared').length,
    pexEvidence: plugins.filter((plugin) => plugin.evidenceLevel === 'pex').length,
    noHcbEvidence: plugins.filter((plugin) => plugin.evidenceLevel === 'none' || plugin.evidenceLevel === 'pex').length
  };
  const sources = sourceSummary(data, targetHost, sourceRef);
  if (pex) sources.pex = { path: pex.path, sha256: pex.sha256, records: pex.records.length };
  return {
    schema: READINESS_SCHEMA,
    targetHost,
    input: { entries: totalEntries, unique: plugins.length, duplicates },
    sources,
    definitions: {
      ready: 'positive HCB evidence exists for this exact name@version on the target host and no negative signal was found',
      risk: 'at least one negative signal exists: runtime fail/partial, declared-incompatible, declared range excluding the target, or PEX deprecated/yanked',
      unknown: 'no positive or negative evidence for this exact name@version on the target host',
      evidenceLevel: {
        runtime: 'exact runtime row for the target host',
        declared: 'exact declared-matrix row for the target host (or its declared range assessment)',
        pex: 'only the optional PEX record matched; PEX is not a HCB compatibility verdict',
        none: 'no exact HCB row or PEX record matched'
      },
      scope: [
        'runtime evidence is install + dump-config + web boot on the recorded runtime host (currently WSL2/Linux), not feature testing',
        'the declared matrix and runtime layer are separate datasets and are never merged',
        'the report is not a security certification, quality grade, ranking or official DeepSeek conclusion',
        'external live issues and external profile validation are not encoded as rows'
      ]
    },
    summary,
    triage: {
      incompatible: plugins.filter((p) => p.status === 'risk').map((p) => p.spec),
      blind_spots: plugins.filter((p) => p.status === 'unknown').map((p) => p.spec),
      capability_drift: plugins
        .filter((p) => p.reasons?.some((r) => /capabilit|declared|range/i.test(r.message ?? '')))
        .map((p) => p.spec),
      reproduce_commands: plugins
        .filter((p) => p.status !== 'ready')
        .map((p) => `node scripts/observe-package.mjs <local-path-to-${p.name}>`)
    },
    plugins,
    notClaimed: [
      'ready is a compatibility signal from HCB data, not a safety certification, quality grade or official conclusion',
      'declared-compatible means the author-declared range admits the host; it is not a runtime test',
      'runtime pass covers install, dump-config and web boot for the named host and template; it does not test plugin features, credentials, SaaS connectors, model calls, UI interaction, Windows/macOS or other templates',
      'unknown means HCB has no exact evidence for the target host; it is not a failure verdict',
      'risk aggregates negative signals; it is not a permanent verdict',
      'PEX records are independent evidence references; HCB does not re-validate PEX record hashes here',
      'no external profile validation is claimed'
    ]
  };
}

// ---------------------------------------------------------------------------
// Output.

export function formatReadinessMarkdown(report) {
  const lines = [];
  lines.push(`# HCB upgrade readiness — DSH ${report.targetHost}`);
  lines.push('');
  lines.push(`Schema: \`${report.schema}\``);
  lines.push(`Plugins: **${report.summary.plugins}** — ready **${report.summary.ready}**, risk **${report.summary.risk}**, unknown **${report.summary.unknown}**`);
  lines.push('');
  lines.push('| Plugin | Status | Evidence level | Reasons |');
  lines.push('|---|---|---|---|');
  for (const plugin of report.plugins) {
    const reasons = plugin.reasons.map((item) => `${item.severity}: ${item.message}`).join('; ');
    const cell = (value) => String(value).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
    lines.push(`| ${cell(plugin.spec)} | **${plugin.status}** | ${cell(plugin.evidenceLevel)} | ${cell(reasons)} |`);
  }
  lines.push('');
  lines.push('## Evidence references');
  lines.push('');
  for (const plugin of report.plugins) {
    lines.push(`### ${plugin.spec}`);
    lines.push('');
    if (!plugin.evidence.length) lines.push('- none');
    for (const evidence of plugin.evidence) {
      if (evidence.source === 'hcb-runtime') {
        lines.push(`- hcb-runtime: \`${evidence.path}\` row status=\`${evidence.row.status}\` sha256=\`${evidence.sha256}\``);
        lines.push(`  ${evidence.url}`);
        if (evidence.row.failure) {
          lines.push(`  failure: ${evidence.row.failure.stage} (${evidence.row.failure.status}) ${evidence.row.failure.message || ''}`.trimEnd());
        }
      } else if (evidence.source === 'hcb-declared') {
        lines.push(`- hcb-declared: \`${evidence.path}\` host status=\`${evidence.row.hostStatus ?? 'not-reviewed'}\` sha256=\`${evidence.sha256}\``);
        lines.push(`  ${evidence.url}`);
      } else if (evidence.source === 'pex') {
        lines.push(`- pex: \`${evidence.record.id}\` record_hash=\`${evidence.record.record_hash}\` yank=\`${evidence.record.yank?.status ?? 'unknown'}\` sha256=\`${evidence.sha256}\``);
      }
    }
    lines.push('');
  }
  lines.push('## How to read this');
  lines.push('');
  lines.push(`- **ready** — ${report.definitions.ready}.`);
  lines.push(`- **risk** — ${report.definitions.risk}.`);
  lines.push(`- **unknown** — ${report.definitions.unknown}.`);
  lines.push('');
  lines.push('### Scope');
  lines.push('');
  for (const item of report.definitions.scope) lines.push(`- ${item}`);
  lines.push('');
  lines.push('### Not claimed');
  lines.push('');
  for (const item of report.notClaimed) lines.push(`- ${item}`);
  lines.push('');
  lines.push('## Sources');
  lines.push('');
  lines.push(`- HCB repository: ${report.sources.hcb.repository} @ \`${report.sources.hcb.ref}\` (package ${report.sources.hcb.packageVersion ?? 'unknown'})`);
  lines.push(`- declared matrix: \`${report.sources.hcb.declared.path}\` sha256=\`${report.sources.hcb.declared.sha256}\` rows=${report.sources.hcb.declared.rows} latestHost=${report.sources.hcb.declared.latestHost}`);
  if (report.sources.hcb.runtime) {
    lines.push(`- runtime index: \`${report.sources.hcb.runtime.path}\` sha256=\`${report.sources.hcb.runtime.sha256}\` latestHost=${report.sources.hcb.runtime.latestHost}`);
    for (const [host, record] of Object.entries(report.sources.hcb.runtime.hosts)) {
      lines.push(`  - ${host}: \`${record.path}\` sha256=\`${record.sha256}\` rows=${record.rows} platform=${record.environment.platform ?? 'unknown'} template=${record.environment.template ?? 'unknown'}`);
    }
  } else {
    lines.push('- runtime index: none');
  }
  if (report.sources.pex) lines.push(`- PEX feed: \`${report.sources.pex.path}\` sha256=\`${report.sources.pex.sha256}\` records=${report.sources.pex.records}`);
  lines.push('');
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// CLI.

function usage() {
  return `hcb readiness <manifest> [options]

Offline upgrade-readiness report for a simplified profile/plugin list.
The manifest is a name@version list (plain text, JSON array,
{plugins:[...]} or {dependencies:{name:version}}).

Options:
  --target-host <version>  DSH host to evaluate (default: latest runtime host)
  --format <json|markdown> output format (default: json)
  --out <file>             also write the report to a file
  --feed <dir>             optional offline feed/v1 directory (verifies matrix.ndjson SHA-256)
  --exit-code              return non-zero exit codes (1=risk/incompatible, 2=blind_spots only)
  --pex <feed-or-dir>      optional PEX feed (evidence.jsonl or a directory)
  --source-ref <ref>       HCB git ref used in evidence URLs (default: main)
  --help                   show this help

No network, model or clock is used. The report is deterministic for the same
inputs and checked-in data. It never installs or executes plugins.`;
}

function parseArgs(argv) {
  const options = { manifest: null, targetHost: null, format: 'json', out: null, feed: null, exitCode: false, pex: null, sourceRef: process.env.HCB_SOURCE_REF || 'main', help: false };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') { options.help = true; continue; }
    if (arg === '--format') { options.format = argv[++index]; continue; }
    if (arg.startsWith('--format=')) { options.format = arg.slice('--format='.length); continue; }
    if (arg === '--target-host') { options.targetHost = argv[++index]; continue; }
    if (arg.startsWith('--target-host=')) { options.targetHost = arg.slice('--target-host='.length); continue; }
    if (arg === '--out') { options.out = argv[++index]; continue; }
    if (arg.startsWith('--out=')) { options.out = arg.slice('--out='.length); continue; }
    if (arg === '--feed') { options.feed = argv[++index]; continue; }
    if (arg.startsWith('--feed=')) { options.feed = arg.slice('--feed='.length); continue; }
    if (arg === '--exit-code') { options.exitCode = true; continue; }
    if (arg === '--pex') { options.pex = argv[++index]; continue; }
    if (arg.startsWith('--pex=')) { options.pex = arg.slice('--pex='.length); continue; }
    if (arg === '--source-ref') { options.sourceRef = argv[++index]; continue; }
    if (arg.startsWith('--source-ref=')) { options.sourceRef = arg.slice('--source-ref='.length); continue; }
    if (arg.startsWith('--')) throw new Error(`unknown option: ${arg}`);
    if (options.manifest !== null) throw new Error('expected one manifest path');
    options.manifest = arg;
  }
  return options;
}

export async function runReadinessCli(argv, { repoRoot, stdout = process.stdout, stderr = process.stderr } = {}) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    stderr.write(`readiness: ${error.message}\n`);
    return 2;
  }
  if (options.help) {
    stdout.write(`${usage()}\n`);
    return 0;
  }
  if (!options.manifest) {
    stderr.write('readiness: a manifest path is required\n\n');
    stderr.write(`${usage()}\n`);
    return 2;
  }
  if (!['json', 'markdown', 'md'].includes(options.format)) {
    stderr.write(`readiness: unsupported format ${options.format}\n`);
    return 2;
  }
  let manifest;
  try {
    manifest = parseManifest(fs.readFileSync(options.manifest, 'utf8'));
  } catch (error) {
    stderr.write(`readiness: cannot read manifest ${options.manifest}: ${error.message}\n`);
    return 2;
  }
  let data;
  try {
    data = options.feed ? loadReadinessSourcesFromFeed(options.feed) : loadReadinessSources(repoRoot);
  } catch (error) {
    stderr.write(`readiness: cannot read HCB data: ${error.message}\n`);
    return 3;
  }
  const targetHost = options.targetHost || data.runtimeIndex?.latestHost || data.declared.latestHost;
  if (!targetHost) {
    stderr.write('readiness: no target host given and the data has no latest host\n');
    return 3;
  }
  let pex = null;
  if (options.pex) {
    try {
      pex = readPexFeed(options.pex);
    } catch (error) {
      stderr.write(`readiness: cannot read PEX feed ${options.pex}: ${error.message}\n`);
      return 2;
    }
  }
  let report;
  try {
    report = buildReadinessReport({
      data,
      targetHost,
      entries: manifest.entries,
      duplicates: manifest.duplicates,
      totalEntries: manifest.totalEntries,
      pex,
      sourceRef: options.sourceRef
    });
  } catch (error) {
    stderr.write(`readiness: ${error.message}\n`);
    return 2;
  }
  const format = options.format === 'md' ? 'markdown' : options.format;
  const text = format === 'json' ? `${JSON.stringify(report, null, 2)}\n` : formatReadinessMarkdown(report);
  if (options.out) {
    try {
      fs.writeFileSync(path.resolve(options.out), text);
    } catch (error) {
      stderr.write(`readiness: cannot write ${options.out}: ${error.message}\n`);
      return 2;
    }
  }
  stdout.write(text);
  if (options.exitCode) {
    if (report.summary.risk > 0) return 1;
    if (report.summary.unknown > 0) return 2;
  }
  return 0;
}
