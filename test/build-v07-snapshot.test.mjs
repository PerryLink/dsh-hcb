import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildV07SnapshotManifest } from '../scripts/build-v07-snapshot.mjs';

test('buildV07SnapshotManifest emits deterministic SHA-256 digests for feed/v1 and cards/v1', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hcb-v07-snap-'));
  try {
    fs.mkdirSync(path.join(tmp, 'feed', 'v1'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'cards', 'v1'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'feed', 'v1', 'index.json'), JSON.stringify({ latestHost: '0.3.0-rc.4', count: 143 }), 'utf8');
    fs.writeFileSync(path.join(tmp, 'feed', 'v1', 'matrix.ndjson'), '{"name":"dsh-doublecheck"}\n', 'utf8');
    fs.writeFileSync(path.join(tmp, 'cards', 'v1', 'index.json'), JSON.stringify({ latestHost: '0.3.0-rc.4', count: 143 }), 'utf8');

    const { outPath, manifest } = buildV07SnapshotManifest(tmp);
    assert.ok(fs.existsSync(outPath));
    assert.equal(manifest.schema, 'dsh-hcb-snapshot/0.7');
    assert.equal(manifest.latestHost, '0.3.0-rc.4');
    assert.match(manifest.artifacts['feed/v1/index.json'].sha256, /^sha256:[0-9a-f]{64}$/);
    assert.match(manifest.artifacts['cards/v1/index.json'].sha256, /^sha256:[0-9a-f]{64}$/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
