import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentBakery = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user?: { bakeryId?: string } }>();
    return request.user?.bakeryId ?? null;
  },
);
