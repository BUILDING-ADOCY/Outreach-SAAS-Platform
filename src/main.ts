import { mkdirSync } from 'fs';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import { json, urlencoded } from 'express';
import helmet from 'helmet';
import { IncomingMessage, ServerResponse } from 'http';
import { resolve } from 'path';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { buildValidationPipe } from './common/pipes/validation.pipe';
import { normalizeMediaPublicPath } from './modules/media/media-path.util';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });
  const logger = new Logger('Bootstrap');
  const configService = app.get(ConfigService);
  const appName = configService.get<string>('app.name', 'Bakestake Backend');
  const port = configService.get<number>('app.port', 3000);
  const host = configService.get<string>('app.host', '0.0.0.0');
  const apiPrefix = configService.get<string>('app.apiPrefix', 'api');
  const publicAppUrl = configService.get<string | null>(
    'app.publicAppUrl',
    null,
  );
  const swaggerEnabled = configService.get<boolean>('app.swaggerEnabled', true);
  const requestBodyLimit = configService.get<string>(
    'app.requestBodyLimit',
    '1mb',
  );
  const mediaUploadDir = configService.get<string>(
    'app.media.uploadDir',
    'storage/media',
  );
  const mediaPublicPath = normalizeMediaPublicPath(
    configService.get<string>('app.media.publicPath', '/uploads'),
  );
  const helmetEnabled = configService.get<boolean>('app.helmetEnabled', true);
  const compressionEnabled = configService.get<boolean>(
    'app.compressionEnabled',
    true,
  );
  const requestLoggingEnabled = configService.get<boolean>(
    'app.requestLoggingEnabled',
    true,
  );
  const corsAllowedOrigins = configService.get<string[]>(
    'app.cors.allowedOrigins',
    [],
  );
  const corsAllowCredentials = configService.get<boolean>(
    'app.cors.allowCredentials',
    true,
  );
  const corsAllowAll = configService.get<boolean>('app.cors.allowAll', false);
  const trustProxy = configService.get<boolean | number>(
    'app.trustProxy',
    false,
  );
  const expressApp = app.getHttpAdapter().getInstance() as {
    set(name: string, value: boolean | number): void;
    disable(name: string): void;
  };

  if (trustProxy) {
    expressApp.set('trust proxy', trustProxy);
  }

  expressApp.disable('x-powered-by');
  const resolvedMediaUploadDir = resolve(process.cwd(), mediaUploadDir);
  mkdirSync(resolvedMediaUploadDir, { recursive: true });
  app.useStaticAssets(resolvedMediaUploadDir, {
    prefix: `${mediaPublicPath}/`,
  });

  app.use(
    json({
      limit: requestBodyLimit,
      verify: (
        request: IncomingMessage & { rawBody?: Buffer },
        _response: ServerResponse<IncomingMessage>,
        buffer: Buffer,
      ) => {
        request.rawBody = Buffer.from(buffer);
      },
    }),
  );
  app.use(urlencoded({ extended: true, limit: requestBodyLimit }));

  if (helmetEnabled) {
    app.use(
      helmet({
        contentSecurityPolicy: swaggerEnabled ? false : undefined,
        crossOriginEmbedderPolicy: false,
      }),
    );
  }

  if (compressionEnabled) {
    app.use(compression());
  }

  app.setGlobalPrefix(apiPrefix);
  app.enableCors({
    origin: corsAllowAll
      ? true
      : (origin, callback) => {
          if (!origin || corsAllowedOrigins.includes(origin)) {
            callback(null, true);
            return;
          }

          callback(null, false);
        },
    credentials: corsAllowCredentials,
  });
  app.useGlobalPipes(buildValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(
    ...(requestLoggingEnabled ? [new LoggingInterceptor()] : []),
    new TransformInterceptor(),
  );

  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Outreach Bakery SaaS API')
      .setDescription('Multi-tenant bakery backend API')
      .setVersion('1.0.0')
      .addServer(
        publicAppUrl ??
          `http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`,
        'Current environment',
      )
      .addBearerAuth()
      .build();
    const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(`${apiPrefix}/docs`, app, swaggerDocument, {
      customSiteTitle: 'Outreach Bakery API Docs',
      jsonDocumentUrl: `${apiPrefix}/docs-json`,
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        docExpansion: 'list',
        filter: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
      },
    });
  }

  app.enableShutdownHooks();

  process.on('unhandledRejection', (reason) => {
    logger.error(
      `Unhandled rejection: ${reason instanceof Error ? reason.message : String(reason)}`,
      reason instanceof Error ? reason.stack : undefined,
    );
  });

  process.on('uncaughtException', (error) => {
    logger.error(`Uncaught exception: ${error.message}`, error.stack);
    process.exit(1);
  });

  await app.listen(port, host);

  logger.log(`${appName} is running on http://${host}:${port}/${apiPrefix}`);
}

void bootstrap().catch((error: unknown) => {
  const logger = new Logger('Bootstrap');
  logger.error(
    `Application failed to start: ${error instanceof Error ? error.message : String(error)}`,
    error instanceof Error ? error.stack : undefined,
  );
  process.exit(1);
});
