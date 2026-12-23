#!/usr/bin/env node
/**
 * Builds a deterministic v0.7 snapshot manifest combining SHA-256 digests of
 * `feed/v1/index.json`, `feed/v1/matrix.ndjson`, and `cards/v1/index.json`.
 *
 * Strictly neutral, read-only mechanical integrity metadata (no scores/rankings).
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function sha256File(filePath) {
  const bytes = fs.readFileSync(filePath);
  return {
    bytes: bytes.length,
    sha256: `sha256:${crypto.createHash('sha256').update(bytes).digest('hex')}`,
  };
}

export function buildV07SnapshotManifest(rootDir = ROOT) {
  const feedIndexPath = path.join(rootDir, 'feed', 'v1', 'index.json');
  const feedMatrixPath = path.join(rootDir, 'feed', 'v1', 'matrix.ndjson');
  const cardsIndexPath = path.join(rootDir, 'cards', 'v1', 'index.json');

  for (const p of [feedIndexPath, feedMatrixPath, cardsIndexPath]) {
    if (!fs.existsSync(p)) {
      throw new Error(`Missing build artifact: ${p}. Run build:feed and build:cards first.`);
    }
  }

  const feedIndex = JSON.parse(fs.readFileSync(feedIndexPath, 'utf8'));
  const cardsIndex = JSON.parse(fs.readFileSync(cardsIndexPath, 'utf8'));

  const manifest = {
    schema: 'dsh-hcb-snapshot/0.7',
    generatedAt: new Date().toISOString(),
    latestHost: feedIndex.latestHost ?? null,
    packageCount: feedIndex.packageCount ?? feedIndex.count ?? null,
    cardCount: cardsIndex.cardCount ?? cardsIndex.count ?? null,
    disclaimer:
      'Independent neutral community compatibility facts and mechanical metadata only; not an official DeepSeek endorsement, security audit, score, or ranking.',
    artifacts: {
      'feed/v1/index.json': sha256File(feedIndexPath),
      'feed/v1/matrix.ndjson': sha256File(feedMatrixPath),
      'cards/v1/index.json': sha256File(cardsIndexPath),
    },
  };

  const outPath = path.join(rootDir, 'feed', 'v1', 'v07-snapshot-manifest.json');
  fs.writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return { outPath, manifest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const { outPath, manifest } = buildV07SnapshotManifest();
  console.log(`Wrote ${outPath} (latestHost=${manifest.latestHost}, artifacts=${Object.keys(manifest.artifacts).length})`);
}
