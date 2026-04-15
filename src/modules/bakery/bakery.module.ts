import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IdentityClientModule } from '../identity-client/identity-client.module';
import { BakeryController } from './bakery.controller';
import { BakeryService } from './bakery.service';
import { BakerySettings } from './entities/bakery-settings.entity';
import { Bakery } from './entities/bakery.entity';

@Module({
  imports: [
    IdentityClientModule,
    TypeOrmModule.forFeature([Bakery, BakerySettings]),
  ],
  controllers: [BakeryController],
  providers: [BakeryService],
  exports: [BakeryService, TypeOrmModule],
})
export class BakeryModule {}
