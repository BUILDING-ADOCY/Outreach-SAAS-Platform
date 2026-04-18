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

@ApiTags('Branches')
@Controller('branches')
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  @ApiOkResponse({ description: 'Branches fetched successfully.' })
  @Get()
  async listLocations(@CurrentBakery() bakeryId: string) {
    return {
      message: 'Branches fetched successfully',
      data: await this.locationService.listLocations(bakeryId),
    };
  }

  @ApiOkResponse({ description: 'Branch fetched successfully.' })
  @Get(':id')
  async getLocation(
    @CurrentBakery() bakeryId: string,
    @Param('id') locationId: string,
  ) {
    return {
      message: 'Branch fetched successfully',
      data: await this.locationService.getLocationById(bakeryId, locationId),
    };
  }

  @ApiCreatedResponse({ description: 'Branch created successfully.' })
  @Post()
  async createLocation(
    @CurrentBakery() bakeryId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string | undefined,
    @Body() dto: CreateLocationDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Branch created successfully',
      data: await this.locationService.createLocation(
        bakeryId,
        dto,
        actorIdentityUserId,
        request.correlationId,
      ),
    };
  }

  @ApiOkResponse({ description: 'Branch updated successfully.' })
  @Patch(':id')
  async updateLocation(
    @CurrentBakery() bakeryId: string,
    @Param('id') locationId: string,
    @CurrentUser('identityUserId') actorIdentityUserId: string | undefined,
    @Body() dto: UpdateLocationDto,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Branch updated successfully',
      data: await this.locationService.updateLocation(
        bakeryId,
        locationId,
        dto,
        actorIdentityUserId,
        request.correlationId,
      ),
    };
  }

  @ApiOkResponse({ description: 'Branch deleted successfully.' })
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
      message: 'Branch deleted successfully',
      data: { id: locationId },
    };
  }
}
