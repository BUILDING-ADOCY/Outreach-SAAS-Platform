import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { CreateLocationDto } from './dto/create-location.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { Location } from './entities/location.entity';

@Injectable()
export class LocationService {
  constructor(
    @InjectRepository(Location)
    private readonly locationRepository: Repository<Location>,
    private readonly auditService: AuditService,
  ) {}

  async listLocations(bakeryId: string): Promise<Location[]> {
    return this.locationRepository.find({
      where: {
        bakeryId,
      },
      order: {
        isDefault: 'DESC',
        createdAt: 'ASC',
      },
    });
  }

  async getLocationById(
    bakeryId: string,
    locationId: string,
  ): Promise<Location> {
    const location = await this.locationRepository.findOne({
      where: {
        id: locationId,
        bakeryId,
      },
    });

    if (!location) {
      throw new NotFoundException('Location not found');
    }

    return location;
  }

  async getDefaultLocation(bakeryId: string): Promise<Location> {
    const location = await this.locationRepository.findOne({
      where: {
        bakeryId,
        isDefault: true,
      },
    });

    if (!location) {
      throw new NotFoundException('Default location not found');
    }

    return location;
  }

  async createLocation(
    bakeryId: string,
    dto: CreateLocationDto,
    actorIdentityUserId?: string,
    correlationId?: string,
  ): Promise<Location> {
    if (dto.isDefault) {
      await this.clearDefaultLocation(bakeryId);
    }

    const location = await this.locationRepository.save(
      this.locationRepository.create({
        bakeryId,
        name: dto.name.trim(),
        slug: dto.slug.trim(),
        addressLine1: dto.addressLine1?.trim() ?? null,
        addressLine2: dto.addressLine2?.trim() ?? null,
        city: dto.city?.trim() ?? null,
        state: dto.state?.trim() ?? null,
        country: dto.country?.trim() ?? null,
        postalCode: dto.postalCode?.trim() ?? null,
        phone: dto.phone?.trim() ?? null,
        timezone: dto.timezone?.trim() ?? null,
        isDefault: dto.isDefault ?? false,
        isActive: dto.isActive ?? true,
      }),
    );

    await this.auditService.record({
      bakeryId,
      actorIdentityUserId: actorIdentityUserId ?? null,
      action: 'location.created',
      entityType: 'location',
      entityId: location.id,
      correlationId: correlationId ?? null,
      afterSnapshot: {
        name: location.name,
        slug: location.slug,
        isDefault: location.isDefault,
      },
    });

    return location;
  }

  async updateLocation(
    bakeryId: string,
    locationId: string,
    dto: UpdateLocationDto,
    actorIdentityUserId?: string,
    correlationId?: string,
  ): Promise<Location> {
    const location = await this.getLocationById(bakeryId, locationId);

    if (dto.isDefault) {
      await this.clearDefaultLocation(bakeryId);
      location.isDefault = true;
    } else if (dto.isDefault === false) {
      location.isDefault = false;
    }

    if (dto.name !== undefined) {
      location.name = dto.name.trim();
    }
    if (dto.slug !== undefined) {
      location.slug = dto.slug.trim();
    }
    if (dto.addressLine1 !== undefined) {
      location.addressLine1 = dto.addressLine1?.trim() ?? null;
    }
    if (dto.addressLine2 !== undefined) {
      location.addressLine2 = dto.addressLine2?.trim() ?? null;
    }
    if (dto.city !== undefined) {
      location.city = dto.city?.trim() ?? null;
    }
    if (dto.state !== undefined) {
      location.state = dto.state?.trim() ?? null;
    }
    if (dto.country !== undefined) {
      location.country = dto.country?.trim() ?? null;
    }
    if (dto.postalCode !== undefined) {
      location.postalCode = dto.postalCode?.trim() ?? null;
    }
    if (dto.phone !== undefined) {
      location.phone = dto.phone?.trim() ?? null;
    }
    if (dto.timezone !== undefined) {
      location.timezone = dto.timezone?.trim() ?? null;
    }
    if (dto.isActive !== undefined) {
      location.isActive = dto.isActive;
    }

    const saved = await this.locationRepository.save(location);

    await this.auditService.record({
      bakeryId,
      actorIdentityUserId: actorIdentityUserId ?? null,
      action: 'location.updated',
      entityType: 'location',
      entityId: saved.id,
      correlationId: correlationId ?? null,
      afterSnapshot: {
        name: saved.name,
        slug: saved.slug,
        isDefault: saved.isDefault,
        isActive: saved.isActive,
      },
    });

    return saved;
  }

  async removeLocation(
    bakeryId: string,
    locationId: string,
    actorIdentityUserId?: string,
    correlationId?: string,
  ): Promise<void> {
    const location = await this.getLocationById(bakeryId, locationId);
    await this.locationRepository.softDelete({
      id: location.id,
      bakeryId,
    });

    await this.auditService.record({
      bakeryId,
      actorIdentityUserId: actorIdentityUserId ?? null,
      action: 'location.deleted',
      entityType: 'location',
      entityId: location.id,
      correlationId: correlationId ?? null,
      afterSnapshot: {
        name: location.name,
        slug: location.slug,
      },
    });
  }

  private async clearDefaultLocation(bakeryId: string): Promise<void> {
    await this.locationRepository.update(
      {
        bakeryId,
        isDefault: true,
      },
      {
        isDefault: false,
      },
    );
  }
}
