# Production Deployment Notes

## Recommended rollout shape

1. Build the release artifact.
2. Run database migrations explicitly.
3. Start the application.
4. Check `/api/health/ready`.
5. Switch traffic only after readiness is green.

## Safe deployment checklist

- Keep PostgreSQL backups before running migrations.
- Do not couple deploy and migration rollback into the same automated step.
- Keep the identity service deployed and healthy before promoting this backend.
- Validate `CORS_ALLOWED_ORIGINS` before starting in production.
- Disable Swagger in production unless there is a deliberate operator need.

## Rollback guidance

- Application rollback is safe only if the new release does not apply irreversible migrations.
- For destructive schema changes, use expand-and-contract migrations instead of direct column drops.
- Keep at least one previous build artifact available on the server.

## Suggested Ubuntu flow

```bash
nvm use 20
npm ci
npm run build
npm run migration:run:prod
pm2 start ecosystem.config.cjs --env production
curl -fsS http://127.0.0.1:3000/api/health/ready
```

## Docker flow

```bash
docker compose up -d --build postgres redis
docker compose run --rm app node dist/src/database/run-migrations.js
docker compose up -d --build app nginx
curl -fsS http://127.0.0.1/api/health/ready
```
