import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    register(registerDto: RegisterDto): Promise<{
        message: string;
        data: {
            accessToken: string;
            user: import("../../common/interfaces/authenticated-request.interface").AuthenticatedUser;
            bakery: import("../bakery/entities/bakery.entity").Bakery;
            settings: import("../bakery/entities/bakery-settings.entity").BakerySettings;
        };
    }>;
    login(loginDto: LoginDto): Promise<{
        message: string;
        data: {
            accessToken: string;
            user: import("../../common/interfaces/authenticated-request.interface").AuthenticatedUser;
            bakery: import("../bakery/entities/bakery.entity").Bakery;
            settings: import("../bakery/entities/bakery-settings.entity").BakerySettings;
        };
    }>;
    me(userId: string): Promise<{
        message: string;
        data: {
            user: import("../../common/interfaces/authenticated-request.interface").AuthenticatedUser;
            bakery: import("../bakery/entities/bakery.entity").Bakery;
            settings: import("../bakery/entities/bakery-settings.entity").BakerySettings;
        };
    }>;
}
