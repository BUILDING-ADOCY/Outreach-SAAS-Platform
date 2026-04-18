import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import appConfig from './config/app.config';
import { databaseConfig, getTypeOrmConfig } from './config/database.config';
import { validateEnvironment } from './config/env.validation';
import { identityConfig } from './config/identity.config';
import { jwtConfig } from './config/jwt.config';
import { observabilityConfig } from './config/observability.config';
import { queueConfig } from './config/queue.config';
import { redisConfig } from './config/redis.config';
import { CorrelationIdMiddleware } from './common/middleware/correlation-id.middleware';
import { QueueModule } from './infrastructure/queue/queue.module';
import { AuthRateLimitMiddleware } from './infrastructure/rate-limit/auth-rate-limit.middleware';
import { RedisModule } from './infrastructure/redis/redis.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { BakeryModule } from './modules/bakery/bakery.module';
import { CustomerModule } from './modules/customer/customer.module';
import { HealthModule } from './modules/health/health.module';
import { IdentityClientModule } from './modules/identity-client/identity-client.module';
import { IdempotencyModule } from './modules/idempotency/idempotency.module';
import { InventoryIntelligenceModule } from './modules/inventory-intelligence/inventory-intelligence.module';
import { LocationModule } from './modules/location/location.module';
import { MediaModule } from './modules/media/media.module';
import { MenuModule } from './modules/menu/menu.module';
import { NotificationModule } from './modules/notification/notification.module';
import { ObservabilityModule } from './modules/observability/observability.module';
import { OrderModule } from './modules/order/order.module';
import { OutreachModule } from './modules/outreach/outreach.module';
import { PaymentModule } from './modules/payment/payment.module';
import { PosModule } from './modules/pos/pos.module';
import { PromotionModule } from './modules/promotion/promotion.module';
import { OutboxModule } from './modules/outbox/outbox.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        `.env.${process.env.NODE_ENV ?? 'development'}.local`,
        `.env.${process.env.NODE_ENV ?? 'development'}`,
        '.env',
      ],
      load: [
        appConfig,
        databaseConfig,
        identityConfig,
        jwtConfig,
        observabilityConfig,
        queueConfig,
        redisConfig,
      ],
      validate: validateEnvironment,
      validationOptions: {
        abortEarly: false,
        allowUnknown: true,
      },
    }),
    AuditModule,
    IdempotencyModule,
    QueueModule,
    ObservabilityModule,
    RedisModule,
    TypeOrmModule.forRootAsync({
      useFactory: getTypeOrmConfig,
    }),
    AnalyticsModule,
    AuthModule,
    BakeryModule,
    CustomerModule,
    HealthModule,
    IdentityClientModule,
    InventoryIntelligenceModule,
    LocationModule,
    MediaModule,
    MenuModule,
    NotificationModule,
    OutboxModule,
    OrderModule,
    OutreachModule,
    PosModule,
    PaymentModule,
    PromotionModule,
  ],
  providers: [AuthRateLimitMiddleware],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(CorrelationIdMiddleware)
      .forRoutes({ path: '*path', method: RequestMethod.ALL });

    consumer
      .apply(AuthRateLimitMiddleware)
      .forRoutes(
        { path: 'auth/signup', method: RequestMethod.POST },
        { path: 'auth/login', method: RequestMethod.POST },
        { path: 'auth/verify-email/request', method: RequestMethod.POST },
        { path: 'auth/verify-email/confirm', method: RequestMethod.POST },
        { path: 'auth/password/forgot', method: RequestMethod.POST },
        { path: 'auth/password/reset', method: RequestMethod.POST },
        { path: 'identity/invites/accept', method: RequestMethod.POST },
      );
  }
}
