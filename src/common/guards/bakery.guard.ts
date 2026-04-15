import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UserRole } from '../enums/user-role.enum';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';

@Injectable()
export class BakeryGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<
      AuthenticatedRequest & {
        body?: Record<string, unknown>;
        query: Record<string, unknown>;
        params: Record<string, string>;
      }
    >();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    if (!user.bakeryId) {
      throw new ForbiddenException('Bakery context is missing for this user');
    }

    if (user.role === UserRole.PLATFORM_ADMIN) {
      return true;
    }

    const body = request.body;
    const bakeryIdInBody = body?.['bakeryId'];
    const bakeryIdInQuery = request.query['bakeryId'];
    const bodyBakeryId =
      typeof bakeryIdInBody === 'string' ? bakeryIdInBody : undefined;
    const queryBakeryId =
      typeof bakeryIdInQuery === 'string' ? bakeryIdInQuery : undefined;
    const requestBakeryId =
      request.params.bakeryId ?? bodyBakeryId ?? queryBakeryId;

    if (requestBakeryId && requestBakeryId !== user.bakeryId) {
      throw new ForbiddenException('Cross-bakery access is not allowed');
    }

    return true;
  }
}
