import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ModuleRef } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { UserRole } from '../enums/user-role.enum';
import { Bakery } from '../../modules/bakery/entities/bakery.entity';
import { IdentityCacheService } from '../../modules/identity-client/identity-cache.service';
import { IdentityClientService } from '../../modules/identity-client/identity-client.service';
import { IdentityDomainSyncService } from '../../modules/identity-client/identity-domain-sync.service';
import {
  IdentityRole,
  IdentitySessionValidationResponse,
} from '../../modules/identity-client/dto/identity-contract.dto';
import { IdentityClientError } from '../../modules/identity-client/errors/identity-client.error';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor(
    private readonly identityClientService: IdentityClientService,
    private readonly identityCacheService: IdentityCacheService,
    private readonly identityDomainSyncService: IdentityDomainSyncService,
    private readonly configService: ConfigService,
    private readonly moduleRef: ModuleRef,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const sessionToken = this.extractSessionToken(request);

    if (!sessionToken) {
      throw new UnauthorizedException('Authentication required');
    }

    const cached = await this.identityCacheService.getSession(sessionToken);

    try {
      const session =
        cached ??
        (await this.identityClientService.validateSession(
          sessionToken,
          request.correlationId,
        ));

      if (!session.valid || !session.user || !session.organization) {
        await this.identityCacheService.deleteSession(sessionToken);
        throw new UnauthorizedException('Authentication required');
      }

      if (!cached) {
        await this.identityCacheService.setSession(sessionToken, session);
      }

      await this.hydrateRequest(request, session, request.correlationId);
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      if (cached?.valid && cached.user && cached.organization) {
        await this.hydrateRequest(request, cached, request.correlationId);
        return true;
      }

      // Dev-mode fallback: accept local JWTs when identity service is down
      if (this.isDevMode()) {
        const devResult = await this.tryDevTokenFallback(request, sessionToken);
        if (devResult) {
          return true;
        }
      }

      if (error instanceof IdentityClientError) {
        if (error.statusCode >= 500) {
          throw new ServiceUnavailableException('Identity service unavailable');
        }

        throw new UnauthorizedException('Authentication required');
      }

      throw new ServiceUnavailableException('Identity service unavailable');
    }
  }

  private async hydrateRequest(
    request: AuthenticatedRequest,
    session: IdentitySessionValidationResponse,
    correlationId?: string,
  ): Promise<void> {
    const { bakery, primaryRole } =
      await this.identityDomainSyncService.ensureBakeryContext(
        session,
        correlationId,
      );

    request.user = {
      id: session.user!.id,
      identityUserId: session.user!.id,
      identityOrganizationId: session.organization!.id,
      sessionId: session.session?.id ?? '',
      bakeryId: bakery.id,
      email: session.user!.email,
      firstName: session.user!.firstName,
      lastName: session.user!.lastName,
      name:
        `${session.user!.firstName ?? ''} ${session.user!.lastName ?? ''}`.trim() ||
        session.user!.email,
      role: primaryRole,
      roles: session.roles.map((role) => this.mapIdentityRole(role)),
      restricted: session.session?.restricted ?? false,
    };
  }

  /**
   * In development mode, attempts to verify the token as a local JWT
   * issued by DevAuthController. If valid, hydrates the request directly
   * from the database without calling the identity service.
   *
   * Uses ModuleRef + DataSource for lazy resolution to avoid DI scoping
   * issues — JwtAuthGuard is instantiated in many module contexts.
   */
  private async tryDevTokenFallback(
    request: AuthenticatedRequest,
    token: string,
  ): Promise<boolean> {
    try {
      const secret = this.configService.get<string>(
        'jwt.secret',
        'dev_jwt_secret_replace_in_production_env',
      );

      // Dynamically import jsonwebtoken (the underlying lib used by @nestjs/jwt)
      // to avoid adding JwtService as a constructor dependency.
      const jwt = await import('jsonwebtoken');
      const payload = jwt.verify(token, secret) as {
        sub: string;
        email: string;
        bakeryId: string;
        bakerySlug: string;
        identityOrganizationId: string;
        role: UserRole;
        roles: UserRole[];
        dev?: boolean;
      };

      if (!payload.dev || !payload.bakeryId) {
        return false;
      }

      // Use DataSource (globally available from TypeOrmModule.forRoot) to
      // get the Bakery repository without constructor injection.
      const dataSource = this.moduleRef.get(DataSource, { strict: false });
      const bakeryRepository = dataSource.getRepository(Bakery);
      const bakery = await bakeryRepository.findOne({
        where: { id: payload.bakeryId },
      });

      if (!bakery) {
        return false;
      }

      request.user = {
        id: payload.sub,
        identityUserId: payload.sub,
        identityOrganizationId:
          payload.identityOrganizationId ?? `dev-org-${bakery.id}`,
        sessionId: `dev-session-${payload.sub}`,
        bakeryId: bakery.id,
        email: payload.email,
        firstName: 'Dev',
        lastName: 'User',
        name: 'Dev User',
        role: payload.role ?? UserRole.OWNER,
        roles: payload.roles ?? [UserRole.OWNER],
        restricted: false,
      };

      this.logger.debug(
        `DEV AUTH: Accepted local JWT for bakery "${bakery.name}" (${bakery.id})`,
      );

      return true;
    } catch {
      return false;
    }
  }

  private isDevMode(): boolean {
    return (
      this.configService.get<string>('app.nodeEnv', 'production') ===
      'development'
    );
  }

  private extractSessionToken(
    request: AuthenticatedRequest,
  ): string | undefined {
    const sessionCookieName = this.configService.get<string>(
      'identity.sessionCookieName',
      'bk_session',
    );
    const cookieHeader = request.headers.cookie;
    const normalizedCookieHeader = Array.isArray(cookieHeader)
      ? cookieHeader.join(';')
      : cookieHeader;

    if (normalizedCookieHeader) {
      const cookies = normalizedCookieHeader
        .split(';')
        .map((part: string) => part.trim());
      const match = cookies.find((cookie: string) =>
        cookie.startsWith(`${sessionCookieName}=`),
      );

      if (match) {
        return match.split('=').slice(1).join('=');
      }
    }

    const authorization = request.headers.authorization;
    const normalizedAuthorization = Array.isArray(authorization)
      ? authorization[0]
      : authorization;

    if (normalizedAuthorization?.startsWith('Bearer ')) {
      return normalizedAuthorization.replace(/^Bearer\s+/i, '').trim();
    }

    return undefined;
  }

  private mapIdentityRole(role: IdentityRole): UserRole {
    switch (role) {
      case IdentityRole.PLATFORM_ADMIN:
        return UserRole.PLATFORM_ADMIN;
      case IdentityRole.MERCHANT_OWNER:
        return UserRole.OWNER;
      case IdentityRole.MERCHANT_ADMIN:
        return UserRole.ADMIN;
      case IdentityRole.MERCHANT_STAFF:
      default:
        return UserRole.STAFF;
    }
  }
}

