require('reflect-metadata');

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { DataSource } = require('typeorm');

require('ts-node/register/transpile-only');
require('tsconfig-paths/register');

const { DATABASE_ENTITIES } = require('../src/config/database.config');

const ROOT_DIR = path.resolve(__dirname, '..');
const COMPATIBILITY_DIR = path.join(ROOT_DIR, 'compatibility');
const SCHEMA_CONTRACT_PATH = path.join(
  COMPATIBILITY_DIR,
  'schema-contract.json',
);
const SCHEMA_VERSION_PATH = path.join(
  COMPATIBILITY_DIR,
  'schema-version.json',
);
const DB_VIEWS_DEPENDENCIES_PATH = path.join(
  COMPATIBILITY_DIR,
  'db-views-dependencies.json',
);

const TABLE_SEMANTICS = {
  bakeries: {
    domain: 'bakery',
    tenantBoundary: {
      type: 'tenant_root',
      column: 'id',
      description:
        'Tenant root table. DB views join child bakery-scoped tables back to bakeries.id.',
    },
  },
  bakery_settings: {
    domain: 'bakery',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description:
        'Single bakery-owned settings row. Read models must filter by bakeryId.',
    },
  },
  locations: {
    domain: 'location',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description:
        'Physical locations are bakery-owned. Storefront views must apply bakeryId and location activity filters.',
    },
  },
  categories: {
    domain: 'catalog',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description: 'Categories are bakery-owned catalogue objects.',
    },
  },
  products: {
    domain: 'catalog',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description:
        'Products are bakery-owned and must be filtered by bakeryId before storefront publication logic is applied.',
    },
  },
  product_variants: {
    domain: 'catalog',
    tenantBoundary: {
      type: 'derived',
      column: 'productId',
      description:
        'Variants inherit tenant scope through products.productId -> products.bakeryId.',
    },
  },
  product_location_availability: {
    domain: 'catalog',
    tenantBoundary: {
      type: 'derived',
      column: 'locationId',
      description:
        'Availability overrides inherit tenant scope through locations.locationId -> locations.bakeryId.',
    },
  },
  inventory_stocks: {
    domain: 'inventory',
    tenantBoundary: {
      type: 'derived',
      column: 'locationId',
      description:
        'Per-location stock projections inherit tenant scope through locations.locationId -> locations.bakeryId.',
    },
  },
  inventory_movements: {
    domain: 'inventory',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description:
        'Immutable inventory ledger rows are bakery-owned and optionally location-scoped.',
    },
  },
  customers: {
    domain: 'customer',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description: 'Customers are bakery-owned CRM records.',
    },
  },
  orders: {
    domain: 'order',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description:
        'Orders are bakery-owned transactional records and the basis for storefront analytics views.',
    },
  },
  order_items: {
    domain: 'order',
    tenantBoundary: {
      type: 'derived',
      column: 'orderId',
      description:
        'Order items inherit tenant scope from orders.orderId -> orders.bakeryId.',
    },
  },
  order_events: {
    domain: 'order',
    tenantBoundary: {
      type: 'derived',
      column: 'orderId',
      description:
        'Order event timelines inherit tenant scope from orders.orderId -> orders.bakeryId.',
    },
  },
  payments: {
    domain: 'payment',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description:
        'Payments are bakery-owned settlement records. Read models must not cross bakery boundaries.',
    },
  },
  refunds: {
    domain: 'payment',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description:
        'Refunds are bakery-owned financial adjustments linked to orders and payments.',
    },
  },
  payment_webhook_events: {
    domain: 'payment',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description:
        'Webhook audit rows are bakery-owned when linked to a payment flow.',
    },
  },
  pos_connections: {
    domain: 'pos',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description:
        'POS connectors are bakery-owned integration definitions.',
    },
  },
  external_mappings: {
    domain: 'pos',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description:
        'External mappings bridge BakeStack entities to connector-specific IDs and are bakery-owned.',
    },
  },
  sync_jobs: {
    domain: 'pos',
    tenantBoundary: {
      type: 'bakery',
      column: 'bakeryId',
      description:
        'POS sync jobs are bakery-owned operational records.',
    },
  },
};

function ensureCompatibilityDirectory() {
  fs.mkdirSync(COMPATIBILITY_DIR, { recursive: true });
}

function createMetadataDataSource() {
  return new DataSource({
    type: 'postgres',
    entities: DATABASE_ENTITIES,
    synchronize: false,
  });
}

