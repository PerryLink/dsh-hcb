import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  READINESS_SCHEMA,
  parseManifest,
  loadReadinessSources,
  buildReadinessReport,
  formatReadinessMarkdown,
  readPexFeed
} from './lib/readiness.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(REPO, 'scripts', 'hcb-cli.mjs');
const data = loadReadinessSources(REPO);

function reportFor(specs, targetHost, options = {}) {
  const manifest = parseManifest(JSON.stringify(specs));
  return buildReadinessReport({
    data,
    targetHost,
    entries: manifest.entries,
    duplicates: manifest.duplicates,
    totalEntries: manifest.totalEntries,
    sourceRef: 'testref',
    ...options
  });
}

const bySpec = (report) => Object.fromEntries(report.plugins.map((plugin) => [plugin.spec, plugin]));
const codes = (plugin) => plugin.reasons.map((item) => item.code);

test('manifest parser accepts text, JSON lists, plugins and dependencies', () => {
  const text = parseManifest('# profile plugin list\ndsh-auto-review@0.15.6\n@deepseek-ai/dsh-feishu@0.3.0-rc.3, dsh-remote@1.6.10\n');
  assert.deepEqual(text.entries.map((entry) => entry.spec), [
    'dsh-auto-review@0.15.6',
    '@deepseek-ai/dsh-feishu@0.3.0-rc.3',
    'dsh-remote@1.6.10'
  ]);

  const list = parseManifest(JSON.stringify(['dsh-hcb@0.14.0', 'dsh-hcb@0.14.0', 'dsh-memento@0.5.35']));
  assert.deepEqual(list.entries.map((entry) => entry.spec), ['dsh-hcb@0.14.0', 'dsh-memento@0.5.35']);
  assert.deepEqual(list.duplicates, ['dsh-hcb@0.14.0']);
  assert.equal(list.totalEntries, 3);

  const plugins = parseManifest(JSON.stringify({ plugins: [{ name: 'dsh-hcb', version: '0.14.0' }, 'dsh-score@0.2.32'] }));
  assert.deepEqual(plugins.entries.map((entry) => entry.spec), ['dsh-hcb@0.14.0', 'dsh-score@0.2.32']);

  const deps = parseManifest(JSON.stringify({ dependencies: { 'dsh-hcb': '0.14.0', '@deepseek-ai/dsh-feishu': '0.3.0-rc.3' } }));
  assert.deepEqual(deps.entries.map((entry) => entry.spec), ['dsh-hcb@0.14.0', '@deepseek-ai/dsh-feishu@0.3.0-rc.3']);
  assert.throws(() => parseManifest('dsh-hcb'), /name@version/);
  assert.throws(() => parseManifest('dsh-hcb@latest'), /exact semver/);
  assert.throws(() => parseManifest(JSON.stringify({ plugins: ['dsh-hcb@0.14.0', 7] })), /manifest entry/);
  assert.throws(() => parseManifest(''), /empty/);
});

test('checked-in data and runtime provenance hashes are consistent', () => {
  assert.equal(data.declared.rows.length, 143);
  assert.equal(data.runtimeIndex.latestHost, '0.3.0-rc.3');
  assert.deepEqual(Object.keys(data.runtimeHosts).sort(), ['0.3.0-rc.2', '0.3.0-rc.3']);
  const declaredBytes = fs.readFileSync(path.join(REPO, 'data', 'matrix.json'));
  assert.equal(data.declaredSha256, crypto.createHash('sha256').update(declaredBytes).digest('hex'));
  for (const host of Object.keys(data.runtimeHosts)) {
    const hostData = data.runtimeHosts[host];
    assert.equal(hostData.matrixSha256, hostData.provenance.files['matrix.json'].sha256);
    assert.equal(hostData.environment.platform, 'linux');
  }
  const report = reportFor(['dsh-auto-review@0.15.6'], '0.3.0-rc.3');
  assert.equal(report.sources.hcb.runtime.hosts['0.3.0-rc.3'].sha256, data.runtimeHosts['0.3.0-rc.3'].matrixSha256);
  assert.equal(report.sources.hcb.ref, 'testref');
  assert.equal(report.sources.hcb.declared.latestHost, '0.2.2-rc.3');
  assert.equal(report.sources.pex, undefined);
});

