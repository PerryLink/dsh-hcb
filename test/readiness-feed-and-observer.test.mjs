import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runReadinessCli } from '../scripts/lib/readiness.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('readiness CLI runs offline against feed/v1 with triage and --exit-code', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcb-readiness-test-'));
  try {
    // Ensure a fresh feed exists in tmpDir
    const feedOut = path.join(tmpDir, 'feed-v1');
    execFileSync(process.execPath, [path.join(REPO, 'scripts', 'build-feed.mjs'), '--out', feedOut], {
      cwd: REPO,
      stdio: 'pipe',
    });

    // Manifest with one unknown plugin so --exit-code returns 2 (blind_spots)
    const manifestPath = path.join(tmpDir, 'plugins.txt');
    fs.writeFileSync(manifestPath, 'nonexistent-community-plugin@1.0.0\n', 'utf8');

    let stdoutText = '';
    let stderrText = '';
    const code = await runReadinessCli(
      [manifestPath, '--feed', feedOut, '--target-host', '0.3.0-rc.4', '--exit-code'],
      {
        repoRoot: REPO,
        stdout: { write: (s) => { stdoutText += s; } },
        stderr: { write: (s) => { stderrText += s; } },
      },
    );

    assert.equal(stderrText, '');
    assert.equal(code, 2);
    const report = JSON.parse(stdoutText);
    assert.ok(report.triage);
    assert.deepEqual(report.triage.blind_spots, ['nonexistent-community-plugin@1.0.0']);
    assert.ok(Array.isArray(report.triage.incompatible));
    assert.ok(Array.isArray(report.triage.capability_drift));
    assert.ok(Array.isArray(report.triage.reproduce_commands));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('observe-package.mjs reports purely mechanical facts on a synthetic package', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcb-observer-test-'));
  try {
    fs.writeFileSync(
      path.join(tmpDir, 'package.json'),
      JSON.stringify({ name: 'mock-pkg', version: '1.0.0', scripts: { postinstall: 'echo hi' } }),
      'utf8',
    );
    fs.mkdirSync(path.join(tmpDir, 'src'));
    fs.writeFileSync(
      path.join(tmpDir, 'src', 'index.js'),
      "import fs from 'node:fs';\nimport { execFile } from 'node:child_process';\n",
      'utf8',
    );

    const out = execFileSync(process.execPath, [path.join(REPO, 'scripts', 'observe-package.mjs'), tmpDir], {
      cwd: REPO,
      encoding: 'utf8',
    });
    const parsed = JSON.parse(out);
    assert.equal(parsed.hasPostinstall, true);
    assert.deepEqual(parsed.staticImports, ['node:child_process', 'node:fs']);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
