import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
  ApiCreatedResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({
    summary: 'Register a bakery owner account',
    description:
      'Creates a bakery tenant, default bakery settings, and the owner user, then returns a JWT access token.',
  })
  @ApiBody({ type: RegisterDto })
  @ApiCreatedResponse({
    description: 'Bakery account created and authenticated successfully.',
  })
  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    return {
      message: 'Bakery registered successfully',
      data: await this.authService.register(registerDto),
    };
  }

  @ApiOperation({
    summary: 'Log in with bakery owner or staff credentials',
  })
  @ApiBody({ type: LoginDto })
  @ApiOkResponse({
    description: 'Authentication succeeded and an access token was issued.',
  })
  @ApiUnauthorizedResponse({
    description: 'The supplied email or password is invalid.',
  })
  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return {
      message: 'Login successful',
      data: await this.authService.login(loginDto),
    };
  }

  @ApiOperation({
    summary: 'Get the authenticated user profile',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOkResponse({
    description:
      'Authenticated user, bakery, and settings returned successfully.',
  })
  @ApiUnauthorizedResponse({ description: 'A valid bearer token is required.' })
  async me(@CurrentUser('id') userId: string) {
    return {
      message: 'Authenticated user fetched successfully',
      data: await this.authService.getAuthenticatedProfile(userId),
    };
  }
}
