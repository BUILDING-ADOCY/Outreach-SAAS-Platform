import { Request } from 'express';
import { UserRole } from '../enums/user-role.enum';
export interface AuthenticatedUser {
    id: string;
    bakeryId: string;
    email: string;
    name: string;
    role: UserRole;
}
export interface AuthenticatedRequest extends Request {
    user: AuthenticatedUser;
}
