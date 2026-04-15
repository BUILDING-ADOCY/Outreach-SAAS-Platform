# Security

## Identity boundary

This backend does not own passwords, verification tokens, or session truth. `bakestake-identity` is the source of truth for:

- login and logout
- invite issuance and acceptance
- step-up verification
- email and password recovery
- role and organization membership

`JwtAuthGuard` validates browser session context against the identity service and falls back to a short Redis cache only when the last known session is still valid.

## Request hardening

- Helmet is enabled by default.
- CORS is environment-driven and defaults to localhost only outside production.
- Auth endpoints are rate-limited through Redis-backed middleware.
- Validation uses `whitelist`, `transform`, and rejection of unexpected fields.
- Errors are normalized through `HttpExceptionFilter`.
- Response payloads are wrapped by the transform interceptor for consistent success formatting.

## Sensitive action controls

- Step-up verification is enforced for high-risk operations through the identity service.
- Publish eligibility checks are delegated before a bakery can be published.
- Stripe-style webhook requests require HMAC signature verification.
- Idempotency is required on create/refund-style endpoints to prevent replay and double charge scenarios.

## Logging and PII policy

- Correlation ids are included in request logs and audit records.
- Sensitive tokens and raw credentials are not logged.
- 5xx errors log stack traces server-side only.
- Audit events store before/after summaries, not raw secrets.
