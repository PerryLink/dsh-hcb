import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildFeed } from '../scripts/build-feed.mjs';

test('buildFeed generates static read-only feed/v1 with valid SHA-256 and disclaimer', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-hcb-feed-'));
  try {
    const result = buildFeed({ outDir: tmpDir });
    assert.ok(result.packageCount > 0, 'expected at least 1 package in feed');

    const indexPath = path.join(tmpDir, 'index.json');
    const ndjsonPath = path.join(tmpDir, 'matrix.ndjson');
    assert.ok(fs.existsSync(indexPath), 'index.json missing');
    assert.ok(fs.existsSync(ndjsonPath), 'matrix.ndjson missing');

    const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    assert.equal(index.schema, 'hcb-feed-index/1');
    assert.match(index.disclaimer, /Not affiliated with DeepSeek/);
    assert.equal(index.packages.length, result.packageCount);

    const ndjsonContent = fs.readFileSync(ndjsonPath, 'utf8');
    const actualNdjsonSha = 'sha256:' + crypto.createHash('sha256').update(ndjsonContent).digest('hex');
    assert.equal(index.artifacts['matrix.ndjson'].sha256, actualNdjsonSha);

    const first = index.packages[0];
    assert.match(first.purl, /^pkg:npm\/.+@.+$/);
    const pkgFile = path.join(tmpDir, first.path);
    assert.ok(fs.existsSync(pkgFile), `package snapshot missing: ${first.path}`);
    const pkgSha = 'sha256:' + crypto.createHash('sha256').update(fs.readFileSync(pkgFile)).digest('hex');
    assert.equal(first.sha256, pkgSha);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
