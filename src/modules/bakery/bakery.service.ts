import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BakerySettings } from './entities/bakery-settings.entity';
import { Bakery } from './entities/bakery.entity';
import { UpdateBakeryProfileDto } from './dto/update-bakery-profile.dto';
import { UpdateBakerySettingsDto } from './dto/update-bakery-settings.dto';

@Injectable()
export class BakeryService {
  constructor(
    @InjectRepository(Bakery)
    private readonly bakeryRepository: Repository<Bakery>,
    @InjectRepository(BakerySettings)
    private readonly bakerySettingsRepository: Repository<BakerySettings>,
  ) {}

  async getBakeryProfile(bakeryId: string): Promise<Bakery> {
    const bakery = await this.bakeryRepository.findOne({
      where: { id: bakeryId },
    });

    if (!bakery) {
      throw new NotFoundException('Bakery not found');
    }

    return bakery;
  }

  async updateBakeryProfile(
    bakeryId: string,
    updateDto: UpdateBakeryProfileDto,
  ): Promise<Bakery> {
    const bakery = await this.getBakeryProfile(bakeryId);

    if (updateDto.slug && updateDto.slug !== bakery.slug) {
      const normalizedSlug = this.slugify(updateDto.slug);
      const slugExists = await this.bakeryRepository.exists({
        where: { slug: normalizedSlug },
      });

      if (slugExists) {
        throw new ConflictException('Bakery slug is already in use');
      }

      bakery.slug = normalizedSlug;
    }

    if (updateDto.name) {
      bakery.name = updateDto.name.trim();
    }

    if (updateDto.email) {
      bakery.email = updateDto.email.trim().toLowerCase();
    }

    if (updateDto.phone) {
      bakery.phone = updateDto.phone.trim();
    }

    if (updateDto.address !== undefined) {
      bakery.address = updateDto.address.trim();
    }

    if (updateDto.city !== undefined) {
      bakery.city = updateDto.city.trim();
    }

    if (updateDto.state !== undefined) {
      bakery.state = updateDto.state.trim();
    }

    if (updateDto.country !== undefined) {
      bakery.country = updateDto.country.trim();
    }

    if (updateDto.postalCode !== undefined) {
      bakery.postalCode = updateDto.postalCode.trim();
    }

    if (updateDto.logoUrl !== undefined) {
      bakery.logoUrl = updateDto.logoUrl;
    }

    if (updateDto.bannerUrl !== undefined) {
      bakery.bannerUrl = updateDto.bannerUrl;
    }

    if (updateDto.isActive !== undefined) {
      bakery.isActive = updateDto.isActive;
    }

    return this.bakeryRepository.save(bakery);
  }

  async getBakerySettings(bakeryId: string): Promise<BakerySettings> {
    const settings = await this.bakerySettingsRepository.findOne({
      where: { bakeryId },
    });

    if (!settings) {
      throw new NotFoundException('Bakery settings not found');
    }

    return settings;
  }

  async updateBakerySettings(
    bakeryId: string,
    updateDto: UpdateBakerySettingsDto,
  ): Promise<BakerySettings> {
    const settings = await this.getBakerySettings(bakeryId);

    if (updateDto.currency !== undefined) {
      settings.currency = updateDto.currency.trim().toUpperCase();
    }

    if (updateDto.timezone !== undefined) {
      settings.timezone = updateDto.timezone.trim();
    }

    if (updateDto.orderPrefix !== undefined) {
      settings.orderPrefix = updateDto.orderPrefix.trim().toUpperCase();
    }

    if (updateDto.allowOnlineOrders !== undefined) {
      settings.allowOnlineOrders = updateDto.allowOnlineOrders;
    }

    if (updateDto.allowCashOnDelivery !== undefined) {
      settings.allowCashOnDelivery = updateDto.allowCashOnDelivery;
    }

    if (updateDto.defaultPaymentProvider !== undefined) {
      settings.defaultPaymentProvider = updateDto.defaultPaymentProvider;
    }

    if (updateDto.taxRate !== undefined) {
      settings.taxRate = updateDto.taxRate;
    }

    return this.bakerySettingsRepository.save(settings);
  }

  private slugify(value: string): string {
    return (
      value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'bakery'
    );
  }
}
