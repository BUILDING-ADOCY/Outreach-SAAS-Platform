# Incident Response

## Severity guide

- `SEV-1`: checkout, auth validation, or payment processing broadly unavailable
- `SEV-2`: one major dependency degraded or a single merchant workflow blocked
- `SEV-3`: partial feature loss with safe workaround

## First 15 minutes

1. Capture the failing request ids or correlation ids.
2. Check `/api/health/ready` and `/api/metrics`.
3. Identify whether the blast radius is auth, database, Redis, queue, or external provider.
4. Freeze non-essential deploys until the impact is understood.

## Containment

- Disable publish or payment entry points if incorrect writes are occurring.
- Drain or pause workers if poison jobs are saturating retries.
- Rotate compromised secrets immediately and invalidate sessions upstream in the identity service when needed.

## Recovery

- Restore dependency health first.
- Replay idempotent provider/webhook events where safe.
- Verify order, payment, and inventory consistency before reopening traffic.

## Post-incident

- Document timeline, root cause, blast radius, and corrective actions.
- Add regression tests for the triggering case.
- Update the relevant runbook or ADR if the mitigation changed architecture decisions.
