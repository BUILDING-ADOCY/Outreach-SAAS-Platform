"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = () => ({
    app: {
        name: process.env.APP_NAME ?? 'Bakestake Backend',
        host: process.env.HOST ?? '0.0.0.0',
        port: parseInt(process.env.PORT ?? '3000', 10),
        nodeEnv: process.env.NODE_ENV ?? 'development',
        apiPrefix: process.env.API_PREFIX ?? 'api',
        publicAppUrl: process.env.PUBLIC_APP_URL ?? null,
        swaggerEnabled: (process.env.ENABLE_SWAGGER ?? 'true') === 'true',
        trustProxy: (() => {
            const value = process.env.TRUST_PROXY ?? 'false';
            if (/^\d+$/.test(value)) {
                return parseInt(value, 10);
            }
            return value === 'true';
        })(),
        requestBodyLimit: process.env.REQUEST_BODY_LIMIT ?? '1mb',
        helmetEnabled: (process.env.HELMET_ENABLED ?? 'true') === 'true',
        compressionEnabled: (process.env.COMPRESSION_ENABLED ?? 'true') === 'true',
        requestLoggingEnabled: (process.env.ENABLE_REQUEST_LOGGING ?? 'true') === 'true',
        authThrottleTtlSeconds: parseInt(process.env.THROTTLE_AUTH_TTL_SECONDS ?? '60', 10),
        authThrottleLimit: parseInt(process.env.THROTTLE_AUTH_LIMIT ?? '20', 10),
        idempotencyTtlHours: parseInt(process.env.IDEMPOTENCY_TTL_HOURS ?? '24', 10),
        cors: {
            allowedOrigins: (process.env.CORS_ALLOWED_ORIGINS ??
                process.env.CORS_ORIGIN ??
                '')
                .split(',')
                .map((value) => value.trim())
                .filter(Boolean),
            allowCredentials: (process.env.CORS_ALLOW_CREDENTIALS ?? 'true') === 'true',
            allowAll: (process.env.CORS_ALLOW_ALL ?? 'false') === 'true',
        },
        payments: {
            stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
        },
        media: {
            uploadDir: process.env.MEDIA_UPLOAD_DIR ?? 'storage/media',
            publicPath: process.env.MEDIA_PUBLIC_PATH ?? '/uploads',
            maxUploadSizeBytes: parseInt(process.env.MEDIA_MAX_UPLOAD_SIZE_BYTES ?? '10485760', 10),
        },
    },
});
