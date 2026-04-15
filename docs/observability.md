# Observability

## Available endpoints

- `GET /api/health/live`
- `GET /api/health/ready`
- `GET /api/health`
- `GET /api/metrics`

`/api/metrics` is disabled when `METRICS_ENABLED=false`.

## Current telemetry

### Structured logs

`LoggingInterceptor` emits JSON log lines for completed and failed HTTP requests with:

- method
- path
- status code
- duration
- correlation id
- IP
- authenticated user id when present

### Prometheus metrics

The backend publishes:

- `bakestack_http_request_duration_ms`
- `bakestack_http_requests_total`
- `bakestack_idempotency_events_total`
- `bakestack_payment_webhook_events_total`
- `bakestack_order_creation_failures_total`
- `bakestack_queue_depth`

### Trace hooks

`ObservabilityService.trace()` wraps high-risk payment flows and can be connected to a real OpenTelemetry SDK exporter without changing the service API.

## Minimum alert set

- Spike in `bakestack_payment_webhook_events_total{outcome="failed"}`
- Sustained queue growth in `bakestack_queue_depth`
- Sustained order creation failures
- Repeated readiness failures for identity, Redis, or database
- Sudden increase in auth rate-limit responses
