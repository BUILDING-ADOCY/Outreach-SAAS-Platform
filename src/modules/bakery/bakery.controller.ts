import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UpdateBillingStatusDto } from './dto/update-billing-status.dto';
import { UpdateBakeryProfileDto } from './dto/update-bakery-profile.dto';
import { UpdateBakerySettingsDto } from './dto/update-bakery-settings.dto';
import { BakeryService } from './bakery.service';

@ApiTags('Bakery')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Controller('bakery')
export class BakeryController {
  constructor(private readonly bakeryService: BakeryService) {}

  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({
    summary: 'Get the current bakery profile',
  })
  @Get('profile')
  @ApiOkResponse({ description: 'Bakery profile returned successfully.' })
  @ApiUnauthorizedResponse({ description: 'A valid bearer token is required.' })
  @ApiForbiddenResponse({
    description: 'The user does not have access to this bakery resource.',
  })
  async getBakeryProfile(@CurrentBakery() bakeryId: string) {
    return {
      message: 'Bakery profile fetched successfully',
      data: await this.bakeryService.getBakeryProfile(bakeryId),
    };
  }

  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Update the current bakery profile',
  })
  @Patch('profile')
  @ApiBody({ type: UpdateBakeryProfileDto })
  @ApiOkResponse({ description: 'Bakery profile updated successfully.' })
  @ApiUnauthorizedResponse({ description: 'A valid bearer token is required.' })
  @ApiForbiddenResponse({
    description:
      'Only owner and admin users can update bakery profile details.',
  })
  async updateBakeryProfile(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') identityUserId: string,
    @Body() updateDto: UpdateBakeryProfileDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Bakery profile updated successfully',
      data: await this.bakeryService.updateBakeryProfile(
        bakeryId,
        updateDto,
        identityUserId,
        request.correlationId,
      ),
    };
  }

  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({
    summary: 'Get bakery settings',
  })
  @Get('settings')
  @ApiOkResponse({ description: 'Bakery settings returned successfully.' })
  @ApiUnauthorizedResponse({ description: 'A valid bearer token is required.' })
  @ApiForbiddenResponse({
    description: 'The user does not have access to this bakery resource.',
  })
  async getBakerySettings(@CurrentBakery() bakeryId: string) {
    return {
      message: 'Bakery settings fetched successfully',
      data: await this.bakeryService.getBakerySettings(bakeryId),
    };
  }

  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Update bakery settings',
  })
  @Patch('settings')
  @ApiBody({ type: UpdateBakerySettingsDto })
  @ApiOkResponse({ description: 'Bakery settings updated successfully.' })
  @ApiUnauthorizedResponse({ description: 'A valid bearer token is required.' })
  @ApiForbiddenResponse({
    description: 'Only owner and admin users can update bakery settings.',
  })
  async updateBakerySettings(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') identityUserId: string,
    @Body() updateDto: UpdateBakerySettingsDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Bakery settings updated successfully',
      data: await this.bakeryService.updateBakerySettings(
        bakeryId,
        updateDto,
        identityUserId,
        request.correlationId,
      ),
    };
  }

  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Mark bakery payment account configuration status',
  })
  @Post('billing/configuration')
  @ApiBody({ type: UpdateBillingStatusDto })
  @ApiCreatedResponse({
    description: 'Bakery billing configuration updated successfully.',
  })
  async updateBillingStatus(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') identityUserId: string,
    @Body() updateDto: UpdateBillingStatusDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Bakery billing configuration updated successfully',
      data: await this.bakeryService.updateBillingStatus(
        bakeryId,
        updateDto,
        identityUserId,
        request.correlationId,
      ),
    };
  }

  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Accept bakery platform terms',
  })
  @Post('accept-terms')
  @ApiOkResponse({ description: 'Bakery terms accepted successfully.' })
  async acceptTerms(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') identityUserId: string,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Bakery terms accepted successfully',
      data: await this.bakeryService.acceptTerms(
        bakeryId,
        identityUserId,
        request.correlationId,
      ),
    };
  }

  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get storefront publish eligibility',
  })
  @Get('publish-eligibility')
  @ApiOkResponse({
    description: 'Bakery publish eligibility returned successfully.',
  })
  async getPublishEligibility(
    @CurrentBakery() bakeryId: string,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Bakery publish eligibility fetched successfully',
      data: await this.bakeryService.getPublishEligibility(
        bakeryId,
        request.correlationId,
      ),
    };
  }

  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Publish the bakery storefront',
  })
  @Post('publish')
  @ApiOkResponse({ description: 'Bakery storefront published successfully.' })
  async publishBakery(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') identityUserId: string,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Bakery storefront published successfully',
      data: await this.bakeryService.publishBakery(
        bakeryId,
        identityUserId,
        request.correlationId,
      ),
    };
  }

  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Unpublish the bakery storefront',
  })
  @Post('unpublish')
  @ApiOkResponse({ description: 'Bakery storefront unpublished successfully.' })
  async unpublishBakery(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') identityUserId: string,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Bakery storefront unpublished successfully',
      data: await this.bakeryService.unpublishBakery(
        bakeryId,
        identityUserId,
        request.correlationId,
      ),
    };
  }
}
