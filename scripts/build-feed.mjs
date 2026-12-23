#!/usr/bin/env node
// Build zero-backend static read-only feed/v1/ artifacts from data/matrix.json.
// Usage: node scripts/build-feed.mjs [--out feed/v1]
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DISCLAIMER =
  'Independent community read-only facts. Not affiliated with DeepSeek. Not a security audit, certification, score, or ranking.';

function parseArgs(argv) {
  let outDir = path.join(REPO, 'feed', 'v1');
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out' && argv[i + 1]) {
      outDir = path.resolve(REPO, argv[++i]);
    }
  }
  return { outDir };
}

function sha256(content) {
  return 'sha256:' + crypto.createHash('sha256').update(content).digest('hex');
}

function encodePackageDir(name) {
  return name.replace(/^@/, '_at_').replace(/\//g, '__');
}

function toPurl(name, version) {
  if (name.startsWith('@')) {
    const [scope, pkg] = name.split('/');
    return `pkg:npm/${encodeURIComponent(scope)}/${pkg}@${version}`;
  }
  return `pkg:npm/${name}@${version}`;
}

function inferEvidenceTier(row) {
  if (row.evidenceTier) return row.evidenceTier;
  const src = row.evidence?.source;
  if (src === 'tested') return 'ci_verified';
  if (src === 'checked') return 'static_only';
  return 'declared_only';
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function buildFeed({ repoRoot = REPO, outDir = path.join(REPO, 'feed', 'v1') } = {}) {
  const matrixPath = path.join(repoRoot, 'data', 'matrix.json');
  const hostsPath = path.join(repoRoot, 'data', 'hosts.json');
  const runtimeIndexPath = path.join(repoRoot, 'data', 'runtime', 'index.json');

  const matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
  const hosts = readJsonIfExists(hostsPath);
  const runtimeIndex = readJsonIfExists(runtimeIndexPath);

  const packagesDir = path.join(outDir, 'packages');
  fs.mkdirSync(packagesDir, { recursive: true });

  const ndjsonLines = [];
  const packageIndex = [];

  for (const row of matrix.rows) {
    const purl = row.purl || toPurl(row.name, row.version);
    const evidenceTier = inferEvidenceTier(row);
    const record = {
      schema: 'hcb-feed-package/1',
      disclaimer: DISCLAIMER,
      generatedAt: matrix.generatedAt,
      latestHost: matrix.latestHost,
      purl,
      name: row.name,
      version: row.version,
      tarballSha256: row.tarballSha256 ?? null,
      declaredRange: row.declaredRange ?? null,
      rangeValid: Boolean(row.rangeValid),
      capabilities: row.capabilities || [],
      hosts: row.hosts || {},
      standards: row.standards,
      evidence: row.evidence,
      evidenceTier,
      observed: row.observed ?? null,
      dispute: row.dispute ?? { status: 'none', issueUrl: null },
      attestationRef: row.attestationRef ?? null,
      risk: row.risk,
      gate: row.gate,
    };

    const pkgRelDir = path.posix.join('packages', encodePackageDir(row.name));
    const pkgFileRel = path.posix.join(pkgRelDir, `${row.version}.json`);
    const pkgAbsDir = path.join(outDir, pkgRelDir);
    fs.mkdirSync(pkgAbsDir, { recursive: true });

    const serialized = JSON.stringify(record, null, 2) + '\n';
    fs.writeFileSync(path.join(outDir, pkgFileRel), serialized, 'utf8');

    ndjsonLines.push(JSON.stringify(record));
    packageIndex.push({
      name: row.name,
      version: row.version,
      purl,
      evidenceTier,
      gate: row.gate?.decision ?? 'unknown',
      path: pkgFileRel,
      sha256: sha256(serialized),
    });
  }

  const ndjsonContent = ndjsonLines.join('\n') + (ndjsonLines.length ? '\n' : '');
  const ndjsonPath = path.join(outDir, 'matrix.ndjson');
  fs.writeFileSync(ndjsonPath, ndjsonContent, 'utf8');

  const indexObj = {
    schema: 'hcb-feed-index/1',
    disclaimer: DISCLAIMER,
    sourceSchemaVersion: matrix.schemaVersion,
    generatedAt: matrix.generatedAt,
    latestHost: matrix.latestHost,
    anchorHosts: Array.isArray(hosts?.releases)
      ? hosts.releases.slice(0, 4).map((r) => r.version || r.tag)
      : [matrix.latestHost],
    runtimeTestedHosts: Array.isArray(runtimeIndex?.hosts)
      ? runtimeIndex.hosts.map((h) => h.host || h)
      : [],
    counts: {
      packages: packageIndex.length,
      evidence: matrix.summary?.evidence ?? null,
      gate: matrix.summary?.gate ?? null,
    },
    artifacts: {
      'matrix.ndjson': {
        sha256: sha256(ndjsonContent),
        bytes: Buffer.byteLength(ndjsonContent, 'utf8'),
      },
    },
    packages: packageIndex,
  };

  const indexContent = JSON.stringify(indexObj, null, 2) + '\n';
  fs.writeFileSync(path.join(outDir, 'index.json'), indexContent, 'utf8');

  return {
    outDir,
    packageCount: packageIndex.length,
    indexSha256: sha256(indexContent),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { outDir } = parseArgs(process.argv.slice(2));
  const result = buildFeed({ outDir });
  console.log(
    `Built static feed in ${path.relative(REPO, result.outDir)} (${result.packageCount} packages, index=${result.indexSha256})`
  );
}
