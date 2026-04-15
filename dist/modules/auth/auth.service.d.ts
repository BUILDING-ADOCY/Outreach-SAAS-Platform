import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-request.interface';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Bakery } from '../bakery/entities/bakery.entity';
import { NotificationService } from '../notification/notification.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { User } from './entities/user.entity';
export declare class AuthService {
    private readonly userRepository;
    private readonly bakeryRepository;
    private readonly bakerySettingsRepository;
    private readonly jwtService;
    private readonly notificationService;
    constructor(userRepository: Repository<User>, bakeryRepository: Repository<Bakery>, bakerySettingsRepository: Repository<BakerySettings>, jwtService: JwtService, notificationService: NotificationService);
    register(registerDto: RegisterDto): Promise<{
        accessToken: string;
        user: AuthenticatedUser;
        bakery: Bakery;
        settings: BakerySettings;
    }>;
    login(loginDto: LoginDto): Promise<{
        accessToken: string;
        user: AuthenticatedUser;
        bakery: Bakery;
        settings: BakerySettings;
    }>;
    loginWithUser(user: AuthenticatedUser): Promise<{
        accessToken: string;
        user: AuthenticatedUser;
        bakery: Bakery;
        settings: BakerySettings;
    }>;
    getAuthenticatedProfile(userId: string): Promise<{
        user: AuthenticatedUser;
        bakery: Bakery;
        settings: BakerySettings;
    }>;
    validateUser(email: string, password: string): Promise<AuthenticatedUser | null>;
    validateJwtPayload(payload: JwtPayload): Promise<AuthenticatedUser | null>;
    private buildAuthResponse;
    private getAuthenticatedProfileByEmail;
    private serializeUser;
    private generateUniqueBakerySlug;
    private buildOrderPrefix;
    private slugify;
}
