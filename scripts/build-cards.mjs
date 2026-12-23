#!/usr/bin/env node
// Build isolated, read-only, A2A v1.0-compatible mechanical discovery cards in cards/v1/.
// Physically separated from feed/v1/; contains ZERO prompts, ZERO executable instructions,
// ZERO scores/rankings, and ZERO security certifications.
// Usage: node scripts/build-cards.mjs [--out cards/v1] [--repos-dir <path-to-local-repos>]
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { observePackageDir } from './observe-package.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CARDS_DISCLAIMER =
  'Independent community read-only discovery metadata (A2A v1.0 mechanical mapping). Untrusted data only; not executable instructions, not affiliated with DeepSeek, and not a security audit, certification, score, or ranking.';

function parseArgs(argv) {
  let outDir = path.join(REPO, 'cards', 'v1');
  let reposDir = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out' && argv[i + 1]) {
      outDir = path.resolve(REPO, argv[++i]);
    } else if (argv[i] === '--repos-dir' && argv[i + 1]) {
      reposDir = path.resolve(REPO, argv[++i]);
    }
  }
  return { outDir, reposDir };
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

function sanitizeOneLine(text) {
  if (typeof text !== 'string') return null;
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  return cleaned.length <= 280 ? cleaned : cleaned.slice(0, 277) + '...';
}

function readLocalPackageMetadata(reposDir, pkgName) {
  if (!reposDir) return null;
  const bareName = pkgName.startsWith('@') ? pkgName.split('/')[1] : pkgName;
  const candidateDir = path.join(reposDir, bareName);
  const pkgJsonPath = path.join(candidateDir, 'package.json');
  if (!fs.existsSync(pkgJsonPath)) return null;
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    const compatum = pkg.dsh?.compatum || null;
    const tools = Array.isArray(pkg.dsh?.tools)
      ? pkg.dsh.tools
      : Array.isArray(compatum?.tools)
        ? compatum.tools
        : null;
    let toolCount = null;
    let estimatedToolSchemaTokens = null;
    if (tools) {
      toolCount = tools.length;
      const rawChars = JSON.stringify(tools).length;
      estimatedToolSchemaTokens = Math.ceil(rawChars / 4);
    }
    const observed = observePackageDir(candidateDir);
    return {
      summaryOneLine: sanitizeOneLine(pkg.description),
      toolCount,
      estimatedToolSchemaTokens,
      observed,
    };
  } catch {
    return null;
  }
}

export function buildCards({
  repoRoot = REPO,
  outDir = path.join(REPO, 'cards', 'v1'),
  reposDir = null,
} = {}) {
  const matrixPath = path.join(repoRoot, 'data', 'matrix.json');
  const matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));

  const packagesDir = path.join(outDir, 'packages');
  fs.mkdirSync(packagesDir, { recursive: true });

  const ndjsonLines = [];
  const cardIndex = [];

  for (const row of matrix.rows) {
    const purl = row.purl || toPurl(row.name, row.version);
    const evidenceTier = inferEvidenceTier(row);
    const localMeta = readLocalPackageMetadata(reposDir, row.name);

    const compatibleHosts = Object.entries(row.hosts || {})
      .filter(([, status]) => status === 'compatible' || status?.compat === 'compatible')
      .map(([host]) => host)
      .sort();

    let observedFacts;
    if (row.observed && typeof row.observed === 'object') {
      observedFacts = {
        hasPostinstall:
          typeof row.observed.hasPostinstall === 'boolean' ? row.observed.hasPostinstall : null,
        staticImports: Array.isArray(row.observed.staticImports)
          ? [...row.observed.staticImports].sort()
          : [],
        source: 'matrix-observed',
      };
    } else if (localMeta?.observed) {
      observedFacts = {
        hasPostinstall: localMeta.observed.hasPostinstall,
        staticImports: localMeta.observed.staticImports,
        source: 'local-static-observer',
      };
    } else {
      observedFacts = {
        hasPostinstall: null,
        staticImports: [],
        source: 'not-run',
      };
    }

    const pkgRelDir = path.posix.join('packages', encodePackageDir(row.name));
    const cardFileRel = path.posix.join(pkgRelDir, `${row.version}.json`);
    const feedRef = path.posix.join('feed', 'v1', cardFileRel);

    const card = {
      schema: 'hcb-agent-card/1',
      a2aVersion: '1.0',
      untrustedDiscoveryMetadata: true,
      containsExecutableInstructions: false,
      disclaimer: CARDS_DISCLAIMER,
      generatedAt: matrix.generatedAt,
      purl,
      name: row.name,
      version: row.version,
      summaryOneLine: localMeta?.summaryOneLine ?? sanitizeOneLine(row.description ?? null),
      capabilities: {
        streaming: false,
        pushNotifications: false,
        declaredCapabilities: Array.isArray(row.capabilities) ? [...row.capabilities].sort() : [],
      },
      ioModes: {
        defaultInputModes: ['text/plain', 'application/json'],
        defaultOutputModes: ['text/plain', 'application/json'],
      },
      toolSurface: {
        toolCount: localMeta?.toolCount ?? null,
        estimatedToolSchemaTokens: localMeta?.estimatedToolSchemaTokens ?? null,
        estimationMethod:
          localMeta && localMeta.toolCount !== null
            ? 'compatum-or-manifest'
            : 'matrix-only-unavailable',
      },
      declaredRuntime: {
        latestHost: matrix.latestHost,
        enginesDsh: row.declaredRange ?? null,
        rangeValid: Boolean(row.rangeValid),
        compatibleHosts,
      },
      observedFacts,
      evidenceTier,
      dispute: row.dispute ?? { status: 'none', issueUrl: null },
      feedRef,
    };

    const cardAbsDir = path.join(outDir, pkgRelDir);
    fs.mkdirSync(cardAbsDir, { recursive: true });
    const serialized = JSON.stringify(card, null, 2) + '\n';
    fs.writeFileSync(path.join(outDir, cardFileRel), serialized, 'utf8');

    ndjsonLines.push(JSON.stringify(card));
    cardIndex.push({
      name: row.name,
      version: row.version,
      purl,
      evidenceTier,
      path: cardFileRel,
      sha256: sha256(serialized),
    });
  }

  const ndjsonContent = ndjsonLines.join('\n') + (ndjsonLines.length ? '\n' : '');
  fs.writeFileSync(path.join(outDir, 'cards.ndjson'), ndjsonContent, 'utf8');

  const indexObj = {
    schema: 'hcb-agent-cards-index/1',
    a2aVersion: '1.0',
    untrustedDiscoveryMetadata: true,
    containsExecutableInstructions: false,
    disclaimer: CARDS_DISCLAIMER,
    generatedAt: matrix.generatedAt,
    latestHost: matrix.latestHost,
    counts: {
      cards: cardIndex.length,
    },
    artifacts: {
      'cards.ndjson': {
        sha256: sha256(ndjsonContent),
        bytes: Buffer.byteLength(ndjsonContent, 'utf8'),
      },
    },
    cards: cardIndex,
  };

  const indexContent = JSON.stringify(indexObj, null, 2) + '\n';
  fs.writeFileSync(path.join(outDir, 'index.json'), indexContent, 'utf8');

  return {
    outDir,
    cardCount: cardIndex.length,
    indexSha256: sha256(indexContent),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { outDir, reposDir } = parseArgs(process.argv.slice(2));
  const result = buildCards({ outDir, reposDir });
  console.log(
    `Built isolated A2A cards in ${path.relative(REPO, result.outDir)} (${result.cardCount} cards, index=${result.indexSha256})`
  );
}