async function buildSchemaContract() {
  const dataSource = createMetadataDataSource();
  await dataSource.buildMetadatas();

  return {
    contractVersion: 1,
    generatedFrom: 'typeorm-entity-metadata',
    latestMigration: getLatestMigrationName(),
    tables: dataSource.entityMetadatas
      .filter((metadata) => metadata.tableType === 'regular')
      .map((metadata) => serializeTableMetadata(metadata))
      .sort((left, right) => left.table.localeCompare(right.table)),
  };
}

function serializeTableMetadata(metadata) {
  const semantics =
    TABLE_SEMANTICS[metadata.tableName] ?? inferTableSemantics(metadata);

  return {
    table: metadata.tableName,
    entity: metadata.targetName,
    domain: semantics.domain,
    tenantBoundary: semantics.tenantBoundary,
    columns: metadata.columns
      .map((column) => ({
        name: column.databaseName,
        property: column.propertyName,
        type: normalizeColumnType(column.type),
        nullable: column.isNullable,
        primary: column.isPrimary,
        generated: column.isGenerated,
        unique: column.isUnique,
        default: serializeDefault(column.default),
        length: column.length ?? null,
        precision: column.precision ?? null,
        scale: column.scale ?? null,
        enumValues: Array.isArray(column.enum)
          ? column.enum.map(String).sort()
          : [],
      }))
      .sort((left, right) => left.name.localeCompare(right.name)),
    foreignKeys: metadata.foreignKeys
      .map((foreignKey) => ({
        name: foreignKey.name,
        columns: [...foreignKey.columnNames].sort(),
        referencedTable: foreignKey.referencedTablePath,
        referencedColumns: [...foreignKey.referencedColumnNames].sort(),
        onDelete: foreignKey.onDelete ?? null,
        onUpdate: foreignKey.onUpdate ?? null,
      }))
      .sort((left, right) => left.name.localeCompare(right.name)),
    indices: metadata.indices
      .map((index) => ({
        name: index.name,
        columns: index.columns.map((column) => column.databaseName).sort(),
        unique: index.isUnique,
        where: index.where ?? null,
      }))
      .sort((left, right) => left.name.localeCompare(right.name)),
    uniqueConstraints: metadata.uniques
      .map((uniqueConstraint) => ({
        name: uniqueConstraint.name,
        columns: uniqueConstraint.columns
          .map((column) => column.databaseName)
          .sort(),
      }))
      .sort((left, right) => left.name.localeCompare(right.name)),
  };
}

function inferTableSemantics(metadata) {
  const columnNames = new Set(
    metadata.columns.map((column) => column.databaseName),
  );

  if (columnNames.has('bakeryId')) {
    return {
      domain: inferDomainFromTableName(metadata.tableName),
      tenantBoundary: {
        type: 'bakery',
        column: 'bakeryId',
        description: 'Bakery-owned table. Read models must filter by bakeryId.',
      },
    };
  }

  return {
    domain: inferDomainFromTableName(metadata.tableName),
    tenantBoundary: {
      type: 'global',
      column: null,
      description:
        'Global or indirectly scoped table. Validate joins before exposing it in DB views.',
    },
  };
}

function inferDomainFromTableName(tableName) {
  if (tableName.startsWith('inventory_')) {
    return 'inventory';
  }
  if (tableName.startsWith('payment_') || tableName === 'payments') {
    return 'payment';
  }
  if (tableName.startsWith('order_') || tableName === 'orders') {
    return 'order';
  }
  if (tableName.startsWith('pos_') || tableName.startsWith('external_')) {
    return 'pos';
  }
  if (tableName.startsWith('cart_') || tableName === 'checkout_sessions') {
    return 'checkout';
  }
  if (tableName.startsWith('bakery')) {
    return 'bakery';
  }
  return 'platform';
}

function normalizeColumnType(columnType) {
  if (typeof columnType === 'string') {
    return columnType;
  }
  if (typeof columnType === 'function') {
    return columnType.name;
  }
  if (columnType && typeof columnType === 'object') {
    return JSON.stringify(columnType);
  }
  return String(columnType);
}

function serializeDefault(defaultValue) {
  if (defaultValue === undefined) {
    return null;
  }
  if (defaultValue === null) {
    return null;
  }
  if (typeof defaultValue === 'function') {
    try {
      return String(defaultValue());
    } catch (error) {
      return String(defaultValue);
    }
  }
  if (typeof defaultValue === 'object') {
    return JSON.stringify(sortObject(defaultValue));
  }
  return String(defaultValue);
}

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

