"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const typeorm_1 = require("typeorm");
const database_config_1 = require("../config/database.config");
const _1715600000000_InitialSchema_1 = require("./migrations/1715600000000-InitialSchema");
const _1715700000000_AddOutreachModule_1 = require("./migrations/1715700000000-AddOutreachModule");
const _1715800000000_InventoryPricingEnhancements_1 = require("./migrations/1715800000000-InventoryPricingEnhancements");
const _1715900000000_IdentityDelegationIntegration_1 = require("./migrations/1715900000000-IdentityDelegationIntegration");
const _1716000000000_OperationalFoundations_1 = require("./migrations/1716000000000-OperationalFoundations");
const _1716100000000_RuntimeSchemaAlignment_1 = require("./migrations/1716100000000-RuntimeSchemaAlignment");
const _1716200000000_PromotionsModule_1 = require("./migrations/1716200000000-PromotionsModule");
const _1716300000000_InventoryIntelligencePlatform_1 = require("./migrations/1716300000000-InventoryIntelligencePlatform");
const AppDataSource = new typeorm_1.DataSource({
    type: 'postgres',
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
    username: process.env.DATABASE_USERNAME ?? 'postgres',
    password: process.env.DATABASE_PASSWORD ?? 'postgres',
    database: process.env.DATABASE_NAME ?? 'outreach_bakery',
    entities: database_config_1.DATABASE_ENTITIES,
    migrations: [
        _1715600000000_InitialSchema_1.InitialSchema1715600000000,
        _1715700000000_AddOutreachModule_1.AddOutreachModule1715700000000,
        _1715800000000_InventoryPricingEnhancements_1.InventoryPricingEnhancements1715800000000,
        _1715900000000_IdentityDelegationIntegration_1.IdentityDelegationIntegration1715900000000,
        _1716000000000_OperationalFoundations_1.OperationalFoundations1716000000000,
        _1716100000000_RuntimeSchemaAlignment_1.RuntimeSchemaAlignment1716100000000,
        _1716200000000_PromotionsModule_1.PromotionsModule1716200000000,
        _1716300000000_InventoryIntelligencePlatform_1.InventoryIntelligencePlatform1716300000000,
    ],
    synchronize: false,
    logging: process.env.NODE_ENV === 'development',
    ssl: (process.env.DATABASE_SSL ?? 'false') === 'true'
        ? { rejectUnauthorized: false }
        : false,
    extra: {
        max: parseInt(process.env.DATABASE_POOL_SIZE ?? '10', 10),
        connectionTimeoutMillis: parseInt(process.env.DATABASE_CONNECTION_TIMEOUT_MS ?? '5000', 10),
        application_name: process.env.APP_NAME ?? 'Bakestake Backend',
    },
});
exports.default = AppDataSource;
