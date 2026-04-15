import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import {
  AuthenticatedHttpRequest,
  HttpResponseLike,
} from '../../common/interfaces/http-transport.interface';
import { LoginDto } from './dto/login.dto';
import { EmailRequestDto } from './dto/email-request.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { StartStepUpDto } from './dto/start-step-up.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { VerifyStepUpDto } from './dto/verify-step-up.dto';
import { AuthService } from './auth.service';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @ApiOperation({
    summary: 'Create an identity account via bakestake-identity',
  })
  @ApiBody({ type: RegisterDto })
  @ApiCreatedResponse({ description: 'Signup request accepted.' })
  @Post('signup')
  async register(
    @Body() registerDto: RegisterDto,
    @Req() request: AuthenticatedHttpRequest,
  ) {
    const result = await this.authService.register(
      registerDto,
      request.correlationId,
    );

    return {
      message: 'Signup request accepted',
      data: result.data,
    };
  }

  @ApiOperation({
    summary: 'Proxy login to bakestake-identity',
  })
  @ApiBody({ type: LoginDto })
  @ApiOkResponse({ description: 'Login completed through identity service.' })
  @Post('login')
  async login(
    @Body() loginDto: LoginDto,
    @Req() request: AuthenticatedHttpRequest,
    @Res({ passthrough: true }) response: HttpResponseLike,
  ) {
    const result = await this.authService.login(
      loginDto,
      request.correlationId,
    );

    if (result.cookies.length > 0) {
      response.append('set-cookie', result.cookies);
    }

    return {
      message: 'Login successful',
      data: result.data,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(
    @Req() request: AuthenticatedHttpRequest,
    @Res({ passthrough: true }) response: HttpResponseLike,
  ) {
    const { sessionToken, csrfToken } = this.extractIdentityTokens(request);
    const result = await this.authService.logout(
      sessionToken,
      csrfToken,
      request.correlationId,
    );

    if (result.cookies.length > 0) {
      response.append('set-cookie', result.cookies);
    }

    return {
      message: 'Logout successful',
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout-all')
  async logoutAll(
    @Req() request: AuthenticatedHttpRequest,
    @Res({ passthrough: true }) response: HttpResponseLike,
  ) {
    const { sessionToken, csrfToken } = this.extractIdentityTokens(request);
    const result = await this.authService.logoutAll(
      sessionToken,
      csrfToken,
      request.correlationId,
    );

    if (result.cookies.length > 0) {
      response.append('set-cookie', result.cookies);
    }

    return {
      message: 'Logged out from all sessions',
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: Record<string, unknown>) {
    return {
      message: 'Authenticated user fetched successfully',
      data: this.authService.getAuthenticatedProfile(user as never),
    };
  }

  @Post('verify-email/request')
  async requestEmailVerification(
    @Body() body: EmailRequestDto,
    @Req() request: AuthenticatedHttpRequest,
  ) {
    return {
      message: 'Verification request accepted',
      data: (
        await this.authService.requestEmailVerification(
          body.email,
          request.correlationId,
        )
      ).data,
    };
  }

  @Post('verify-email/confirm')
  async confirmEmailVerification(
    @Body() body: VerifyEmailDto,
    @Req() request: AuthenticatedHttpRequest,
  ) {
    return {
      message: 'Email verification completed',
      data: (
        await this.authService.confirmEmailVerification(
          body.token,
          request.correlationId,
        )
      ).data,
    };
  }

  @Post('password/forgot')
  async forgotPassword(
    @Body() body: EmailRequestDto,
    @Req() request: AuthenticatedHttpRequest,
  ) {
    return {
      message: 'Password reset request accepted',
      data: (
        await this.authService.forgotPassword(body.email, request.correlationId)
      ).data,
    };
  }

  @Post('password/reset')
  async resetPassword(
    @Body() body: ResetPasswordDto,
    @Req() request: AuthenticatedHttpRequest,
  ) {
    return {
      message: 'Password reset completed',
      data: (
        await this.authService.resetPassword(
          body.token,
          body.password,
          request.correlationId,
        )
      ).data,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('step-up/start')
  async startStepUp(
    @Body() body: StartStepUpDto,
    @Req() request: AuthenticatedHttpRequest,
  ) {
    const { sessionToken, csrfToken } = this.extractIdentityTokens(request);

    return {
      message: 'Step-up challenge started',
      data: await this.authService.startStepUp(
        body as unknown as Record<string, unknown>,
        sessionToken,
        csrfToken,
        request.correlationId,
      ),
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('step-up/verify')
  async verifyStepUp(
    @Body() body: VerifyStepUpDto,
    @Req() request: AuthenticatedHttpRequest,
  ) {
    const { sessionToken, csrfToken } = this.extractIdentityTokens(request);

    return {
      message: 'Step-up challenge verified',
      data: await this.authService.verifyStepUp(
        body as unknown as Record<string, unknown>,
        sessionToken,
        csrfToken,
        request.correlationId,
      ),
    };
  }

  private extractIdentityTokens(request: AuthenticatedHttpRequest): {
    sessionToken: string;
    csrfToken?: string;
  } {
    const sessionCookieName = this.configService.get<string>(
      'identity.sessionCookieName',
      'bk_session',
    );
    const cookieHeader = request.headers.cookie;
    const normalizedCookieHeader = Array.isArray(cookieHeader)
      ? cookieHeader.join(';')
      : (cookieHeader ?? '');
    const cookies = new Map<string, string>(
      normalizedCookieHeader
        .split(';')
        .map((entry: string) => entry.trim())
        .filter(Boolean)
        .map((entry: string) => {
          const [name, ...rest] = entry.split('=');
          return [name, rest.join('=')];
        }),
    );
    const csrfHeader = request.headers['x-csrf-token'];

    return {
      sessionToken: cookies.get(sessionCookieName) ?? '',
      csrfToken:
        typeof csrfHeader === 'string'
          ? csrfHeader
          : Array.isArray(csrfHeader)
            ? csrfHeader[0]
            : undefined,
    };
  }
}
