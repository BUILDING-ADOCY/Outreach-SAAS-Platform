import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Bakery } from '../bakery/entities/bakery.entity';
import { Product } from '../menu/entities/product.entity';
import { BakeryIdentityMember } from './entities/bakery-identity-member.entity';
import { BusinessAuditService } from './business-audit.service';
import { IdentityCacheService } from './identity-cache.service';
import { IdentityAdminController } from './identity-admin.controller';
import { IdentityAdminService } from './identity-admin.service';
import { IdentityClientService } from './identity-client.service';
import { IdentityDomainSyncService } from './identity-domain-sync.service';
import { IdentityHealthController } from './identity-health.controller';
import { IdentityHttpService } from './identity-http.service';
import { IdentityPublicController } from './identity-public.controller';

@Global()
@Module({
  imports: [
    RedisModule,
    TypeOrmModule.forFeature([
      Bakery,
      BakerySettings,
      BakeryIdentityMember,
      Product,
    ]),
  ],
  controllers: [
    IdentityAdminController,
    IdentityHealthController,
    IdentityPublicController,
  ],
  providers: [
    IdentityHttpService,
    IdentityClientService,
    IdentityCacheService,
    IdentityDomainSyncService,
    BusinessAuditService,
    IdentityAdminService,
  ],
  exports: [
    IdentityHttpService,
    IdentityClientService,
    IdentityCacheService,
    IdentityDomainSyncService,
    BusinessAuditService,
    IdentityAdminService,
    TypeOrmModule,
  ],
})
export class IdentityClientModule {}
