import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { PaymentProvider } from '../../common/enums/payment-provider.enum';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { IdentityClientService } from '../identity-client/identity-client.service';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-request.interface';
import { UserRole } from '../../common/enums/user-role.enum';
import { Bakery } from '../bakery/entities/bakery.entity';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Location } from '../location/entities/location.entity';
import { IdentityServiceUnavailableError } from '../identity-client/errors/identity-client.error';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly identityClientService: IdentityClientService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    @InjectRepository(Bakery)
    private readonly bakeryRepository: Repository<Bakery>,
    @InjectRepository(BakerySettings)
    private readonly bakerySettingsRepository: Repository<BakerySettings>,
    @InjectRepository(Location)
    private readonly locationRepository: Repository<Location>,
  ) {}

  async register(registerDto: RegisterDto, correlationId?: string) {
    const [firstName, ...rest] = registerDto.ownerName.trim().split(/\s+/);

    return this.identityClientService.proxyPublicAuthRequest<{
      message: string;
    }>(
      '/auth/signup',
      {
        email: registerDto.email,
        password: registerDto.password,
        organizationName: registerDto.bakeryName,
        firstName,
        lastName: rest.join(' ') || undefined,
        phone: registerDto.phone,
      },
      correlationId,
    );
  }

  async login(loginDto: LoginDto, correlationId?: string) {
    try {
      return await this.identityClientService.proxyPublicAuthRequest<{
        user: Record<string, unknown>;
        session: Record<string, unknown>;
      }>('/auth/login', { ...loginDto }, correlationId);
    } catch (error) {
      // In development mode, fall back to local JWT when identity service is down
      if (
        this.isDevMode() &&
        (error instanceof IdentityServiceUnavailableError ||
          (error instanceof Error && error.message?.includes('unavailable')))
      ) {
        this.logger.warn(
          'Identity service unavailable — using dev-mode local login fallback',
        );
        return this.devLoginFallback(loginDto);
      }
      throw error;
    }
  }

  /**
   * Development-only fallback: look up the bakery by email and issue a
   * local JWT so the CRM can authenticate without the identity service.
   */
  private async devLoginFallback(
    loginDto: LoginDto,
  ): Promise<{ data: Record<string, unknown>; cookies: string[] }> {
    const { bakery, provisioned } = await this.findOrProvisionDevBakery(
      loginDto.email,
    );

    const userId = randomUUID();
    const token = await this.jwtService.signAsync(
      {
        sub: userId,
        email: loginDto.email,
        bakeryId: bakery.id,
        bakerySlug: bakery.slug,
        identityOrganizationId:
          bakery.identityOrganizationId ?? `dev-org-${bakery.id}`,
        role: UserRole.OWNER,
        roles: [UserRole.OWNER],
        dev: true,
      },
      {
        secret: this.configService.get<string>(
          'jwt.secret',
          'dev_jwt_secret_replace_in_production_env',
        ),
        expiresIn: '7d',
      },
    );

    this.logger.warn(
      `DEV LOGIN FALLBACK: Issued local JWT for bakery "${bakery.name}" (${bakery.id}). ` +
        'This bypasses the identity service and must NOT be used in production.',
    );

    return {
      data: {
        access_token: token,
        token_type: 'Bearer',
        user: {
          id: userId,
          email: loginDto.email,
          name: 'Dev User',
          role: UserRole.OWNER,
        },
        bakery: {
          id: bakery.id,
          name: bakery.name,
          slug: bakery.slug,
        },
        _dev_notice:
          `Identity service was unreachable. This token was issued locally and bypasses the identity service.${provisioned ? ' A local bakery workspace was created automatically for this email.' : ''}`,
      },
      cookies: this.buildDevCookies(token),
    };
  }

  private isDevMode(): boolean {
    return (
      (this.configService.get<string>('app.nodeEnv') ??
        process.env.NODE_ENV ??
        'development') === 'development'
    );
  }

  async logout(
    sessionToken: string,
    csrfToken: string | undefined,
    correlationId?: string,
  ) {
    try {
      return await this.identityClientService.proxySessionRequest<null>(
        '/auth/logout',
        'POST',
        sessionToken,
        csrfToken,
        correlationId,
      );
    } catch (error) {
      if (
        this.isDevMode() &&
        (error instanceof IdentityServiceUnavailableError ||
          (error instanceof Error && error.message?.includes('unavailable')))
      ) {
        return {
          data: null,
          cookies: this.buildExpiredDevCookies(),
        };
      }

      throw error;
    }
  }

  async logoutAll(
    sessionToken: string,
    csrfToken: string | undefined,
    correlationId?: string,
  ) {
    try {
      return await this.identityClientService.proxySessionRequest<null>(
        '/auth/logout-all',
        'POST',
        sessionToken,
        csrfToken,
        correlationId,
      );
    } catch (error) {
      if (
        this.isDevMode() &&
        (error instanceof IdentityServiceUnavailableError ||
          (error instanceof Error && error.message?.includes('unavailable')))
      ) {
        return {
          data: null,
          cookies: this.buildExpiredDevCookies(),
        };
      }

      throw error;
    }
  }

  getAuthenticatedProfile(user: AuthenticatedUser) {
    return {
      user,
    };
  }

  async requestEmailVerification(email: string, correlationId?: string) {
    return this.identityClientService.proxyPublicAuthRequest(
      '/auth/verify-email/request',
      { email },
      correlationId,
    );
  }

  async confirmEmailVerification(token: string, correlationId?: string) {
    return this.identityClientService.proxyPublicAuthRequest(
      '/auth/verify-email/confirm',
      { token },
      correlationId,
    );
  }

  async forgotPassword(email: string, correlationId?: string) {
    return this.identityClientService.proxyPublicAuthRequest(
      '/auth/password/forgot',
      { email },
      correlationId,
    );
  }

  async resetPassword(token: string, password: string, correlationId?: string) {
    return this.identityClientService.proxyPublicAuthRequest(
      '/auth/password/reset',
      { token, password },
      correlationId,
    );
  }

  async startStepUp(
    payload: Record<string, unknown>,
    sessionToken: string,
    csrfToken: string | undefined,
    correlationId?: string,
  ) {
    return this.identityClientService.startStepUp(
      payload,
      sessionToken,
      csrfToken,
      correlationId,
    );
  }

  async verifyStepUp(
    payload: Record<string, unknown>,
    sessionToken: string,
    csrfToken: string | undefined,
    correlationId?: string,
  ) {
    return this.identityClientService.verifyStepUp(
      payload,
      sessionToken,
      csrfToken,
      correlationId,
    );
  }

  private async findOrProvisionDevBakery(email: string): Promise<{
    bakery: Bakery;
    provisioned: boolean;
  }> {
    const existingBakery = await this.bakeryRepository.findOne({
      where: { email },
      relations: { settings: true },
    });

    if (existingBakery) {
      return {
        bakery: existingBakery,
        provisioned: false,
      };
    }

    const bakeryName = this.buildDevBakeryName(email);
    const slug = await this.ensureUniqueSlug(this.slugify(bakeryName));

    const bakery = await this.bakeryRepository.save(
      this.bakeryRepository.create({
        name: bakeryName,
        slug,
        email,
        phone: '+14085550123',
        city: 'Austin',
        state: 'Texas',
        country: 'USA',
        postalCode: '78701',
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
        timezone: 'America/Chicago',
        orderPrefix: this.buildOrderPrefix(bakeryName),
        allowOnlineOrders: true,
        allowCashOnDelivery: true,
        defaultPaymentProvider: PaymentProvider.STRIPE,
        taxRate: 8.25,
      }),
    );

    await this.locationRepository.save(
      this.locationRepository.create({
        bakeryId: bakery.id,
        name: `${bakeryName} Main Store`,
        slug: 'main-store',
        city: 'Austin',
        state: 'Texas',
        country: 'USA',
        postalCode: '78701',
        phone: '+14085550123',
        timezone: 'America/Chicago',
        isDefault: true,
        isActive: true,
      }),
    );

    this.logger.warn(
      `DEV LOGIN FALLBACK: Auto-provisioned bakery "${bakery.name}" (${bakery.id}) for ${email}.`,
    );

    return {
      bakery,
      provisioned: true,
    };
  }

  private buildDevCookies(token: string): string[] {
    const maxAgeSeconds = 7 * 24 * 60 * 60;
    const secure = this.shouldUseSecureCookies();
    const sessionCookieName = this.configService.get<string>(
      'identity.sessionCookieName',
      'bk_session',
    );
    const csrfCookieName = this.configService.get<string>(
      'identity.csrfCookieName',
      'bk_csrf',
    );
    const csrfToken = randomUUID();

    return [
      this.serializeCookie(sessionCookieName, token, {
        httpOnly: true,
        maxAgeSeconds,
        secure,
      }),
      this.serializeCookie(csrfCookieName, csrfToken, {
        httpOnly: false,
        maxAgeSeconds,
        secure,
      }),
    ];
  }

  private buildExpiredDevCookies(): string[] {
    const secure = this.shouldUseSecureCookies();
    const sessionCookieName = this.configService.get<string>(
      'identity.sessionCookieName',
      'bk_session',
    );
    const csrfCookieName = this.configService.get<string>(
      'identity.csrfCookieName',
      'bk_csrf',
    );

    return [
      this.serializeCookie(sessionCookieName, '', {
        httpOnly: true,
        maxAgeSeconds: 0,
        secure,
      }),
      this.serializeCookie(csrfCookieName, '', {
        httpOnly: false,
        maxAgeSeconds: 0,
        secure,
      }),
    ];
  }

  private serializeCookie(
    name: string,
    value: string,
    options: {
      httpOnly: boolean;
      maxAgeSeconds: number;
      secure: boolean;
    },
  ): string {
    const parts = [
      `${name}=${encodeURIComponent(value)}`,
      'Path=/',
      'SameSite=Lax',
      `Max-Age=${options.maxAgeSeconds}`,
    ];

    if (options.httpOnly) {
      parts.push('HttpOnly');
    }

    if (options.secure) {
      parts.push('Secure');
    }

    return parts.join('; ');
  }

  private shouldUseSecureCookies(): boolean {
    const publicAppUrl = this.configService.get<string | null>(
      'app.publicAppUrl',
      null,
    );

    return Boolean(publicAppUrl?.startsWith('https://'));
  }

  private buildDevBakeryName(email: string): string {
    const localPart = email.split('@')[0] ?? 'bakestack';
    const ownerBase =
      localPart
        .split(/[^a-zA-Z0-9]+/)
        .filter(Boolean)
        .map((part) => part[0]?.toUpperCase() + part.slice(1).toLowerCase())
        .join(' ') || 'Bakestack';

    return `${ownerBase} Bakery`;
  }

  private buildOrderPrefix(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 3)
      .padEnd(3, 'X');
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
