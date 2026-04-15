import { SetMetadata } from '@nestjs/common';
import { VerificationPurpose } from '../../modules/identity-client/dto/identity-contract.dto';

export const STEP_UP_PURPOSE_KEY = 'stepUpPurpose';
export const RequireStepUp = (purpose: VerificationPurpose) =>
  SetMetadata(STEP_UP_PURPOSE_KEY, purpose);
