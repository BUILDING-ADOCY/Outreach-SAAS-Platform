#!/bin/sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)

node - "$ROOT_DIR" <<'NODE'
const path = require('path');

const rootDir = process.argv[2];
const manifest = require(path.join(rootDir, 'compatibility', 'schema-version.json'));

console.log(`Backend schema version: ${manifest.schemaVersion}`);
console.log(`DB views release notes: ${manifest.releaseNotesPath}`);
console.log('If this release touches DB-view-managed tables, follow docs/release-order.md before shifting traffic.');
NODE

exec node "$ROOT_DIR/dist/src/database/run-migrations.js"
