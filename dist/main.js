"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = require("fs");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const compression_1 = __importDefault(require("compression"));
const express_1 = require("express");
const helmet_1 = __importDefault(require("helmet"));
const path_1 = require("path");
const app_module_1 = require("./app.module");
const http_exception_filter_1 = require("./common/filters/http-exception.filter");
const logging_interceptor_1 = require("./common/interceptors/logging.interceptor");
const transform_interceptor_1 = require("./common/interceptors/transform.interceptor");
const validation_pipe_1 = require("./common/pipes/validation.pipe");
const media_path_util_1 = require("./modules/media/media-path.util");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule, {
        bufferLogs: true,
        bodyParser: false,
    });
    const logger = new common_1.Logger('Bootstrap');
    const configService = app.get(config_1.ConfigService);
    const appName = configService.get('app.name', 'Bakestake Backend');
    const port = configService.get('app.port', 3000);
    const host = configService.get('app.host', '0.0.0.0');
    const apiPrefix = configService.get('app.apiPrefix', 'api');
    const publicAppUrl = configService.get('app.publicAppUrl', null);
    const swaggerEnabled = configService.get('app.swaggerEnabled', true);
    const requestBodyLimit = configService.get('app.requestBodyLimit', '1mb');
    const mediaUploadDir = configService.get('app.media.uploadDir', 'storage/media');
    const mediaPublicPath = (0, media_path_util_1.normalizeMediaPublicPath)(configService.get('app.media.publicPath', '/uploads'));
    const helmetEnabled = configService.get('app.helmetEnabled', true);
    const compressionEnabled = configService.get('app.compressionEnabled', true);
    const requestLoggingEnabled = configService.get('app.requestLoggingEnabled', true);
    const corsAllowedOrigins = configService.get('app.cors.allowedOrigins', []);
    const corsAllowCredentials = configService.get('app.cors.allowCredentials', true);
    const corsAllowAll = configService.get('app.cors.allowAll', false);
    const trustProxy = configService.get('app.trustProxy', false);
    const expressApp = app.getHttpAdapter().getInstance();
    if (trustProxy) {
        expressApp.set('trust proxy', trustProxy);
    }
    expressApp.disable('x-powered-by');
    const resolvedMediaUploadDir = (0, path_1.resolve)(process.cwd(), mediaUploadDir);
    (0, fs_1.mkdirSync)(resolvedMediaUploadDir, { recursive: true });
    app.useStaticAssets(resolvedMediaUploadDir, {
        prefix: `${mediaPublicPath}/`,
    });
    app.use((0, express_1.json)({
        limit: requestBodyLimit,
        verify: (request, _response, buffer) => {
            request.rawBody = Buffer.from(buffer);
        },
    }));
    app.use((0, express_1.urlencoded)({ extended: true, limit: requestBodyLimit }));
    if (helmetEnabled) {
        app.use((0, helmet_1.default)({
            contentSecurityPolicy: swaggerEnabled ? false : undefined,
            crossOriginEmbedderPolicy: false,
        }));
    }
    if (compressionEnabled) {
        app.use((0, compression_1.default)());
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
    app.useGlobalPipes((0, validation_pipe_1.buildValidationPipe)());
    app.useGlobalFilters(new http_exception_filter_1.HttpExceptionFilter());
    app.useGlobalInterceptors(...(requestLoggingEnabled ? [new logging_interceptor_1.LoggingInterceptor()] : []), new transform_interceptor_1.TransformInterceptor());
    if (swaggerEnabled) {
        const swaggerConfig = new swagger_1.DocumentBuilder()
            .setTitle('Outreach Bakery SaaS API')
            .setDescription('Multi-tenant bakery backend API')
            .setVersion('1.0.0')
            .addServer(publicAppUrl ??
            `http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`, 'Current environment')
            .addBearerAuth()
            .build();
        const swaggerDocument = swagger_1.SwaggerModule.createDocument(app, swaggerConfig);
        swagger_1.SwaggerModule.setup(`${apiPrefix}/docs`, app, swaggerDocument, {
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
        logger.error(`Unhandled rejection: ${reason instanceof Error ? reason.message : String(reason)}`, reason instanceof Error ? reason.stack : undefined);
    });
    process.on('uncaughtException', (error) => {
        logger.error(`Uncaught exception: ${error.message}`, error.stack);
        process.exit(1);
    });
    await app.listen(port, host);
    logger.log(`${appName} is running on http://${host}:${port}/${apiPrefix}`);
}
void bootstrap().catch((error) => {
    const logger = new common_1.Logger('Bootstrap');
    logger.error(`Application failed to start: ${error instanceof Error ? error.message : String(error)}`, error instanceof Error ? error.stack : undefined);
    process.exit(1);
});
