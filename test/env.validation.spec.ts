import { validateEnvironment } from '../src/config/env.validation';

describe('validateEnvironment', () => {
  const baseEnvironment = {
    DATABASE_HOST: 'localhost',
    DATABASE_PORT: '5432',
    DATABASE_USERNAME: 'postgres',
    DATABASE_PASSWORD: 'postgres',
    DATABASE_NAME: 'outreach_bakery',
    IDENTITY_BASE_URL: 'http://localhost:4001',
    IDENTITY_INTERNAL_API_KEY: 'a_very_long_internal_api_key_value',
    JWT_SECRET: 'a_very_long_jwt_secret_that_is_over_32_chars',
    REDIS_HOST: 'localhost',
    REDIS_PORT: '6379',
  };

  it('applies safe development defaults', () => {
    const value = validateEnvironment({
      ...baseEnvironment,
      NODE_ENV: 'development',
    });

    expect(value.PORT).toBe(3000);
    expect(value.HOST).toBe('0.0.0.0');
    expect(value.CORS_ALLOWED_ORIGINS).toBe(
      'http://localhost:3000,http://localhost:3001,http://localhost',
    );
    expect(value.ENABLE_SWAGGER).toBe(true);
  });

  it('requires explicit CORS origins in production unless all origins are allowed', () => {
    expect(() =>
      validateEnvironment({
        ...baseEnvironment,
        NODE_ENV: 'production',
      }),
    ).toThrow(/CORS_ALLOWED_ORIGINS/);
  });

  it('rejects invalid or missing required values', () => {
    expect(() =>
      validateEnvironment({
        ...baseEnvironment,
        JWT_SECRET: 'short',
      }),
    ).toThrow(/JWT_SECRET/);
  });
});
