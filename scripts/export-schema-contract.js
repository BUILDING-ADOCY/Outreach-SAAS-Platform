#!/usr/bin/env node

const path = require('path');

const {
  SCHEMA_CONTRACT_PATH,
  SCHEMA_VERSION_PATH,
  buildSchemaContract,
  computeContractHash,
  ensureCompatibilityDirectory,
  fileExists,
  loadJson,
  writeJson,
} = require('./schema-contract.utils');

async function main() {
  ensureCompatibilityDirectory();

  const contract = await buildSchemaContract();
  writeJson(SCHEMA_CONTRACT_PATH, contract);

  const contractHash = computeContractHash(contract);
  const existingManifest = fileExists(SCHEMA_VERSION_PATH)
    ? loadJson(SCHEMA_VERSION_PATH)
    : null;

  const manifest = {
    schemaVersion:
      existingManifest?.schemaVersion ?? contract.latestMigration ?? 'unversioned',
    contractVersion: contract.contractVersion,
    contractFile: path.relative(process.cwd(), SCHEMA_CONTRACT_PATH),
    contractHash,
    latestMigration: contract.latestMigration,
    dbViewsRepository:
      existingManifest?.dbViewsRepository ?? 'bakestake-db-views',
    releaseNotesPath:
      existingManifest?.releaseNotesPath ??
      'docs/db-views-releases/1716000000000-operational-foundations.md',
    materializedViewRefreshRequired:
      existingManifest?.materializedViewRefreshRequired ?? true,
    breakingChanges: existingManifest?.breakingChanges ?? [],
  };

  writeJson(SCHEMA_VERSION_PATH, manifest);

  process.stdout.write(
    `Exported schema contract to ${manifest.contractFile} (${contractHash}).\n`,
  );
}

main().catch((error) => {
  process.stderr.write(`${error.stack ?? error.message}\n`);
  process.exit(1);
});
