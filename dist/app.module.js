"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const app_config_1 = __importDefault(require("./config/app.config"));
const database_config_1 = require("./config/database.config");
const env_validation_1 = require("./config/env.validation");
const identity_config_1 = require("./config/identity.config");
const jwt_config_1 = require("./config/jwt.config");
const observability_config_1 = require("./config/observability.config");
const queue_config_1 = require("./config/queue.config");
const redis_config_1 = require("./config/redis.config");
const correlation_id_middleware_1 = require("./common/middleware/correlation-id.middleware");
const queue_module_1 = require("./infrastructure/queue/queue.module");
const auth_rate_limit_middleware_1 = require("./infrastructure/rate-limit/auth-rate-limit.middleware");
const redis_module_1 = require("./infrastructure/redis/redis.module");
const analytics_module_1 = require("./modules/analytics/analytics.module");
const audit_module_1 = require("./modules/audit/audit.module");
const auth_module_1 = require("./modules/auth/auth.module");
const bakery_module_1 = require("./modules/bakery/bakery.module");
const customer_module_1 = require("./modules/customer/customer.module");
const health_module_1 = require("./modules/health/health.module");
const identity_client_module_1 = require("./modules/identity-client/identity-client.module");
const idempotency_module_1 = require("./modules/idempotency/idempotency.module");
const inventory_intelligence_module_1 = require("./modules/inventory-intelligence/inventory-intelligence.module");
const location_module_1 = require("./modules/location/location.module");
const media_module_1 = require("./modules/media/media.module");
const menu_module_1 = require("./modules/menu/menu.module");
const notification_module_1 = require("./modules/notification/notification.module");
const observability_module_1 = require("./modules/observability/observability.module");
const order_module_1 = require("./modules/order/order.module");
const outreach_module_1 = require("./modules/outreach/outreach.module");
const payment_module_1 = require("./modules/payment/payment.module");
const pos_module_1 = require("./modules/pos/pos.module");
const promotion_module_1 = require("./modules/promotion/promotion.module");
const outbox_module_1 = require("./modules/outbox/outbox.module");
let AppModule = class AppModule {
    configure(consumer) {
        consumer
            .apply(correlation_id_middleware_1.CorrelationIdMiddleware)
            .forRoutes({ path: '*path', method: common_1.RequestMethod.ALL });
        consumer
            .apply(auth_rate_limit_middleware_1.AuthRateLimitMiddleware)
            .forRoutes({ path: 'auth/signup', method: common_1.RequestMethod.POST }, { path: 'auth/login', method: common_1.RequestMethod.POST }, { path: 'auth/verify-email/request', method: common_1.RequestMethod.POST }, { path: 'auth/verify-email/confirm', method: common_1.RequestMethod.POST }, { path: 'auth/password/forgot', method: common_1.RequestMethod.POST }, { path: 'auth/password/reset', method: common_1.RequestMethod.POST }, { path: 'identity/invites/accept', method: common_1.RequestMethod.POST });
    }
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: [
                    `.env.${process.env.NODE_ENV ?? 'development'}.local`,
                    `.env.${process.env.NODE_ENV ?? 'development'}`,
                    '.env',
                ],
                load: [
                    app_config_1.default,
                    database_config_1.databaseConfig,
                    identity_config_1.identityConfig,
                    jwt_config_1.jwtConfig,
                    observability_config_1.observabilityConfig,
                    queue_config_1.queueConfig,
                    redis_config_1.redisConfig,
                ],
                validate: env_validation_1.validateEnvironment,
                validationOptions: {
                    abortEarly: false,
                    allowUnknown: true,
                },
            }),
            audit_module_1.AuditModule,
            idempotency_module_1.IdempotencyModule,
            queue_module_1.QueueModule,
            observability_module_1.ObservabilityModule,
            redis_module_1.RedisModule,
            typeorm_1.TypeOrmModule.forRootAsync({
                useFactory: database_config_1.getTypeOrmConfig,
            }),
            analytics_module_1.AnalyticsModule,
            auth_module_1.AuthModule,
            bakery_module_1.BakeryModule,
            customer_module_1.CustomerModule,
            health_module_1.HealthModule,
            identity_client_module_1.IdentityClientModule,
            inventory_intelligence_module_1.InventoryIntelligenceModule,
            location_module_1.LocationModule,
            media_module_1.MediaModule,
            menu_module_1.MenuModule,
            notification_module_1.NotificationModule,
            outbox_module_1.OutboxModule,
            order_module_1.OrderModule,
            outreach_module_1.OutreachModule,
            pos_module_1.PosModule,
            payment_module_1.PaymentModule,
            promotion_module_1.PromotionModule,
        ],
        providers: [auth_rate_limit_middleware_1.AuthRateLimitMiddleware],
    })
], AppModule);
