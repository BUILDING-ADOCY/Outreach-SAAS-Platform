import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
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
    @Body() updateDto: UpdateBakeryProfileDto,
  ) {
    return {
      message: 'Bakery profile updated successfully',
      data: await this.bakeryService.updateBakeryProfile(bakeryId, updateDto),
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
    @Body() updateDto: UpdateBakerySettingsDto,
  ) {
    return {
      message: 'Bakery settings updated successfully',
      data: await this.bakeryService.updateBakerySettings(bakeryId, updateDto),
    };
  }
}
