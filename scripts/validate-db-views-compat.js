#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const {
  DB_VIEWS_DEPENDENCIES_PATH,
  ROOT_DIR,
  SCHEMA_CONTRACT_PATH,
  SCHEMA_VERSION_PATH,
  buildSchemaContract,
  computeContractHash,
  fileExists,
  loadDependenciesManifest,
  loadJson,
  stableStringify,
  summarizeViewRelevantChanges,
} = require('./schema-contract.utils');

function fail(message) {
  throw new Error(message);
}

function loadJsonFromGit(ref, relativePath) {
  try {
    const output = execSync(`git show ${ref}:${relativePath}`, {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return JSON.parse(output);
  } catch (error) {
    return null;
  }
}

function resolveBaseRef() {
  const envRef = process.env.DB_VIEWS_BASE_REF;
  if (envRef) {
    return envRef;
  }

  if (process.env.GITHUB_BASE_REF) {
    return `origin/${process.env.GITHUB_BASE_REF}`;
  }

  try {
    execSync('git rev-parse --verify HEAD^', {
      cwd: ROOT_DIR,
      stdio: 'ignore',
    });
    return 'HEAD^';
  } catch (error) {
    return null;
  }
}

function validateContractShape(contract) {
  if (!contract || typeof contract !== 'object') {
    fail('compatibility/schema-contract.json must be a JSON object.');
  }

  if (contract.contractVersion !== 1) {
    fail('Schema contract must declare contractVersion = 1.');
  }

  if (!Array.isArray(contract.tables) || contract.tables.length === 0) {
    fail('Schema contract must include a non-empty tables array.');
  }

  for (const table of contract.tables) {
    if (!table.table || !Array.isArray(table.columns)) {
      fail(`Invalid table contract entry detected for ${table.entity ?? 'unknown entity'}.`);
    }
  }
}

function validateVersionManifest(manifest, contractHash) {
  if (!manifest || typeof manifest !== 'object') {
    fail('compatibility/schema-version.json must be a JSON object.');
  }

  const requiredStringKeys = [
    'schemaVersion',
    'contractFile',
    'contractHash',
    'dbViewsRepository',
    'releaseNotesPath',
  ];

  for (const key of requiredStringKeys) {
    if (typeof manifest[key] !== 'string' || manifest[key].trim() === '') {
      fail(`Schema version manifest is missing ${key}.`);
    }
  }

  if (manifest.contractHash !== contractHash) {
    fail(
      'compatibility/schema-version.json contractHash does not match compatibility/schema-contract.json. Run npm run schema:export.',
    );
  }

  if (manifest.contractVersion !== 1) {
    fail('Schema version manifest must declare contractVersion = 1.');
  }

  if (!Array.isArray(manifest.breakingChanges)) {
    fail('Schema version manifest breakingChanges must be an array.');
  }
}

function validateDependenciesManifest(contract, dependencies) {
  if (!dependencies || typeof dependencies !== 'object') {
    fail('compatibility/db-views-dependencies.json must be a JSON object.');
  }

  if (!Array.isArray(dependencies.consumedTables)) {
    fail('compatibility/db-views-dependencies.json must include consumedTables.');
  }

  const tableMap = new Map(contract.tables.map((table) => [table.table, table]));

  for (const dependency of dependencies.consumedTables) {
    const table = tableMap.get(dependency.table);
    if (!table) {
      fail(
        `DB views dependency table ${dependency.table} does not exist in compatibility/schema-contract.json.`,
      );
    }

    const columnMap = new Map(
      table.columns.map((column) => [column.name, column]),
    );

    for (const columnName of dependency.columns ?? []) {
      if (!columnMap.has(columnName)) {
        fail(
          `DB views dependency column ${dependency.table}.${columnName} does not exist in compatibility/schema-contract.json.`,
        );
      }
    }

    const expectedBoundary = dependency.tenantBoundary?.column ?? null;
    const actualBoundary = table.tenantBoundary?.column ?? null;

    if (expectedBoundary !== actualBoundary) {
      fail(
        `Tenant boundary mismatch for ${dependency.table}. Expected ${expectedBoundary ?? 'none'}, found ${actualBoundary ?? 'none'}.`,
      );
    }
  }
}

function validateReleaseNotes(manifest) {
  const releaseNotesPath = path.join(ROOT_DIR, manifest.releaseNotesPath);
  if (!fileExists(releaseNotesPath)) {
    fail(
      `Release notes file ${manifest.releaseNotesPath} is missing. Add DB views compatibility notes before shipping schema changes.`,
    );
  }

  const content = fs.readFileSync(releaseNotesPath, 'utf8');
  const requiredHeadings = [
    '## Summary',
    '## Impacted Views',
    '## Rollout Order',
    '## Rollback',
  ];

  for (const heading of requiredHeadings) {
    if (!content.includes(heading)) {
      fail(
        `${manifest.releaseNotesPath} must include the heading "${heading}".`,
      );
    }
  }
}

function validateBreakingChangeAnnotations(changes, manifest) {
  const annotatedChanges = manifest.breakingChanges ?? [];
  const uncovered = changes.filter((change) => {
    if (!change.breaking) {
      return false;
    }

    return !annotatedChanges.some((annotation) => {
      return (
        annotation.table === change.table &&
        (annotation.column ?? null) === (change.column ?? null) &&
        annotation.changeType === change.changeType &&
        typeof annotation.compatibilityStrategy === 'string' &&
        annotation.compatibilityStrategy.trim() !== ''
      );
    });
  });

  if (uncovered.length > 0) {
    const details = uncovered
      .map(
        (change) =>
          `${change.changeType} ${change.table}${change.column ? `.${change.column}` : ''}`,
      )
      .join(', ');

    fail(
      `Breaking DB views changes are not annotated in compatibility/schema-version.json: ${details}.`,
    );
  }
}

async function main() {
  if (!fileExists(SCHEMA_CONTRACT_PATH)) {
    fail(
      'compatibility/schema-contract.json is missing. Run npm run schema:export.',
    );
  }

  if (!fileExists(SCHEMA_VERSION_PATH)) {
    fail(
      'compatibility/schema-version.json is missing. Run npm run schema:export.',
    );
  }

  if (!fileExists(DB_VIEWS_DEPENDENCIES_PATH)) {
    fail('compatibility/db-views-dependencies.json is missing.');
  }

  const trackedContract = loadJson(SCHEMA_CONTRACT_PATH);
  const generatedContract = await buildSchemaContract();

  validateContractShape(trackedContract);

  if (stableStringify(trackedContract) !== stableStringify(generatedContract)) {
    fail(
      'compatibility/schema-contract.json is stale. Run npm run schema:export and commit the updated contract.',
    );
  }

  const contractHash = computeContractHash(trackedContract);
  const manifest = loadJson(SCHEMA_VERSION_PATH);
  validateVersionManifest(manifest, contractHash);

  const dependencies = loadDependenciesManifest();
  validateDependenciesManifest(trackedContract, dependencies);

  const baseRef = resolveBaseRef();
  if (!baseRef) {
    validateReleaseNotes(manifest);
    process.stdout.write(
      'DB views compatibility validated without a base git ref. Delta checks were skipped.\n',
    );
    return;
  }

  const relativeContractPath = path.relative(ROOT_DIR, SCHEMA_CONTRACT_PATH);
  const relativeManifestPath = path.relative(ROOT_DIR, SCHEMA_VERSION_PATH);
  const baseContract = loadJsonFromGit(baseRef, relativeContractPath);
  const baseManifest = loadJsonFromGit(baseRef, relativeManifestPath);

  if (!baseContract || !baseManifest) {
    validateReleaseNotes(manifest);
    process.stdout.write(
      `DB views compatibility validated. Base ref ${baseRef} did not expose prior compatibility artifacts, so release delta checks were skipped.\n`,
    );
    return;
  }

  const changes = summarizeViewRelevantChanges(
    baseContract,
    trackedContract,
    dependencies,
  );

  if (changes.length > 0) {
    if (manifest.schemaVersion === baseManifest.schemaVersion) {
      fail(
        `View-relevant schema changes were detected against ${baseRef}, but schemaVersion was not bumped in compatibility/schema-version.json.`,
      );
    }

    validateReleaseNotes(manifest);
    validateBreakingChangeAnnotations(changes, manifest);
  }

  process.stdout.write(
    `DB views compatibility validated successfully${changes.length > 0 ? ` with ${changes.length} view-relevant change(s).` : '.'}\n`,
  );
}

main().catch((error) => {
  process.stderr.write(`${error.stack ?? error.message}\n`);
  process.exit(1);
});
