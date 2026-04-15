import { UserRole } from '../../../common/enums/user-role.enum';
import { Bakery } from '../../bakery/entities/bakery.entity';
export declare class User {
    id: string;
    bakeryId: string;
    bakery: Bakery;
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}
