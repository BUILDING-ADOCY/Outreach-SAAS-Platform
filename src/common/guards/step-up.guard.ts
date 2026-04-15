import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { STEP_UP_PURPOSE_KEY } from '../decorators/step-up.decorator';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { VerificationPurpose } from '../../modules/identity-client/dto/identity-contract.dto';
import { IdentityClientService } from '../../modules/identity-client/identity-client.service';

@Injectable()
export class StepUpGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly identityClientService: IdentityClientService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const purpose = this.reflector.getAllAndOverride<VerificationPurpose>(
      STEP_UP_PURPOSE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!purpose) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (!request.user) {
      throw new ForbiddenException('Authenticated user context is required');
    }

    const result = await this.identityClientService.checkStepUp(
      request.user.identityUserId,
      purpose,
      request.correlationId,
    );

    if (!result.satisfied) {
      throw new ForbiddenException('Step-up verification required');
    }

    return true;
  }
}
