# API Versioning

## Current policy

The current deployed UI already targets `/api`, so the backend keeps `/api` as the stable prefix to avoid breaking working clients during the hardening phase.

## Contract baseline

- Current contract is treated as `v1`.
- Swagger documents the current `v1` surface under `/api/docs`.
- New breaking changes should be introduced behind a new versioned route family instead of mutating existing responses silently.

## Forward plan

When the frontend is ready for a coordinated cutover:

1. Add `/api/v1` aliases for the current controllers.
2. Keep `/api` in compatibility mode during the migration window.
3. Move clients to `/api/v1`.
4. Remove the compatibility layer only after traffic confirms no remaining `/api` dependence.
