import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { DATABASE_ENTITIES } from '../config/database.config';
import { InitialSchema1715600000000 } from './migrations/1715600000000-InitialSchema';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
  username: process.env.DATABASE_USERNAME ?? 'postgres',
  password: process.env.DATABASE_PASSWORD ?? 'postgres',
  database: process.env.DATABASE_NAME ?? 'outreach_bakery',
  entities: DATABASE_ENTITIES,
  migrations: [InitialSchema1715600000000],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
});

export default AppDataSource;