function fileExists(filePath) {
  return fs.existsSync(filePath);
}

function getLatestMigrationName() {
  const migrationsDir = path.join(ROOT_DIR, 'src', 'database', 'migrations');
  const migrationFiles = fs
    .readdirSync(migrationsDir)
    .filter((fileName) => fileName.endsWith('.ts'))
    .sort();

  return migrationFiles.at(-1) ?? null;
}

function sortObject(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sortObject(item));
  }

  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        result[key] = sortObject(value[key]);
        return result;
      }, {});
  }

  return value;
}

function stableStringify(value) {
  return JSON.stringify(sortObject(value));
}

function computeContractHash(contract) {
  return crypto
    .createHash('sha256')
    .update(stableStringify(contract))
    .digest('hex');
}

function getTableMap(contract) {
  return new Map(contract.tables.map((table) => [table.table, table]));
}

function getColumnMap(table) {
  return new Map(table.columns.map((column) => [column.name, column]));
}

function loadDependenciesManifest() {
  return loadJson(DB_VIEWS_DEPENDENCIES_PATH);
}

function summarizeViewRelevantChanges(baseContract, currentContract, dependencies) {
  const baseTableMap = getTableMap(baseContract);
  const currentTableMap = getTableMap(currentContract);
  const changes = [];

  for (const dependency of dependencies.consumedTables) {
    const baseTable = baseTableMap.get(dependency.table);
    const currentTable = currentTableMap.get(dependency.table);

    if (!baseTable && currentTable) {
      changes.push({
        table: dependency.table,
        changeType: 'add_table',
        breaking: false,
        reason: `View-managed table ${dependency.table} was added to the backend contract.`,
      });
      continue;
    }

    if (baseTable && !currentTable) {
      changes.push({
        table: dependency.table,
        changeType: 'drop_table',
        breaking: true,
        reason: `View-managed table ${dependency.table} was removed from the backend contract.`,
      });
      continue;
    }

    if (!baseTable || !currentTable) {
      continue;
    }

    const baseColumns = getColumnMap(baseTable);
    const currentColumns = getColumnMap(currentTable);
    const watchedColumns = dependency.columns ?? [];

    for (const columnName of watchedColumns) {
      const baseColumn = baseColumns.get(columnName);
      const currentColumn = currentColumns.get(columnName);

      if (!baseColumn && currentColumn) {
        changes.push({
          table: dependency.table,
          column: columnName,
          changeType: 'add_column',
          breaking: false,
          reason: `Column ${dependency.table}.${columnName} was added.`,
        });
        continue;
      }

      if (baseColumn && !currentColumn) {
        changes.push({
          table: dependency.table,
          column: columnName,
          changeType: 'drop_column',
          breaking: true,
          reason: `Column ${dependency.table}.${columnName} was removed.`,
        });
        continue;
      }

      if (!baseColumn || !currentColumn) {
        continue;
      }

      if (
        baseColumn.type !== currentColumn.type ||
        baseColumn.nullable !== currentColumn.nullable ||
        stableStringify(baseColumn.enumValues) !==
          stableStringify(currentColumn.enumValues)
      ) {
        changes.push({
          table: dependency.table,
          column: columnName,
          changeType: 'alter_column',
          breaking: true,
          reason: `Column ${dependency.table}.${columnName} changed from ${baseColumn.type}/${baseColumn.nullable ? 'nullable' : 'required'} to ${currentColumn.type}/${currentColumn.nullable ? 'nullable' : 'required'}.`,
        });
      }
    }

    const baseBoundary = baseTable.tenantBoundary?.column ?? null;
    const currentBoundary = currentTable.tenantBoundary?.column ?? null;

    if (baseBoundary !== currentBoundary) {
      changes.push({
        table: dependency.table,
        changeType: 'alter_tenant_boundary',
        breaking: true,
        reason: `Tenant boundary column for ${dependency.table} changed from ${baseBoundary ?? 'none'} to ${currentBoundary ?? 'none'}.`,
      });
    }
  }

  return changes;
}

module.exports = {
  COMPATIBILITY_DIR,
  DB_VIEWS_DEPENDENCIES_PATH,
  ROOT_DIR,
  SCHEMA_CONTRACT_PATH,
  SCHEMA_VERSION_PATH,
  buildSchemaContract,
  computeContractHash,
  ensureCompatibilityDirectory,
  fileExists,
  loadDependenciesManifest,
  loadJson,
  stableStringify,
  summarizeViewRelevantChanges,
  writeJson,
};
