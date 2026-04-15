# Idempotency

## Where it is enforced

`Idempotency-Key` is enforced on high-risk write endpoints including:

- public and admin order creation
- public and admin payment intent creation
- payment refunds
- manual inventory adjustments

## Storage model

Idempotency records are stored in PostgreSQL in `idempotency_keys` with:

- bakery scope
- actor identity reference
- request hash
- response body or error body
- status
- expiry

## Behaviour

- first request with a unique key starts processing
- repeated identical requests replay the stored response
- repeated requests with the same key but different payloads are rejected
- expiry is controlled by `IDEMPOTENCY_TTL_HOURS`
