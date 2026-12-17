import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  RUNTIME_INDEX_SCHEMA,
  deriveRowIdentity,
  evidenceDigest,
  importRuntime,
  scanFiles,
  sha256,
  summarizeRuntimeRows,
  verifyRuntime,
  verifyRuntimeMatrix,
  writeRuntimeIndex,
} from './lib/runtime.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Build a complete, self-consistent runtime run directory with 60 core + 1
// control row. It has a pass, a pass-install-dump, a fail and a duplicate
// package name at two resolved versions (to exercise name@version identity).
function makeFixture(root, { host = '0.3.0-rc.2' } = {}) {
  const source = path.join(root, 'run');
  fs.mkdirSync(path.join(source, 'evidence'), { recursive: true });
  const specs = [];
  for (let i = 0; i < 60; i++) {
    if (i === 0) specs.push({ id: 'core-dup-1', name: 'dup-plugin', spec: 'dup-plugin@1.0.0', role: 'core', cls: 'official-connector', version: '1.0.0', status: 'pass' });
    else if (i === 1) specs.push({ id: 'core-node-boot', name: 'core-pkg-1', spec: 'core-pkg-1@1.0.0', role: 'core', cls: 'community', version: '1.0.0', status: 'pass' });
    else if (i === 2) specs.push({ id: 'core-dep-only', name: 'core-pkg-2', spec: 'core-pkg-2@1.0.0', role: 'core', cls: 'community', version: '1.0.0', status: 'pass-install-dump' });
    else if (i === 3) specs.push({ id: 'core-fail', name: 'core-pkg-3', spec: 'core-pkg-3@1.0.0', role: 'core', cls: 'community', version: '1.0.0', status: 'fail' });
    else specs.push({ id: `core-${i}`, name: `core-pkg-${i}`, spec: `core-pkg-${i}@1.0.0`, role: 'core', cls: 'community', version: '1.0.0', status: 'pass' });
  }
  specs.push({ id: 'control-dup-2', name: 'dup-plugin', spec: 'dup-plugin', role: 'control', cls: 'control', version: '1.0.1', status: 'pass', requestedVersion: null });

  const rows = [];
  for (const item of specs) {
    const evidenceDir = path.join(source, 'evidence', item.id);
    fs.mkdirSync(evidenceDir, { recursive: true });
    const installLog = `install ${item.name}@${item.version}\n`;
    fs.writeFileSync(path.join(evidenceDir, 'install.log'), installLog);
    const rowJson = { id: item.id, name: item.name, version: item.version };
    fs.writeFileSync(path.join(evidenceDir, 'row.json'), `${JSON.stringify(rowJson)}\n`);
    const installStatus = item.status === 'fail' ? 'failed' : 'ok';
    const dumpStatus = item.status === 'fail' ? 'skipped' : 'ok';
    const bootStatus = item.status === 'pass' ? 'ok'
      : item.status === 'pass-install-dump' ? 'skipped'
        : 'skipped';
    const evidence = {
      installLog: { file: `evidence/${item.id}/install.log`, sha256: sha256(installLog), bytes: Buffer.byteLength(installLog) },
      rowJson: { file: `evidence/${item.id}/row.json`, sha256: sha256(fs.readFileSync(path.join(evidenceDir, 'row.json'))), bytes: fs.statSync(path.join(evidenceDir, 'row.json')).size },
    };
    rows.push({
      id: item.id,
      role: item.role,
      class: item.cls,
      spec: item.spec,
      name: item.name,
      requestedVersion: 'requestedVersion' in item ? item.requestedVersion : item.version,
      resolved: item.status === 'fail' ? null : { name: item.name, version: item.version },
      install: {
        status: installStatus,
        exitCode: installStatus === 'ok' ? 0 : 1,
        attemptedVersion: item.version,
        durationMs: 10,
      },
      dump: { status: dumpStatus, durationMs: 1 },
      boot: { status: bootStatus, durationMs: 1 },
      status: item.status,
      evidence,
      evidenceDigest: evidenceDigest(evidence),
      errors: item.status === 'fail' ? ['simulated install failure'] : [],
    });
  }
  const bootstrapLog = 'bootstrap ok\n';
  fs.writeFileSync(path.join(source, 'evidence', 'runtime-install.log'), bootstrapLog);
  const summary = summarizeRuntimeRows(rows);
  delete summary.statusCounts;
  const matrix = {
    schema: 'hcb-runtime-matrix/0.3.0-mvp/1',
    task: `HCB ${host} runtime-tested slice`,
    generatedAt: '2026-12-17T00:00:00.000Z',
    runDurationMs: 1234,
    environment: { dshVersion: host, node: process.version },
    runtime: {
      source: 'bootstrap-npm',
      version: host,
      bootstrap: {
        package: '@deepseek-ai/dsh',
        version: host,
        logFile: 'evidence/runtime-install.log',
        logSha256: sha256(bootstrapLog),
      },
    },
    selection: {},
    summary,
    rows,
  };
  const plugins = {
    schema: 'hcb-plugins/0.3.0/2',
    observedAt: '2026-12-17',
    notes: 'fixture',
    plugins: specs.map((item) => ({
      id: item.id,
      spec: item.spec,
      role: item.role,
      class: item.cls,
      allowBuilds: [],
      installArgs: [],
    })),
  };
  fs.writeFileSync(path.join(source, 'matrix.json'), `${JSON.stringify(matrix, null, 2)}\n`);
  fs.writeFileSync(path.join(source, 'plugins.json'), `${JSON.stringify(plugins, null, 2)}\n`);
  return { source, matrix, plugins, rows };
}

