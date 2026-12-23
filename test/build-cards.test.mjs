import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildCards, CARDS_DISCLAIMER } from '../scripts/build-cards.mjs';

test('buildCards generates isolated A2A v1.0 untrusted discovery cards without scores or instructions', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-hcb-cards-'));
  try {
    const result = buildCards({ outDir: tmpDir });
    assert.ok(result.cardCount > 0, 'expected at least 1 card');

    const indexPath = path.join(tmpDir, 'index.json');
    const ndjsonPath = path.join(tmpDir, 'cards.ndjson');
    assert.ok(fs.existsSync(indexPath), 'cards/v1/index.json missing');
    assert.ok(fs.existsSync(ndjsonPath), 'cards/v1/cards.ndjson missing');

    const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    assert.equal(index.schema, 'hcb-agent-cards-index/1');
    assert.equal(index.a2aVersion, '1.0');
    assert.equal(index.untrustedDiscoveryMetadata, true);
    assert.equal(index.containsExecutableInstructions, false);
    assert.equal(index.disclaimer, CARDS_DISCLAIMER);
    assert.equal(index.cards.length, result.cardCount);

    const ndjsonContent = fs.readFileSync(ndjsonPath, 'utf8');
    const actualNdjsonSha = 'sha256:' + crypto.createHash('sha256').update(ndjsonContent).digest('hex');
    assert.equal(index.artifacts['cards.ndjson'].sha256, actualNdjsonSha);

    const first = index.cards[0];
    const cardFile = path.join(tmpDir, first.path);
    assert.ok(fs.existsSync(cardFile), `card file missing: ${first.path}`);
    const cardRaw = fs.readFileSync(cardFile, 'utf8');
    const actualCardSha = 'sha256:' + crypto.createHash('sha256').update(cardRaw).digest('hex');
    assert.equal(first.sha256, actualCardSha);

    const card = JSON.parse(cardRaw);
    assert.equal(card.schema, 'hcb-agent-card/1');
    assert.equal(card.a2aVersion, '1.0');
    assert.equal(card.untrustedDiscoveryMetadata, true);
    assert.equal(card.containsExecutableInstructions, false);
    assert.match(card.feedRef, /^feed\/v1\/packages\/.+\.json$/);
    assert.equal('score' in card, false, 'cards must never include subjective scores');
    assert.equal('rank' in card, false, 'cards must never include rankings');
    assert.equal('prompt' in card, false, 'cards must never embed prompts');
    assert.equal('instructions' in card, false, 'cards must never embed instructions');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
