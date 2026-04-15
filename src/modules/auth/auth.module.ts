import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bakery } from '../bakery/entities/bakery.entity';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { IdentityClientModule } from '../identity-client/identity-client.module';
import { Location } from '../location/entities/location.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DevAuthController } from './dev-auth.controller';

const isDevelopment = (process.env.NODE_ENV ?? 'development') === 'development';

@Module({
  imports: [
    IdentityClientModule,
    JwtModule.register({}),
    TypeOrmModule.forFeature([Bakery, BakerySettings, Location]),
  ],
  controllers: [AuthController, ...(isDevelopment ? [DevAuthController] : [])],
  providers: [AuthService],
  exports: [AuthService, JwtModule, TypeOrmModule],
})
export class AuthModule {}
