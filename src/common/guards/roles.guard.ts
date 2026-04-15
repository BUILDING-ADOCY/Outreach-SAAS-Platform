import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IdentityClientService } from '../../modules/identity-client/identity-client.service';
import { IdentityClientError } from '../../modules/identity-client/errors/identity-client.error';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly identityClientService: IdentityClientService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    const userRoles = request.user?.roles?.length
      ? request.user.roles
      : request.user?.role
        ? [request.user.role]
        : [];

    if (!user) {
      throw new ForbiddenException('Authenticated user context is required');
    }

    try {
      const permissionResult = await this.identityClientService.checkPermission(
        {
          userId: user.identityUserId,
          organizationId: user.identityOrganizationId,
          allowedRoles: requiredRoles.map((role) => this.mapRole(role)),
        },
        request.correlationId,
      );

      if (!permissionResult.authorized) {
        throw new ForbiddenException(
          'Insufficient permissions for this resource',
        );
      }
    } catch (error) {
      if (
        error instanceof ForbiddenException ||
        (error instanceof IdentityClientError && error.statusCode < 500)
      ) {
        throw error;
      }
    }

    if (
      userRoles.length === 0 ||
      !requiredRoles.some((requiredRole) => userRoles.includes(requiredRole))
    ) {
      throw new ForbiddenException(
        'Insufficient permissions for this resource',
      );
    }

    return true;
  }

  private mapRole(role: UserRole): string {
    switch (role) {
      case UserRole.PLATFORM_ADMIN:
        return 'platform_admin';
      case UserRole.OWNER:
        return 'merchant_owner';
      case UserRole.ADMIN:
        return 'merchant_admin';
      case UserRole.STAFF:
      case UserRole.CUSTOMER:
      default:
        return 'merchant_staff';
    }
  }
}
