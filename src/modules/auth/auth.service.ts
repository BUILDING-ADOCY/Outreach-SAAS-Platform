import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { UserRole } from '../../common/enums/user-role.enum';
import { PaymentProvider } from '../../common/enums/payment-provider.enum';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-request.interface';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Bakery } from '../bakery/entities/bakery.entity';
import { NotificationService } from '../notification/notification.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { User } from './entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Bakery)
    private readonly bakeryRepository: Repository<Bakery>,
    @InjectRepository(BakerySettings)
    private readonly bakerySettingsRepository: Repository<BakerySettings>,
    private readonly jwtService: JwtService,
    private readonly notificationService: NotificationService,
  ) {}

  async register(registerDto: RegisterDto) {
    const email = registerDto.email.trim().toLowerCase();
    const existingUser = await this.userRepository.exists({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const bakery = await this.bakeryRepository.save(
      this.bakeryRepository.create({
        name: registerDto.bakeryName.trim(),
        slug: await this.generateUniqueBakerySlug(registerDto.bakeryName),
        email,
        phone: registerDto.phone.trim(),
        isActive: true,
      }),
    );

    await this.bakerySettingsRepository.save(
      this.bakerySettingsRepository.create({
        bakeryId: bakery.id,
        currency: 'USD',
        timezone: 'UTC',
        orderPrefix: this.buildOrderPrefix(registerDto.bakeryName),
        allowOnlineOrders: true,
        allowCashOnDelivery: true,
        defaultPaymentProvider: PaymentProvider.STRIPE,
        taxRate: 0,
      }),
    );

    const passwordHash = await bcrypt.hash(registerDto.password, 12);

    await this.userRepository.save(
      this.userRepository.create({
        bakeryId: bakery.id,
        name: registerDto.ownerName.trim(),
        email,
        passwordHash,
        role: UserRole.OWNER,
        isActive: true,
      }),
    );

    const payload = await this.getAuthenticatedProfileByEmail(email);
    const response = await this.buildAuthResponse(payload);

    await this.notificationService.sendBakeryWelcomeEmail({
      to: email,
      ownerName: registerDto.ownerName.trim(),
      bakeryName: bakery.name,
    });

    return response;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  async loginWithUser(user: AuthenticatedUser) {
    return this.buildAuthResponse(user);
  }

  async getAuthenticatedProfile(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: {
        bakery: {
          settings: true,
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      user: this.serializeUser(user),
      bakery: user.bakery,
      settings: user.bakery.settings,
    };
  }

  async validateUser(
    email: string,
    password: string,
  ): Promise<AuthenticatedUser | null> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.bakery', 'bakery')
      .addSelect('user.passwordHash')
      .where('LOWER(user.email) = LOWER(:email)', { email: email.trim() })
      .andWhere('user.deletedAt IS NULL')
      .getOne();

    if (!user || !user.isActive || !user.bakery?.isActive) {
      return null;
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      return null;
    }

    return this.serializeUser(user);
  }

  async validateJwtPayload(
    payload: JwtPayload,
  ): Promise<AuthenticatedUser | null> {
    const user = await this.userRepository.findOne({
      where: {
        id: payload.sub,
        bakeryId: payload.bakeryId,
      },
      relations: {
        bakery: true,
      },
    });

    if (!user || !user.isActive || !user.bakery?.isActive) {
      return null;
    }

    return this.serializeUser(user);
  }

  private async buildAuthResponse(user: AuthenticatedUser) {
    const bakery = await this.bakeryRepository.findOne({
      where: { id: user.bakeryId },
      relations: {
        settings: true,
      },
    });

    if (!bakery || !bakery.settings) {
      throw new UnauthorizedException('Bakery account is incomplete');
    }

    const payload: JwtPayload = {
      sub: user.id,
      bakeryId: user.bakeryId,
      email: user.email,
      role: user.role,
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user,
      bakery,
      settings: bakery.settings,
    };
  }

  private async getAuthenticatedProfileByEmail(
    email: string,
  ): Promise<AuthenticatedUser> {
    const user = await this.userRepository.findOne({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('Registered user not found');
    }

    return this.serializeUser(user);
  }

  private serializeUser(user: User): AuthenticatedUser {
    return {
      id: user.id,
      bakeryId: user.bakeryId,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  }

  private async generateUniqueBakerySlug(name: string): Promise<string> {
    const baseSlug = this.slugify(name);
    let slug = baseSlug;
    let suffix = 1;

    while (
      await this.bakeryRepository.exists({
        where: { slug },
      })
    ) {
      suffix += 1;
      slug = `${baseSlug}-${suffix}`;
    }

    return slug;
  }

  private buildOrderPrefix(name: string): string {
    const letters = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    return (letters.slice(0, 3) || 'ORD').padEnd(3, 'X');
  }

  private slugify(name: string): string {
    return (
      name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'bakery'
    );
  }
}
