import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { DATABASE_ENTITIES } from '../config/database.config';
import { InitialSchema1715600000000 } from './migrations/1715600000000-InitialSchema';
import { AddOutreachModule1715700000000 } from './migrations/1715700000000-AddOutreachModule';
import { InventoryPricingEnhancements1715800000000 } from './migrations/1715800000000-InventoryPricingEnhancements';
import { IdentityDelegationIntegration1715900000000 } from './migrations/1715900000000-IdentityDelegationIntegration';
import { OperationalFoundations1716000000000 } from './migrations/1716000000000-OperationalFoundations';
import { RuntimeSchemaAlignment1716100000000 } from './migrations/1716100000000-RuntimeSchemaAlignment';
import { PromotionsModule1716200000000 } from './migrations/1716200000000-PromotionsModule';
import { InventoryIntelligencePlatform1716300000000 } from './migrations/1716300000000-InventoryIntelligencePlatform';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
  username: process.env.DATABASE_USERNAME ?? 'postgres',
  password: process.env.DATABASE_PASSWORD ?? 'postgres',
  database: process.env.DATABASE_NAME ?? 'outreach_bakery',
  entities: DATABASE_ENTITIES,
  migrations: [
    InitialSchema1715600000000,
    AddOutreachModule1715700000000,
    InventoryPricingEnhancements1715800000000,
    IdentityDelegationIntegration1715900000000,
    OperationalFoundations1716000000000,
    RuntimeSchemaAlignment1716100000000,
    PromotionsModule1716200000000,
    InventoryIntelligencePlatform1716300000000,
  ],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
  ssl:
    (process.env.DATABASE_SSL ?? 'false') === 'true'
      ? { rejectUnauthorized: false }
      : false,
  extra: {
    max: parseInt(process.env.DATABASE_POOL_SIZE ?? '10', 10),
    connectionTimeoutMillis: parseInt(
      process.env.DATABASE_CONNECTION_TIMEOUT_MS ?? '5000',
      10,
    ),
    application_name: process.env.APP_NAME ?? 'Bakestake Backend',
  },
});

export default AppDataSource;
