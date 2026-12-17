#!/usr/bin/env node
// Import a completed runtime-matrix run into HCB's data/runtime/<host>/ layer.
//
// Usage:
//   node scripts/import-runtime.mjs --from <run-dir> --version 0.3.0-rc.2 \
//     [--source-repo URL] [--source-commit SHA] [--source-command CMD] \
//     [--source-path PATH] [--force] [--dry-run]
//
// The source directory must contain matrix.json, plugins.json and evidence/.
// Files are copied byte-for-byte, verified first, and never rewritten.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importRuntime } from './lib/runtime.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function usage() {
  return `Import a runtime-matrix run into HCB

Usage:
  node scripts/import-runtime.mjs --from <run-dir> [options]

Required:
  --from <dir>              run directory with matrix.json, plugins.json, evidence/

Options:
  --version <dsh-version>   expected runtime host (must match matrix.runtime.version)
  --source-repo <url>       upstream repository URL (default: dsh-hcb-runtime-matrix)
  --source-commit <sha>     upstream commit that produced the run
  --source-command <cmd>    exact command that produced the run
  --source-path <path>      path inside the upstream repository
  --force                   replace an existing data/runtime/<host>/ import
  --dry-run                 verify and describe, but write nothing
  --help                    show this help

The import verifies all evidence hashes, copies matrix.json/plugins.json/evidence/
verbatim, writes provenance.json, and refreshes data/runtime/index.json.`;
}

function parseArgs(argv) {
  const options = {
    from: null,
    version: null,
    sourceRepository: undefined,
    sourceCommit: null,
    sourceCommand: null,
    sourcePath: null,
    force: false,
    dryRun: false,
    help: false,
  };
  const value = (index, flag) => {
    if (index + 1 >= argv.length) throw new Error(`missing value for ${flag}`);
    return argv[index + 1];
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case '--from':
        options.from = path.resolve(value(i, arg));
        i++;
        break;
      case '--version':
        options.version = value(i, arg);
        i++;
        break;
      case '--source-repo':
        options.sourceRepository = value(i, arg);
        i++;
        break;
      case '--source-commit':
        options.sourceCommit = value(i, arg);
        i++;
        break;
      case '--source-command':
        options.sourceCommand = value(i, arg);
        i++;
        break;
      case '--source-path':
        options.sourcePath = value(i, arg);
        i++;
        break;
      case '--force':
        options.force = true;
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        throw new Error(`unknown argument: ${arg}`);
    }
  }
  if (!options.help && !options.from) throw new Error('--from is required');
  return options;
}

try {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(`${usage()}\n`);
    process.exit(0);
  }
  const result = importRuntime({
    sourceDir: options.from,
    version: options.version,
    repoRoot: REPO,
    sourceRepository: options.sourceRepository,
    sourceCommit: options.sourceCommit,
    sourceCommand: options.sourceCommand,
    sourcePath: options.sourcePath,
    force: options.force,
    dryRun: options.dryRun,
  });
  const host = result.version;
  const summary = result.provenance.summary;
  const lines = [];
  lines.push(`${result.dryRun ? 'would import' : 'imported'} ${host}: ${result.rows} rows (core=${summary.core}, control=${summary.control}; pass=${summary.passed}, pass-install-dump=${summary.statusCounts?.['pass-install-dump'] || 0}, partial=${summary.partial}, fail=${summary.failed})`);
  lines.push(`evidence: ${result.evidence.files} files / ${result.evidence.bytes} bytes`);
  lines.push(`target: data/runtime/${host}`);
  if (result.index) {
    lines.push(`index: latestHost=${result.index.latestHost}, hosts=${Object.keys(result.index.hosts).join(', ')}`);
  }
  process.stdout.write(`${lines.join('\n')}\n`);
} catch (error) {
  process.stderr.write(`import-runtime.mjs: ${error.message}\n`);
  process.exit(1);
}
