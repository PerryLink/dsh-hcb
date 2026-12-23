#!/usr/bin/env node
// Pure mechanical static observer for dsh-hcb v0.6 `observed` facts.
// Records ONLY objective facts: hasPostinstall + staticImports of sensitive Node built-ins.
// Intentionally does NOT perform prompt-injection heuristics, security auditing, or risk scoring.
// Usage: node scripts/observe-package.mjs <unpacked-package-dir>
import fs from 'node:fs';
import path from 'node:path';

const WATCHED_MODULES = [
  'child_process',
  'fs',
  'fs/promises',
  'net',
  'tls',
  'http',
  'https',
  'dgram',
  'dns',
  'vm',
  'worker_threads',
];

const IMPORT_RE = /(?:import\s+(?:[^'"]+\s+from\s+)?|require\s*\(\s*)['"](?:node:)?([a-z0-9_/-]+)['"]/g;
const SOURCE_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts']);

function walkSourceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSourceFiles(full, out);
    else if (SOURCE_EXTS.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

export function observePackageDir(pkgDir) {
  const absDir = path.resolve(pkgDir);
  const pkgJsonPath = path.join(absDir, 'package.json');
  let hasPostinstall = false;
  if (fs.existsSync(pkgJsonPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    const scripts = pkg.scripts || {};
    hasPostinstall = Boolean(scripts.preinstall || scripts.install || scripts.postinstall);
  }

  const found = new Set();
  for (const file of walkSourceFiles(absDir)) {
    const content = fs.readFileSync(file, 'utf8');
    let match;
    IMPORT_RE.lastIndex = 0;
    while ((match = IMPORT_RE.exec(content)) !== null) {
      const mod = match[1];
      if (WATCHED_MODULES.includes(mod)) found.add(`node:${mod}`);
    }
  }

  return {
    hasPostinstall,
    staticImports: Array.from(found).sort(),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const target = process.argv[2];
  if (!target) {
    console.error('Usage: node scripts/observe-package.mjs <unpacked-package-dir>');
    process.exit(1);
  }
  console.log(JSON.stringify(observePackageDir(target), null, 2));
}
