#!/usr/bin/env node
/**
 * Zero-dependency reference consumer for the `dsh-hcb` static feed (`feed/v1/`).
 *
 * Suitable for community plugin directories (e.g. `awesome-dsh-plugin` or
 * `dsh-plugin-hub`) and offline CI pipelines: zero SDK lock-in, SHA-256 integrity
 * verification, and strict separation of `evidenceTier` without flattening facts
 * into scores or badges.
 *
 * Usage:
 *   node examples/consume-feed.mjs [local-feed-dir]
 */

import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

async function readFeedArtifact(source, relPath) {
  if (/^https?:\/\//i.test(source)) {
    const res = await fetch(`${source.replace(/\/+$/, '')}/${relPath}`)
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${relPath}`)
    return Buffer.from(await res.arrayBuffer())
  }
  return fs.readFile(path.join(path.resolve(source), relPath))
}

async function main() {
  const source = process.argv[2] ?? path.resolve('feed/v1')
  const indexBytes = await readFeedArtifact(source, 'index.json')
  const index = JSON.parse(indexBytes.toString('utf8'))

  const ndjsonBytes = await readFeedArtifact(source, 'matrix.ndjson')
  const actualSha = `sha256:${crypto.createHash('sha256').update(ndjsonBytes).digest('hex')}`
  const expectedSha = index.artifacts?.['matrix.ndjson']?.sha256

  if (expectedSha && actualSha !== expectedSha) {
    throw new Error(`Feed integrity mismatch: expected ${expectedSha}, got ${actualSha}`)
  }

  const rows = ndjsonBytes
    .toString('utf8')
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line))

  const tiers = {}
  const openDisputes = []
  for (const row of rows) {
    const tier = row.evidenceTier ?? 'unknown'
    tiers[tier] = (tiers[tier] ?? 0) + 1
    if (row.dispute?.status === 'open') {
      openDisputes.push({ package: row.package ?? row.name, issueUrl: row.dispute.issueUrl })
    }
  }

  console.log(
    JSON.stringify(
      {
        latestHost: index.latestHost ?? null,
        totalRows: rows.length,
        evidenceTierCounts: tiers,
        openDisputes,
        sha256Verified: Boolean(expectedSha),
        notice: 'Independent community compatibility facts only — not an official DeepSeek endorsement, score, or security audit.',
      },
      null,
      2,
    ),
  )
}

await main()