test('runtime rows drive ready/risk/unknown for 0.3.0-rc.3', () => {
  const report = reportFor(
    [
      'dsh-auto-review@0.15.6',
      'dsh-remote@1.6.10',
      'dsh-plugin-catalog@2026.1215.35449',
      'dsh-plugin-upgrader@1.8.1',
      'missing-package@1.0.0'
    ],
    '0.3.0-rc.3'
  );
  const plugins = bySpec(report);
  assert.equal(plugins['dsh-auto-review@0.15.6'].status, 'ready');
  assert.equal(plugins['dsh-auto-review@0.15.6'].evidenceLevel, 'runtime');
  assert.ok(codes(plugins['dsh-auto-review@0.15.6']).includes('runtime-pass'));

  assert.equal(plugins['dsh-remote@1.6.10'].status, 'risk');
  assert.ok(codes(plugins['dsh-remote@1.6.10']).includes('runtime-fail'));
  assert.match(plugins['dsh-remote@1.6.10'].reasons.find((item) => item.code === 'runtime-fail').message, /incompatible with dsh 0\.3\.0-rc\.3/);
  const failRef = plugins['dsh-remote@1.6.10'].evidence.find((item) => item.source === 'hcb-runtime');
  assert.equal(failRef.row.status, 'fail');
  assert.equal(failRef.row.failure.stage, 'install');

  assert.equal(plugins['dsh-plugin-catalog@2026.1215.35449'].status, 'ready');
  assert.ok(codes(plugins['dsh-plugin-catalog@2026.1215.35449']).includes('runtime-pass-install-dump'));

  assert.equal(plugins['dsh-plugin-upgrader@1.8.1'].status, 'risk');
  assert.equal(plugins['dsh-plugin-upgrader@1.8.1'].evidenceLevel, 'declared');
  assert.ok(codes(plugins['dsh-plugin-upgrader@1.8.1']).includes('declared-range-excludes-target'));

  assert.equal(plugins['missing-package@1.0.0'].status, 'unknown');
  assert.equal(plugins['missing-package@1.0.0'].evidenceLevel, 'none');
  assert.ok(codes(plugins['missing-package@1.0.0']).includes('runtime-no-exact-row'));
  assert.ok(codes(plugins['missing-package@1.0.0']).includes('declared-not-covered'));

  assert.deepEqual(report.summary, {
    plugins: 5,
    ready: 2,
    risk: 2,
    unknown: 1,
    runtimeEvidence: 3,
    declaredEvidence: 1,
    pexEvidence: 0,
    noHcbEvidence: 1
  });
  assert.equal(report.schema, READINESS_SCHEMA);
  assert.equal(report.targetHost, '0.3.0-rc.3');
});

test('the same name@version can pass on rc.2 and fail on rc.3', () => {
  const rc2 = reportFor(['dsh-remote@1.6.10'], '0.3.0-rc.2');
  assert.equal(rc2.plugins[0].status, 'ready');
  assert.ok(codes(rc2.plugins[0]).includes('runtime-pass'));
  const rc3 = reportFor(['dsh-remote@1.6.10'], '0.3.0-rc.3');
  assert.equal(rc3.plugins[0].status, 'risk');
  assert.ok(codes(rc3.plugins[0]).includes('runtime-fail'));
});

test('declared matrix evidence is used only for exact name@version and reviewed hosts', () => {
  const latest = reportFor(['dsh-auto-review@0.15.3', 'dsh-plugin-guide@0.5.9'], '0.2.2-rc.3');
  for (const plugin of latest.plugins) {
    assert.equal(plugin.status, 'ready');
    assert.equal(plugin.evidenceLevel, 'declared');
    assert.ok(codes(plugin).includes('declared-compatible'));
    assert.ok(codes(plugin).includes('runtime-host-not-covered'));
  }
  const incompatible = reportFor(['dsh-plugin-guide@0.5.9'], '0.2.1-rc.5');
  assert.equal(incompatible.plugins[0].status, 'risk');
  assert.ok(codes(incompatible.plugins[0]).includes('declared-incompatible'));

  const otherVersion = reportFor(['dsh-auto-review@0.15.6'], '0.2.2-rc.3');
  assert.ok(codes(otherVersion.plugins[0]).includes('declared-other-version'));
  // A different matrix version is not inferred as compatible.
  assert.notEqual(otherVersion.plugins[0].status, 'ready');
  assert.equal(otherVersion.plugins[0].evidenceLevel, 'none');
});

test('a target host without runtime data still reports unknown/missing evidence', () => {
  const report = reportFor(['dsh-auto-review@0.15.6', 'dsh-plugin-upgrader@1.8.1'], '9.9.9');
  const plugins = bySpec(report);
  assert.equal(plugins['dsh-auto-review@0.15.6'].status, 'unknown');
  assert.ok(codes(plugins['dsh-auto-review@0.15.6']).includes('runtime-host-not-covered'));
  assert.equal(plugins['dsh-plugin-upgrader@1.8.1'].status, 'risk');
  assert.ok(codes(plugins['dsh-plugin-upgrader@1.8.1']).includes('declared-range-excludes-target'));
  assert.equal(report.sources.hcb.runtime.targetHostCovered, false);
  assert.equal(report.sources.hcb.declared.targetHostReviewed, false);
});

