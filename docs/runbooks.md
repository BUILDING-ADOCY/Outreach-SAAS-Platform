# Runbooks

## Backend will not boot

1. Run `npm run build`.
2. Validate env with `.env.production.example` as the reference.
3. Check database connectivity and Redis reachability.
4. Run `npm run migration:run` or `npm run migration:run:prod`.
5. Retry with `npm run start:prod`.

## Readiness fails

Check `/api/health/ready` and inspect the failing dependency:

- `database`: verify migrations, network, credentials, SSL mode
- `redis`: verify host, password, and TLS mode
- `identity`: verify `IDENTITY_BASE_URL` and internal API key

## Queue backlog grows

1. Check `/api/metrics` for `bakestack_queue_depth`.
2. Confirm `ENABLE_QUEUE_WORKERS=true` where in-process workers are expected.
3. Inspect the dead-letter queue payloads in Redis.
4. Replay or requeue jobs after fixing the root cause.

## Webhook failures spike

1. Verify `STRIPE_WEBHOOK_SECRET`.
2. Confirm raw body handling is intact and no reverse proxy is mutating request bodies.
3. Inspect `payment_webhook_events` for repeated failures.
4. Re-deliver failed provider events only after idempotency and signature issues are fixed.

## Bad migration deployed

1. Stop write traffic.
2. Run `npm run migration:revert:prod` only if the migration is reversible and the data impact is understood.
3. If not reversible, restore from the latest verified backup and redeploy the previous release.
