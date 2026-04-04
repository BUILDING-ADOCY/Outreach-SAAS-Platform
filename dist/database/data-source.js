"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const typeorm_1 = require("typeorm");
const database_config_1 = require("../config/database.config");
const _1715600000000_InitialSchema_1 = require("./migrations/1715600000000-InitialSchema");
const AppDataSource = new typeorm_1.DataSource({
    type: 'postgres',
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
    username: process.env.DATABASE_USERNAME ?? 'postgres',
    password: process.env.DATABASE_PASSWORD ?? 'postgres',
    database: process.env.DATABASE_NAME ?? 'outreach_bakery',
    entities: database_config_1.DATABASE_ENTITIES,
    migrations: [_1715600000000_InitialSchema_1.InitialSchema1715600000000],
    synchronize: false,
    logging: process.env.NODE_ENV === 'development',
});
exports.default = AppDataSource;
