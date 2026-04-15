import {
  BadRequestException,
  Body,
  Controller,
  Logger,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { UserRole } from '../../common/enums/user-role.enum';
import { Bakery } from '../bakery/entities/bakery.entity';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

/**
 * Development-only auth controller that bypasses the external identity service.
 * Issues local JWTs so every authenticated endpoint can be tested without
 * running bakestake-identity.
 *
 * These routes are only registered when NODE_ENV === 'development'.
 */
@ApiTags('Auth (Dev Bypass)')
@Controller('auth/dev')
export class DevAuthController {
  private readonly logger = new Logger(DevAuthController.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    @InjectRepository(Bakery)
    private readonly bakeryRepository: Repository<Bakery>,
    @InjectRepository(BakerySettings)
    private readonly bakerySettingsRepository: Repository<BakerySettings>,
  ) {}

  @ApiOperation({
    summary: '[DEV ONLY] Login without identity service',
    description:
      'Issues a local JWT for the bakery matching the given email. ' +
      'Only available in development mode. Use the returned access_token as ' +
      'a Bearer token to authenticate all protected endpoints.',
  })
  @ApiBody({ type: LoginDto })
  @ApiCreatedResponse({
    description: 'Dev login successful — JWT token returned.',
  })
  @Post('login')
  async devLogin(@Body() dto: LoginDto) {
    const bakery = await this.bakeryRepository.findOne({
      where: { email: dto.email },
      relations: { settings: true },
    });

    if (!bakery) {
      throw new BadRequestException(
        `No bakery found for email "${dto.email}". Run \`npm run seed\` first or use the dev signup endpoint.`,
      );
    }

    const token = await this.issueDevToken(bakery, dto.email);

    this.logger.warn(
      `DEV LOGIN: Issued local JWT for bakery "${bakery.name}" (${bakery.id}). ` +
        'This bypasses the identity service and must NOT be used in production.',
    );

    return {
      message: 'Dev login successful',
      data: {
        access_token: token,
        token_type: 'Bearer',
        user: {
          id: randomUUID(),
          email: dto.email,
          name: 'Dev User',
          role: UserRole.OWNER,
        },
        bakery: {
          id: bakery.id,
          name: bakery.name,
          slug: bakery.slug,
        },
        _dev_notice:
          'This token bypasses the identity service. Use it as a Bearer token in the Authorize dialog.',
      },
    };
  }

  @ApiOperation({
    summary: '[DEV ONLY] Signup without identity service',
    description:
      'Creates a bakery and bakery settings locally without calling the ' +
      'identity service. Returns a JWT for immediate authenticated access.',
  })
  @ApiBody({ type: RegisterDto })
  @ApiBearerAuth()
  @ApiCreatedResponse({
    description: 'Dev signup successful — bakery created and JWT returned.',
  })
  @Post('signup')
  async devSignup(@Body() dto: RegisterDto) {
    const existingBakery = await this.bakeryRepository.findOne({
      where: { email: dto.email },
    });

    if (existingBakery) {
      throw new BadRequestException(
        `Bakery with email "${dto.email}" already exists. Use the dev login endpoint instead.`,
      );
    }

    const slug = this.slugify(dto.bakeryName);

    const bakery = await this.bakeryRepository.save(
      this.bakeryRepository.create({
        name: dto.bakeryName,
        slug: await this.ensureUniqueSlug(slug),
        email: dto.email,
        phone: dto.phone,
        identityOrganizationId: `dev-org-${randomUUID()}`,
        isActive: true,
        isPublished: false,
        acceptedTermsAt: new Date(),
      }),
    );

    await this.bakerySettingsRepository.save(
      this.bakerySettingsRepository.create({
        bakeryId: bakery.id,
        currency: 'USD',
        timezone: 'UTC',
        orderPrefix: dto.bakeryName
          .replace(/[^a-zA-Z0-9]/g, '')
          .toUpperCase()
          .slice(0, 3)
          .padEnd(3, 'X'),
        allowOnlineOrders: true,
        allowCashOnDelivery: true,
        taxRate: 0,
      }),
    );

    const token = await this.issueDevToken(bakery, dto.email);

    this.logger.warn(
      `DEV SIGNUP: Created bakery "${bakery.name}" (${bakery.id}) locally. ` +
        'This bypasses the identity service and must NOT be used in production.',
    );

    return {
      message: 'Dev signup successful',
      data: {
        access_token: token,
        token_type: 'Bearer',
        user: {
          id: randomUUID(),
          email: dto.email,
          name: dto.ownerName,
          role: UserRole.OWNER,
        },
        bakery: {
          id: bakery.id,
          name: bakery.name,
          slug: bakery.slug,
        },
        _dev_notice:
          'Bakery created locally without the identity service. ' +
          'Use the access_token as a Bearer token in the Authorize dialog.',
      },
    };
  }

  private async issueDevToken(
    bakery: Bakery,
    email: string,
  ): Promise<string> {
    const payload = {
      sub: randomUUID(),
      email,
      bakeryId: bakery.id,
      bakerySlug: bakery.slug,
      identityOrganizationId: bakery.identityOrganizationId ?? `dev-org-${bakery.id}`,
      role: UserRole.OWNER,
      roles: [UserRole.OWNER],
      dev: true,
    };

    return this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>(
        'jwt.secret',
        'dev_jwt_secret_replace_in_production_env',
      ),
      expiresIn: '7d',
    });
  }

  private slugify(value: string): string {
    return (
      value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'bakery'
    );
  }

  private async ensureUniqueSlug(base: string): Promise<string> {
    let slug = base;
    let suffix = 1;

    while (await this.bakeryRepository.exists({ where: { slug } })) {
      suffix += 1;
      slug = `${base}-${suffix}`;
    }

    return slug;
  }
}