test('optional PEX records add references and lifecycle risk without re-validating hashes', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcb-pex-'));
  const records = [
    {
      id: 'pex:dsh-auto-review@0.15.6',
      subject: { name: 'dsh-auto-review', version: '0.15.6' },
      record_hash: 'sha256:' + 'a'.repeat(64),
      yank: { status: 'deprecated', source: 'npm', reason: 'superseded for this test' },
      review: { status: 'unreviewed' },
      advisories: []
    },
    {
      id: 'pex:missing-package@1.0.0',
      subject: { name: 'missing-package', version: '1.0.0' },
      record_hash: 'sha256:' + 'b'.repeat(64),
      yank: { status: 'active', source: 'npm' },
      review: { status: 'unreviewed' }
    }
  ];
  fs.writeFileSync(path.join(dir, 'evidence.jsonl'), records.map((record) => JSON.stringify(record)).join('\n') + '\n');
  const pex = readPexFeed(dir);
  assert.equal(pex.records.length, 2);

  const report = reportFor(['dsh-auto-review@0.15.6', 'missing-package@1.0.0'], '0.3.0-rc.3', { pex });
  const plugins = bySpec(report);
  assert.equal(plugins['dsh-auto-review@0.15.6'].status, 'risk');
  assert.ok(codes(plugins['dsh-auto-review@0.15.6']).includes('pex-deprecated'));
  const pexRef = plugins['dsh-auto-review@0.15.6'].evidence.find((item) => item.source === 'pex');
  assert.equal(pexRef.record.id, 'pex:dsh-auto-review@0.15.6');
  assert.equal(pexRef.record.record_hash, 'sha256:' + 'a'.repeat(64));

  // A PEX record alone is not HCB compatibility evidence.
  assert.equal(plugins['missing-package@1.0.0'].status, 'unknown');
  assert.equal(plugins['missing-package@1.0.0'].evidenceLevel, 'pex');
  assert.ok(codes(plugins['missing-package@1.0.0']).includes('pex-record-active'));
  assert.equal(report.sources.pex.records, 2);
  assert.equal(report.summary.pexEvidence, 1);
});

test('reports are deterministic and Markdown renders the same data', () => {
  const first = reportFor(['dsh-auto-review@0.15.6', 'dsh-remote@1.6.10'], '0.3.0-rc.3');
  const second = reportFor(['dsh-auto-review@0.15.6', 'dsh-remote@1.6.10'], '0.3.0-rc.3');
  assert.deepEqual(first, second);
  assert.equal(formatReadinessMarkdown(first), formatReadinessMarkdown(second));
  const markdown = formatReadinessMarkdown(first);
  assert.match(markdown, /^# HCB upgrade readiness — DSH 0\.3\.0-rc\.3/);
  assert.match(markdown, /\| Plugin \| Status \| Evidence level \| Reasons \|/);
  assert.match(markdown, /## Evidence references/);
  assert.match(markdown, /not a safety certification/);
  assert.match(markdown, /testref/);
});

test('the CLI emits JSON/Markdown, writes --out and rejects invalid input', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcb-cli-'));
  const manifest = path.join(dir, 'plugins.json');
  fs.writeFileSync(manifest, JSON.stringify({ plugins: ['dsh-auto-review@0.15.6', 'dsh-remote@1.6.10'] }));
  const jsonRun = spawnSync(
    process.execPath,
    [CLI, 'readiness', manifest, '--target-host', '0.3.0-rc.3', '--format', 'json', '--source-ref', 'testref'],
    { encoding: 'utf8' }
  );
  assert.equal(jsonRun.status, 0, jsonRun.stderr);
  const parsed = JSON.parse(jsonRun.stdout);
  assert.equal(parsed.schema, READINESS_SCHEMA);
  assert.equal(parsed.plugins.length, 2);
  const outFile = path.join(dir, 'report.json');
  const outRun = spawnSync(
    process.execPath,
    [CLI, 'readiness', manifest, '--target-host', '0.3.0-rc.3', '--out', outFile, '--source-ref', 'testref'],
    { encoding: 'utf8' }
  );
  assert.equal(outRun.status, 0, outRun.stderr);
  assert.equal(fs.readFileSync(outFile, 'utf8'), outRun.stdout);

  const markdownRun = spawnSync(
    process.execPath,
    [CLI, 'readiness', manifest, '--target-host', '0.3.0-rc.3', '--format', 'markdown', '--source-ref', 'testref'],
    { encoding: 'utf8' }
  );
  assert.equal(markdownRun.status, 0, markdownRun.stderr);
  assert.match(markdownRun.stdout, /^# HCB upgrade readiness/);

  const missing = spawnSync(process.execPath, [CLI, 'readiness'], { encoding: 'utf8' });
  assert.equal(missing.status, 2);
  const invalidHost = spawnSync(
    process.execPath,
    [CLI, 'readiness', manifest, '--target-host', 'latest'],
    { encoding: 'utf8' }
  );
  assert.equal(invalidHost.status, 2);
  assert.match(invalidHost.stderr, /target host must be an exact semver version/);
  const badSpec = path.join(dir, 'bad.json');
  fs.writeFileSync(badSpec, JSON.stringify(['dsh-hcb@latest']));
  const bad = spawnSync(process.execPath, [CLI, 'readiness', badSpec, '--target-host', '0.3.0-rc.3'], { encoding: 'utf8' });
  assert.equal(bad.status, 2);
});