function makeDeclaredRepo(root) {
  fs.mkdirSync(path.join(root, 'data'), { recursive: true });
  fs.writeFileSync(path.join(root, 'data', 'matrix.json'), `${JSON.stringify({
    schemaVersion: '0.5',
    latestHost: '0.2.2-rc.3',
    rows: [{ name: 'declared-a' }, { name: 'declared-b' }],
    summary: { evidence: { declared: 0, checked: 1, tested: 0 } },
  }, null, 2)}\n`);
}

test('evidenceDigest is order-independent and sha256 matches the known value', () => {
  const a = { bootLog: { sha256: 'b' }, installLog: { sha256: 'a' } };
  const b = { installLog: { sha256: 'a' }, bootLog: { sha256: 'b' } };
  assert.equal(evidenceDigest(a), evidenceDigest(b));
  assert.notEqual(evidenceDigest(a), evidenceDigest({ installLog: { sha256: 'a' }, bootLog: { sha256: 'c' } }));
  assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('row identity keeps name@version and distinguishes two 1.0.x versions of one package', () => {
  assert.equal(deriveRowIdentity({ name: 'dup-plugin', resolved: { version: '1.0.1' } }), 'dup-plugin@1.0.1');
  assert.equal(deriveRowIdentity({ name: 'dup-plugin', install: { attemptedVersion: '1.0.2' } }), 'dup-plugin@1.0.2');
  assert.equal(deriveRowIdentity({ name: 'dup-plugin', requestedVersion: '1.0.3' }), 'dup-plugin@1.0.3');
  assert.equal(deriveRowIdentity({ name: 'dup-plugin' }), 'dup-plugin');
});

test('a complete run directory verifies with the same invariants as the upstream runner', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hcb-runtime-test-'));
  try {
    const { source } = makeFixture(tmp);
    const result = verifyRuntimeMatrix(source);
    assert.deepEqual(result.problems, []);
    assert.equal(result.ok, true);
    assert.equal(result.host, '0.3.0-rc.2');
    assert.equal(result.summary.total, 61);
    assert.equal(result.summary.core, 60);
    assert.equal(result.summary.control, 1);
    assert.equal(result.summary.statusCounts.pass, 59);
    assert.equal(result.summary.statusCounts['pass-install-dump'], 1);
    assert.equal(result.summary.statusCounts.fail, 1);
    assert.equal(scanFiles(path.join(source, 'evidence')).files, 2 * 61 + 1);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('tampered evidence, summary, status and plugins are rejected', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hcb-runtime-test-'));
  try {
    const { source } = makeFixture(tmp);
    fs.appendFileSync(path.join(source, 'evidence', 'core-dup-1', 'install.log'), 'tampered\n');
    let result = verifyRuntimeMatrix(source);
    assert.equal(result.ok, false);
    assert.match(result.problems.join('\n'), /hash mismatch/);

    const { source: source2 } = makeFixture(path.join(tmp, 'second'));
    const matrixPath = path.join(source2, 'matrix.json');
    const matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
    matrix.summary.passed += 1;
    fs.writeFileSync(matrixPath, `${JSON.stringify(matrix, null, 2)}\n`);
    result = verifyRuntimeMatrix(source2);
    assert.match(result.problems.join('\n'), /summary\.passed mismatch/);

    const { source: source3 } = makeFixture(path.join(tmp, 'third'));
    const matrixPath3 = path.join(source3, 'matrix.json');
    const matrix3 = JSON.parse(fs.readFileSync(matrixPath3, 'utf8'));
    matrix3.rows[0].boot.status = 'failed';
    fs.writeFileSync(matrixPath3, `${JSON.stringify(matrix3, null, 2)}\n`);
    result = verifyRuntimeMatrix(source3);
    assert.match(result.problems.join('\n'), /status=pass but install\/dump\/boot/);

    const { source: source4 } = makeFixture(path.join(tmp, 'fourth'));
    const pluginsPath = path.join(source4, 'plugins.json');
    const plugins = JSON.parse(fs.readFileSync(pluginsPath, 'utf8'));
    plugins.plugins[0].spec = '@scope/other@1.0.0';
    fs.writeFileSync(pluginsPath, `${JSON.stringify(plugins, null, 2)}\n`);
    result = verifyRuntimeMatrix(source4);
    assert.match(result.problems.join('\n'), /plugins\.json spec/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('import copies a run verbatim, records provenance, and builds name@version rows', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hcb-runtime-test-'));
  try {
    const { source } = makeFixture(tmp);
    const repo = path.join(tmp, 'repo');
    makeDeclaredRepo(repo);
    fs.mkdirSync(path.join(repo, 'data', 'runtime'), { recursive: true });
    const result = importRuntime({
      sourceDir: source,
      repoRoot: repo,
      sourceCommit: 'abc123',
      sourceCommand: 'node run.mjs --bootstrap-runtime',
      sourcePath: '.',
    });
    assert.equal(result.version, '0.3.0-rc.2');
    assert.equal(result.rows, 61);
    const hostDir = path.join(repo, 'data', 'runtime', '0.3.0-rc.2');
    assert.equal(
      sha256(fs.readFileSync(path.join(hostDir, 'matrix.json'))),
      sha256(fs.readFileSync(path.join(source, 'matrix.json'))),
    );
    assert.equal(
      sha256(fs.readFileSync(path.join(hostDir, 'evidence', 'core-dup-1', 'install.log'))),
      sha256(fs.readFileSync(path.join(source, 'evidence', 'core-dup-1', 'install.log'))),
    );
    const provenance = JSON.parse(fs.readFileSync(path.join(hostDir, 'provenance.json'), 'utf8'));
    assert.equal(provenance.host, '0.3.0-rc.2');
    assert.equal(provenance.source.commit, 'abc123');
    assert.equal(provenance.rows, 61);
    assert.equal(provenance.evidence.files, 123);
    assert.equal(provenance.files['matrix.json'].bytes, fs.statSync(path.join(hostDir, 'matrix.json')).size);

    const index = JSON.parse(fs.readFileSync(path.join(repo, 'data', 'runtime', 'index.json'), 'utf8'));
    assert.equal(index.schema, RUNTIME_INDEX_SCHEMA);
    assert.equal(index.latestHost, '0.3.0-rc.2');
    assert.equal(index.hosts['0.3.0-rc.2'].rows.length, 61);
    assert.equal(index.hosts['0.3.0-rc.2'].summary.total, 61);
    assert.equal(index.hosts['0.3.0-rc.2'].summary.corePassed, 58);
    assert.equal(index.hosts['0.3.0-rc.2'].rows.find((row) => row.id === 'core-dup-1').identity, 'dup-plugin@1.0.0');
    assert.equal(index.hosts['0.3.0-rc.2'].rows.find((row) => row.id === 'control-dup-2').identity, 'dup-plugin@1.0.1');
    const dupRows = index.hosts['0.3.0-rc.2'].rows.filter((row) => row.name === 'dup-plugin');
    assert.deepEqual(dupRows.map((row) => row.version).sort(), ['1.0.0', '1.0.1']);
    assert.equal(index.summary.rows, 61);
    assert.equal(index.declaredMatrix.rows, 2);
    assert.equal(index.declaredMatrix.latestHost, '0.2.2-rc.3');
    assert.equal(index.declaredMatrix.evidence.tested, 0);

    const verified = verifyRuntime(repo);
    assert.deepEqual(verified.problems, []);
    assert.equal(verified.ok, true);

    // A second import without --force must not touch the existing data.
    assert.throws(() => importRuntime({ sourceDir: source, repoRoot: repo }), /already exists/);
    // --dry-run writes nothing.
    const dry = importRuntime({ sourceDir: source, repoRoot: repo, force: true, dryRun: true });
    assert.equal(dry.dryRun, true);
    // --force replaces it.
    const replaced = importRuntime({ sourceDir: source, repoRoot: repo, force: true });
    assert.equal(replaced.rows, 61);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('verifyRuntime detects a stale index and tampered evidence after import', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hcb-runtime-test-'));
  try {
    const { source } = makeFixture(tmp);
    const repo = path.join(tmp, 'repo');
    makeDeclaredRepo(repo);
    importRuntime({ sourceDir: source, repoRoot: repo });
    const indexPath = path.join(repo, 'data', 'runtime', 'index.json');
    const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    index.hosts['0.3.0-rc.2'].summary.passed = 999;
    fs.writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`);
    let result = verifyRuntime(repo);
    assert.equal(result.ok, false);
    assert.match(result.problems.join('\n'), /index\.hosts\.0\.3\.0-rc\.2 is stale/);

    writeRuntimeIndex(repo);
    assert.equal(verifyRuntime(repo).ok, true);
    const evidencePath = path.join(repo, 'data', 'runtime', '0.3.0-rc.2', 'evidence', 'core-dup-1', 'row.json');
    fs.appendFileSync(evidencePath, 'tampered\n');
    result = verifyRuntime(repo);
    assert.equal(result.ok, false);
    assert.match(result.problems.join('\n'), /hash mismatch/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('checked-in runtime data verifies for rc.2 and rc.3', () => {
  const result = verifyRuntime(REPO);
  assert.deepEqual(result.problems, []);
  assert.equal(result.ok, true);
  const index = result.index;
  assert.equal(index.latestHost, '0.3.0-rc.3');
  assert.deepEqual(Object.keys(index.hosts), ['0.3.0-rc.3', '0.3.0-rc.2']);
  assert.equal(index.hosts['0.3.0-rc.2'].summary.total, 83);
  assert.equal(index.hosts['0.3.0-rc.2'].evidence.files, 567);
  assert.equal(index.hosts['0.3.0-rc.3'].summary.total, 83);
  assert.equal(index.hosts['0.3.0-rc.3'].summary.passed, 75);
  assert.equal(index.hosts['0.3.0-rc.3'].summary.failed, 6);
  assert.equal(index.hosts['0.3.0-rc.3'].evidence.files, 564);
  assert.equal(index.summary.rows, 166);
  assert.equal(index.summary.statusCounts.pass, 151);
  assert.equal(index.summary.statusCounts.fail, 11);
  assert.equal(index.declaredMatrix.rows, 143);
  assert.equal(index.declaredMatrix.latestHost, '0.2.2-rc.3');
  assert.equal(index.declaredMatrix.runtimeOverlap.namesInDeclaredMatrix, 7);
  assert.equal(index.declaredMatrix.runtimeOverlap.sameNameAndVersionRows, 0);
});
