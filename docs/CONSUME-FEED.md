# Consuming the `dsh-hcb` Static Feed (`feed/v1/`)

`dsh-hcb` publishes a neutral, read-only static JSON feed on GitHub Pages (also mirrorable via CDN with zero backend lock-in). Community plugin directories (such as `awesome-dsh-plugin` or `dsh-plugin-hub`) and CI pipelines can consume it directly without installing any SDK.

## 1. Feed Layout

```text
feed/v1/
├── index.json                  # Global manifest, latestHost, artifact SHA-256 hashes, disclaimer
├── matrix.ndjson               # Line-delimited JSON stream (one package row per line)
├── packages/<name>/<ver>.json  # Immutable per-version snapshot
└── hcb-offline-snapshot.tar.gz # Single-archive offline bundle for air-gapped environments
```

## 2. Minimal Fetch + SHA-256 Verification Snippet (Node.js >= 20)

```js
import crypto from 'node:crypto';

// Point FEED_BASE_URL to your deployed GitHub Pages feed/v1 path or extracted offline snapshot
const BASE = process.env.HCB_FEED_BASE_URL;
if (!BASE) throw new Error('Set HCB_FEED_BASE_URL to the deployed feed/v1 directory URL');

const indexRes = await fetch(`${BASE}/index.json`);
const index = await indexRes.json();

const ndjsonRes = await fetch(`${BASE}/matrix.ndjson`);
const ndjsonBytes = Buffer.from(await ndjsonRes.arrayBuffer());
const actualSha = `sha256:${crypto.createHash('sha256').update(ndjsonBytes).digest('hex')}`;

if (actualSha !== index.artifacts['matrix.ndjson'].sha256) {
  throw new Error(`Feed integrity mismatch: expected ${index.artifacts['matrix.ndjson'].sha256}, got ${actualSha}`);
}

const rows = ndjsonBytes
  .toString('utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line));

console.log(`Loaded ${rows.length} packages for latestHost=${index.latestHost}`);
```

## 3. Offline Upgrade Pre-Check CLI

```powershell
# Run against a local extracted feed/v1 directory with CI exit codes (0=ok, 1=risk, 2=blind_spots)
node scripts/readiness.mjs my-plugins.txt --feed feed/v1 --target-host 0.3.0-rc.4 --exit-code
```

## 4. Display & Neutrality Guidelines for Directories

When surfacing `dsh-hcb` fields in a community directory:

1. **Preserve the disclaimer**: Always note that `dsh-hcb` is an independent community fact matrix, not an official DeepSeek endorsement, security audit, score, or ranking.
2. **Distinguish `evidenceTier`**: Display `ci_verified`, `static_only`, and `declared_only` separately—never flatten `declared_only` or `static_only` into a green "verified" badge.
3. **Link disputes transparently**: When `dispute.status === "open"`, link directly to `dispute.issueUrl` rather than hiding or silently dropping the package.

## 5. Isolated Read-Only Agent Cards (`cards/v1/`)

Alongside `feed/v1/`, `dsh-hcb` builds an isolated, read-only `cards/v1/` tree (`npm run build:cards`) containing A2A v1.0-compatible mechanical metadata cards derived purely from `data/matrix.json`:

```text
cards/v1/
├── index.json                  # Card index, latestHost, and per-card SHA-256 pointers
└── packages/<name>/<ver>.json  # Pure mechanical metadata card (dsh-hcb-card/1)
```

Strict architectural boundaries for `cards/v1/`:
- **Read-only discovery metadata only**: Never includes scores, rankings, security certifications, or prompt-injection heuristics.
- **No execution trampoline**: `cards/v1/` MUST NOT be used to expose a `card_invoke` tool or bypass DSH's `ctx.tools.guard()` permission boundary.
- **Isolated from `feed/v1/`**: Existing `feed/v1/` consumers and offline tarballs remain byte-compatible and do not need to parse `cards/v1/`.
