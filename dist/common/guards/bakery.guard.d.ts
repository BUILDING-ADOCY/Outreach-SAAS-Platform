import { CanActivate, ExecutionContext } from '@nestjs/common';
export declare class BakeryGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean;
}
