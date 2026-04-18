import * as Joi from 'joi';

type EnvironmentShape = Record<string, string | number | boolean | undefined>;

export const envValidationSchema = Joi.object({
  APP_NAME: Joi.string().trim().default('Bakestake Backend'),
  API_PREFIX: Joi.string().trim().default('api'),
  HOST: Joi.string().trim().default('0.0.0.0'),
  PORT: Joi.number().port().default(3000),
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  PUBLIC_APP_URL: Joi.string().uri().optional(),
  ENABLE_SWAGGER: Joi.boolean().optional(),
  TRUST_PROXY: Joi.alternatives()
    .try(Joi.boolean(), Joi.number().integer().min(0), Joi.string().trim())
    .default(false),
  REQUEST_BODY_LIMIT: Joi.string().trim().default('1mb'),
  HELMET_ENABLED: Joi.boolean().default(true),
  COMPRESSION_ENABLED: Joi.boolean().default(true),
  CORS_ALLOWED_ORIGINS: Joi.string().allow('').optional(),
  CORS_ORIGIN: Joi.string().allow('').optional(),
  CORS_ALLOW_CREDENTIALS: Joi.boolean().default(true),
  CORS_ALLOW_ALL: Joi.boolean().default(false),
  ENABLE_REQUEST_LOGGING: Joi.boolean().default(true),
  MEDIA_UPLOAD_DIR: Joi.string().trim().default('storage/media'),
  MEDIA_PUBLIC_PATH: Joi.string().trim().default('/uploads'),
  MEDIA_MAX_UPLOAD_SIZE_BYTES: Joi.number().integer().min(1).default(10485760),
  DATABASE_HOST: Joi.string().trim().required(),
  DATABASE_PORT: Joi.number().port().required(),
  DATABASE_USERNAME: Joi.string().trim().required(),
  DATABASE_PASSWORD: Joi.string().allow('').required(),
  DATABASE_NAME: Joi.string().trim().required(),
  DATABASE_SSL: Joi.boolean().default(false),
  DATABASE_POOL_SIZE: Joi.number().integer().min(1).default(10),
  DATABASE_CONNECTION_TIMEOUT_MS: Joi.number()
    .integer()
    .min(1000)
    .default(5000),
  DATABASE_RETRY_ATTEMPTS: Joi.number().integer().min(0).default(3),
  DATABASE_RETRY_DELAY_MS: Joi.number().integer().min(100).default(1500),
  IDENTITY_BASE_URL: Joi.string().uri().required(),
  IDENTITY_BASE_URL_DOCKER: Joi.string().uri().optional(),
  IDENTITY_INTERNAL_API_KEY: Joi.string().trim().min(16).required(),
  IDENTITY_INTERNAL_SERVICE_NAME: Joi.string()
    .trim()
    .default('bakestake-backend'),
  IDENTITY_SESSION_COOKIE_NAME: Joi.string().trim().default('bk_session'),
  IDENTITY_CSRF_COOKIE_NAME: Joi.string().trim().default('bk_csrf'),
  IDENTITY_REQUEST_TIMEOUT_MS: Joi.number().integer().min(1000).default(5000),
  IDENTITY_CACHE_TTL_SECONDS: Joi.number().integer().min(1).default(15),
  IDENTITY_REQUIRE_STEP_UP_FOR_PUBLISH: Joi.boolean().default(false),
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRES_IN: Joi.string().trim().default('1d'),
  REDIS_HOST: Joi.string().trim().required(),
  REDIS_PORT: Joi.number().port().required(),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  REDIS_DB: Joi.number().integer().min(0).default(0),
  REDIS_TLS: Joi.boolean().default(false),
  THROTTLE_AUTH_TTL_SECONDS: Joi.number().integer().min(1).default(60),
  THROTTLE_AUTH_LIMIT: Joi.number().integer().min(1).default(20),
  IDEMPOTENCY_TTL_HOURS: Joi.number().integer().min(1).default(24),
  ENABLE_QUEUE_WORKERS: Joi.boolean().default(true),
  QUEUE_DEFAULT_ATTEMPTS: Joi.number().integer().min(1).default(3),
  QUEUE_DEFAULT_BACKOFF_MS: Joi.number().integer().min(100).default(5000),
  METRICS_ENABLED: Joi.boolean().default(true),
  OTEL_SERVICE_NAME: Joi.string().trim().default('bakestake-backend'),
  STRIPE_WEBHOOK_SECRET: Joi.string().allow('').optional(),
  IDENTITY_SEED_ORGANIZATION_ID: Joi.string().trim().optional(),
  RUN_MIGRATIONS_ON_BOOT: Joi.boolean().default(false),
}).unknown(true);

function normalizeEnvironment(raw: EnvironmentShape): EnvironmentShape {
  const normalized = {
    ...raw,
  };

  if (!normalized.CORS_ALLOWED_ORIGINS && normalized.CORS_ORIGIN) {
    normalized.CORS_ALLOWED_ORIGINS = normalized.CORS_ORIGIN;
  }

  if (normalized.ENABLE_SWAGGER === undefined) {
    normalized.ENABLE_SWAGGER = normalized.NODE_ENV !== 'production';
  }

  if (!normalized.CORS_ALLOWED_ORIGINS && !normalized.CORS_ALLOW_ALL) {
    normalized.CORS_ALLOWED_ORIGINS =
      normalized.NODE_ENV === 'production'
        ? ''
        : 'http://localhost:3000,http://localhost:3001,http://localhost';
  }

  return normalized;
}

export function validateEnvironment(config: Record<string, unknown>) {
  const normalized = normalizeEnvironment(config as EnvironmentShape);
  const validationResult = envValidationSchema.validate(normalized, {
    abortEarly: false,
    convert: true,
  });

  if (validationResult.error) {
    throw new Error(
      `Config validation error: ${validationResult.error.message}`,
    );
  }

  const validated = validationResult.value as EnvironmentShape;

  if (
    validated.NODE_ENV === 'production' &&
    !validated.CORS_ALLOW_ALL &&
    !String(validated.CORS_ALLOWED_ORIGINS ?? '').trim()
  ) {
    throw new Error(
      'Config validation error: "CORS_ALLOWED_ORIGINS" (or "CORS_ORIGIN") is required in production unless "CORS_ALLOW_ALL" is true',
    );
  }

  return validated;
}
