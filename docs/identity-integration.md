# Identity Integration Contract

## Boundary

- Main backend trust boundary: no local password, token, OTP, or session ownership.
- Identity trust boundary: authentication, verification, organization membership, roles, invites, audit/security.
- Shared identifiers stored in the main backend:
  - `Bakery.identityOrganizationId`
  - `BakeryIdentityMember.identityUserId`
  - `BakeryIdentityMember.identityOrganizationId`
  - identity user references in media/inventory/outreach audit fields

## Main Backend Integration Points

- Session validation: `JwtAuthGuard` calls `GET /auth/session/validate`
- Role checks: `RolesGuard` calls `POST /internal/check-permission`
- Step-up checks: `StepUpGuard` and bakery service call `POST /internal/check-step-up`
- Publish checks: bakery publish flow calls `GET /stores/publish-eligibility/:organizationId`
- Invite orchestration:
  - create invite: `POST /invites`
  - accept invite: `POST /invites/accept`
  - member list/role change: organization routes through identity
- Dependency health: `GET /health`
- Domain sync:
  - `PATCH /internal/organizations/:organizationId/domain-state`
  - payload includes primary contacts, billing state, profile completeness, accepted terms, published product count

## Correlation

- Every backend request receives a correlation id through [`CorrelationIdMiddleware`](/Users/surajmahapatra/Desktop/OUTREACH%20BACKEND/src/common/middleware/correlation-id.middleware.ts).
- The identity client forwards the same id through `x-correlation-id`.
- Main backend emits business audit events through [`BusinessAuditService`](/Users/surajmahapatra/Desktop/OUTREACH%20BACKEND/src/modules/identity-client/business-audit.service.ts).
- Identity emits auth and security audit events in its own audit module.

## Runtime Expectations

- Identity user and organization ids are opaque strings, not UUIDs.
- Browser/admin requests should use the `bk_session` and `bk_csrf` cookies from identity.
- Protected mutations that proxy to identity must forward `x-csrf-token`.
- Main backend may cache validated session context briefly in Redis, but identity remains the source of truth.
