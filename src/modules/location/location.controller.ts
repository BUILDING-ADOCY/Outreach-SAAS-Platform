import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateLocationDto } from './dto/create-location.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { LocationService } from './location.service';

@ApiTags('Locations')
@Controller('locations')
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  @ApiOkResponse({ description: 'Locations fetched successfully.' })
  @Get()
  async listLocations(@CurrentBakery() bakeryId: string) {
    return {
      message: 'Locations fetched successfully',
      data: await this.locationService.listLocations(bakeryId),
    };
  }

  @ApiOkResponse({ description: 'Location fetched successfully.' })
  @Get(':id')
  async getLocation(
    @CurrentBakery() bakeryId: string,
    @Param('id') locationId: string,
  ) {
    return {
      message: 'Location fetched successfully',
      data: await this.locationService.getLocationById(bakeryId, locationId),
    };
  }

  @ApiCreatedResponse({ description: 'Location created successfully.' })
  @Post()
  async createLocation(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string | undefined,
    @Body() dto: CreateLocationDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Location created successfully',
      data: await this.locationService.createLocation(
        bakeryId,
        dto,
        actorIdentityUserId,
        request.correlationId,
      ),
    };
  }

  @ApiOkResponse({ description: 'Location updated successfully.' })
  @Patch(':id')
  async updateLocation(
    @CurrentBakery() bakeryId: string,
    @Param('id') locationId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string | undefined,
    @Body() dto: UpdateLocationDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Location updated successfully',
      data: await this.locationService.updateLocation(
        bakeryId,
        locationId,
        dto,
        actorIdentityUserId,
        request.correlationId,
      ),
    };
  }

  @ApiOkResponse({ description: 'Location deleted successfully.' })
  @Delete(':id')
  async deleteLocation(
    @CurrentBakery() bakeryId: string,
    @Param('id') locationId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string | undefined,
    @Req() request: { correlationId?: string },
  ) {
    await this.locationService.removeLocation(
      bakeryId,
      locationId,
      actorIdentityUserId,
      request.correlationId,
    );
    return {
      message: 'Location deleted successfully',
      data: { id: locationId },
    };
  }
}
