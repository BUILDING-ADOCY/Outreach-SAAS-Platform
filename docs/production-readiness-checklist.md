# Production Readiness Checklist

## Application

- Config validation fails fast on startup
- CORS is environment-driven
- Helmet and compression are enabled by default
- Request validation and normalized error handling are global
- Graceful shutdown hooks are enabled
- Swagger can be disabled in production

## Security

- Identity delegated to the security service
- Auth entry points rate-limited
- Sensitive actions support step-up verification
- Stripe webhook signatures verified
- Idempotency applied to high-risk writes
- Audit logs stored for sensitive business actions

## Operations

- Health endpoints available
- Prometheus-compatible metrics available
- Queue and dead-letter support in place
- Production env template present
- Docker and PM2 deployment paths present
- CI pipeline present for lint, typecheck, test, build, and container validation

## Still manual before go-live

- provision real TLS, DNS, and secret storage
- provision production Postgres backups and monitoring
- connect an OpenTelemetry exporter
- validate payment provider credentials in each environment
- complete identity-service production rollout and key rotation
