# Outreach Bakery Backend

Production-grade multi-tenant bakery SaaS backend built with NestJS, TypeORM, PostgreSQL, Redis, JWT authentication, and role-based access control.

## Features

- Bakery-scoped multi-tenancy with `BakeryGuard`
- JWT auth with owner registration, login, local/jwt strategies, and RBAC
- Bakery profile and settings management
- Menu categories, products, variants, public menu access, and admin menu APIs
- Customer CRUD with search and order history
- Order creation with server-side totals, inventory-aware variant adjustments, and status workflows
- Payment intents, verification, refunds, and provider strategy resolution
- Media asset metadata management with storage adapter abstraction
- Notification service with welcome/order email templates
- Analytics with Redis-backed caching
- Swagger at `/api/docs`

## Project Structure

The implementation follows the requested `src/common`, `src/config`, `src/modules`, `src/database`, and `docker` layout.

## Environment

Create `.env` from `.env.example` and provide:

- `PORT`
- `NODE_ENV`
- `DATABASE_HOST`
- `DATABASE_PORT`
- `DATABASE_USERNAME`
- `DATABASE_PASSWORD`
- `DATABASE_NAME`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `REDIS_HOST`
- `REDIS_PORT`

## Local Setup

```bash
npm install
cp .env.example .env
npm run migration:run
npm run seed
npm run start:dev
```

## Production Build

```bash
npm install
npm run build
npm run start:prod
```

## Docker

Development stack:

```bash
docker compose -f docker-compose.dev.yml up --build
```

Production-style stack:

```bash
docker compose up --build
```

## Useful Commands

```bash
npm run build
npm run typecheck
npm run test:smoke
npm run migration:run
npm run migration:revert
npm run seed
```

## Smoke Testing

Run an end-to-end backend smoke test against a running instance:

```bash
npm run test:smoke
```

Useful options:

```bash
SMOKE_BASE_URL=http://localhost:3000 npm run test:smoke
SMOKE_SKIP_CHECKOUT=1 npm run test:smoke
SMOKE_KEEP_TEMP=1 npm run test:smoke
```

Notes:

- default base URL is `http://localhost`, which matches the Docker + Nginx setup
- the script logs in with the seeded owner account by default
- it creates and cleans up temporary category/product/customer records
- when checkout is enabled, it also creates an order and payment record for verification

## Seed Credentials

- Bakery slug: `sweet-crumbs`
- Owner email: `owner@sweetcrumbs.test`
- Owner password: `Bakery123`
# Outreach-SAAS-Platform
