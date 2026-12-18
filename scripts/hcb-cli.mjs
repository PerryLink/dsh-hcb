#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runReadinessCli } from './lib/readiness.mjs';

const USAGE = `usage:
  hcb check <npm-package>
  hcb readiness <manifest> [--target-host <dsh-version>] [--format json|markdown]
                           [--out <file>] [--pex <feed-or-dir>] [--source-ref <ref>]`;

const [, , cmd, ...args] = process.argv;

if (cmd === 'readiness') {
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  process.exit(await runReadinessCli(args, { repoRoot: REPO }));
}

const pkg = args[0];
if (cmd !== 'check' || !pkg) { console.error(USAGE); process.exit(2); }
const URLS = ['https://raw.githubusercontent.com/PerryLink/dsh-hcb/main/data/matrix.json','https://perrylink.github.io/dsh-hcb/data/matrix.json'];
let d = null;
for (const u of URLS) { try { const r = await fetch(u, { signal: AbortSignal.timeout(8000) }); if (r.ok) { d = await r.json(); break; } } catch {} }
if (!d) { console.error('failed to fetch matrix'); process.exit(3); }
const row = d.rows.find(r => r.name === pkg);
if (!row) { console.error(pkg + ' not in HCB; add it to data/plugins.seed.json'); process.exit(2); }
const host = d.latestHost;
const compat = row.hosts[host] || 'unknown';
const t = row.standards || {};
console.log(pkg + '@' + row.version + ' vs DSH ' + host);
console.log('  compat : ' + compat + ' (range: ' + (row.declaredRange || 'none') + ')');
console.log('  tracks : ENTRY=' + (t.entry?.status || 'unknown') + ' FLOW=' + (t.flow?.status || 'unknown') + ' BOOST=' + (t.boost?.status || 'unknown'));
const ev = row.evidence;
if (ev) console.log('  evidence: ' + (ev.source || 'unknown') + (ev.source && ev.source !== 'declared' ? ' @ ' + (ev.host || '?') + ' (' + (ev.checker || '?') + ')' : ' (package metadata)'));
console.log('  risk   : ' + (row.risk?.level || 'unknown'));
console.log('  gate   : ' + (row.gate?.decision || 'unknown'));
process.exit(compat === 'declared-incompatible' ? 1 : 0);
