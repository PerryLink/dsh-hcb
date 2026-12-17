#!/usr/bin/env node
// Verify HCB's runtime-tested layer: index.json, every host's matrix.json/
// plugins.json/evidence hashes, provenance, and the declared-matrix reference.
//
// Usage: node scripts/verify-runtime.mjs [--write]
//   --write  rebuild data/runtime/index.json from the host directories first
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyRuntime, writeRuntimeIndex } from './lib/runtime.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const help = args.includes('--help') || args.includes('-h');
if (help) {
  process.stdout.write('Usage: node scripts/verify-runtime.mjs [--write]\n');
  process.exit(0);
}
const write = args.includes('--write');
const unknown = args.filter((arg) => arg !== '--write');
if (unknown.length) {
  process.stderr.write(`verify-runtime.mjs: unknown argument(s): ${unknown.join(' ')}\n`);
  process.exit(2);
}

try {
  if (write) writeRuntimeIndex(REPO);
  const result = verifyRuntime(REPO);
  if (!result.ok) {
    process.stderr.write(`verify-runtime.mjs: ${result.problems.length} problem(s)\n`);
    for (const problem of result.problems) process.stderr.write(`  - ${problem}\n`);
    process.exit(1);
  }
  const index = result.index;
  const lines = [];
  lines.push(`verify-runtime.mjs: OK — ${index.summary.hosts} host(s), ${index.summary.rows} rows (core=${index.summary.core}, control=${index.summary.control}), statuses=${JSON.stringify(index.summary.statusCounts)}; latestHost=${index.latestHost}`);
  for (const [host, record] of Object.entries(index.hosts)) {
    lines.push(`  ${host}: ${record.summary.total} rows (core=${record.summary.core}, control=${record.summary.control}; pass=${record.summary.passed}, pass-install-dump=${record.summary.statusCounts?.['pass-install-dump'] || 0}, partial=${record.summary.partial}, fail=${record.summary.failed}), ${record.evidence.files} evidence files / ${record.evidence.bytes} bytes; matrix ${record.schema}`);
  }
  if (index.declaredMatrix) {
    lines.push(`declared matrix: ${index.declaredMatrix.rows} rows at latestHost=${index.declaredMatrix.latestHost} (${index.declaredMatrix.path}) — separate, not runtime-tested by this layer`);
  }
  process.stdout.write(`${lines.join('\n')}\n`);
} catch (error) {
  process.stderr.write(`verify-runtime.mjs: ${error.message}\n`);
  process.exit(1);
}
