"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.identityConfig = void 0;
const config_1 = require("@nestjs/config");
exports.identityConfig = (0, config_1.registerAs)('identity', () => ({
    baseUrl: process.env.IDENTITY_BASE_URL ?? 'http://localhost:4001',
    internalApiKey: process.env.IDENTITY_INTERNAL_API_KEY ?? '',
    internalServiceName: process.env.IDENTITY_INTERNAL_SERVICE_NAME ?? 'bakestake-backend',
    sessionCookieName: process.env.IDENTITY_SESSION_COOKIE_NAME ?? 'bk_session',
    csrfCookieName: process.env.IDENTITY_CSRF_COOKIE_NAME ?? 'bk_csrf',
    requestTimeoutMs: parseInt(process.env.IDENTITY_REQUEST_TIMEOUT_MS ?? '5000', 10),
    cacheTtlSeconds: parseInt(process.env.IDENTITY_CACHE_TTL_SECONDS ?? '15', 10),
    requireStepUpForPublish: (process.env.IDENTITY_REQUIRE_STEP_UP_FOR_PUBLISH ?? 'false') === 'true',
}));
