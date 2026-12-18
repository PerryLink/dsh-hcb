#!/usr/bin/env node
// Offline upgrade-readiness report for a profile/plugin list.
// Usage: node scripts/readiness.mjs <manifest> --target-host <dsh-version>
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runReadinessCli } from './lib/readiness.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.exit(await runReadinessCli(process.argv.slice(2), { repoRoot: REPO }));
