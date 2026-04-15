import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessAuditService } from '../identity-client/business-audit.service';
import { VerificationPurpose } from '../identity-client/dto/identity-contract.dto';
import { IdentityClientService } from '../identity-client/identity-client.service';
import { IdentityDomainSyncService } from '../identity-client/identity-domain-sync.service';
import { BakerySettings } from './entities/bakery-settings.entity';
import { Bakery } from './entities/bakery.entity';
import { UpdateBakeryProfileDto } from './dto/update-bakery-profile.dto';
import { UpdateBakerySettingsDto } from './dto/update-bakery-settings.dto';
import { UpdateBillingStatusDto } from './dto/update-billing-status.dto';

@Injectable()
export class BakeryService {
  constructor(
    @InjectRepository(Bakery)
    private readonly bakeryRepository: Repository<Bakery>,
    @InjectRepository(BakerySettings)
    private readonly bakerySettingsRepository: Repository<BakerySettings>,
    private readonly identityClientService: IdentityClientService,
    private readonly identityDomainSyncService: IdentityDomainSyncService,
    private readonly businessAuditService: BusinessAuditService,
    private readonly configService: ConfigService,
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

  async getActiveBakeryBySlug(slug: string): Promise<Bakery> {
    const bakery = await this.bakeryRepository.findOne({
      where: {
        slug,
        isActive: true,
      },
      relations: {
        settings: true,
      },
    });

    if (!bakery) {
      throw new NotFoundException('Bakery not found');
    }

    return bakery;
  }

  async updateBakeryProfile(
    bakeryId: string,
    updateDto: UpdateBakeryProfileDto,
    identityUserId?: string,
    correlationId?: string,
  ): Promise<Bakery> {
    const bakery = await this.getBakeryProfile(bakeryId);
    const normalizedEmail =
      updateDto.email !== undefined
        ? updateDto.email.trim().toLowerCase()
        : undefined;
    const normalizedPhone =
      updateDto.phone !== undefined ? updateDto.phone.trim() : undefined;

    if (
      normalizedEmail !== undefined &&
      normalizedEmail !== (bakery.email ?? null) &&
      identityUserId
    ) {
      await this.assertRecentStepUp(
        identityUserId,
        VerificationPurpose.CHANGE_PRIMARY_EMAIL,
        correlationId,
        'Step-up verification required before changing the bakery primary email',
      );
    }

    if (
      normalizedPhone !== undefined &&
      normalizedPhone !== (bakery.phone ?? null) &&
      identityUserId
    ) {
      await this.assertRecentStepUp(
        identityUserId,
        VerificationPurpose.CHANGE_PHONE_NUMBER,
        correlationId,
        'Step-up verification required before changing the bakery primary phone',
      );
    }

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
      bakery.email = normalizedEmail ?? null;
    }

    if (updateDto.phone) {
      bakery.phone = normalizedPhone ?? null;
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

    const savedBakery = await this.bakeryRepository.save(bakery);
    await this.identityDomainSyncService.syncBakeryState(
      bakeryId,
      correlationId,
      true,
    );
    this.businessAuditService.log({
      action: 'bakery.profile.updated',
      correlationId,
      identityUserId,
      identityOrganizationId: savedBakery.identityOrganizationId ?? undefined,
      bakeryId,
    });
    return savedBakery;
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
    identityUserId?: string,
    correlationId?: string,
  ): Promise<BakerySettings> {
    const settings = await this.getBakerySettings(bakeryId);

    if (identityUserId) {
      await this.assertRecentStepUp(
        identityUserId,
        VerificationPurpose.RESET_CRITICAL_STORE_SETTINGS,
        correlationId,
        'Step-up verification required before changing critical bakery settings',
      );
    }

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

    if (updateDto.paymentAccountConfiguredAt !== undefined) {
      settings.paymentAccountConfiguredAt = updateDto.paymentAccountConfiguredAt
        ? new Date(updateDto.paymentAccountConfiguredAt)
        : null;
    }

    const savedSettings = await this.bakerySettingsRepository.save(settings);
    await this.identityDomainSyncService.syncBakeryState(
      bakeryId,
      correlationId,
      true,
    );
    this.businessAuditService.log({
      action: 'bakery.settings.updated',
      correlationId,
      identityUserId,
      bakeryId,
    });
    return savedSettings;
  }

  async updateBillingStatus(
    bakeryId: string,
    dto: UpdateBillingStatusDto,
    identityUserId: string,
    correlationId?: string,
  ): Promise<BakerySettings> {
    await this.assertRecentStepUp(
      identityUserId,
      VerificationPurpose.CONNECT_PAYMENT_ACCOUNT,
      correlationId,
      'Step-up verification required before changing payment account status',
    );

    const settings = await this.getBakerySettings(bakeryId);
    settings.paymentAccountConfiguredAt = dto.configured ? new Date() : null;
    const savedSettings = await this.bakerySettingsRepository.save(settings);
    await this.identityDomainSyncService.syncBakeryState(
      bakeryId,
      correlationId,
      true,
    );
    this.businessAuditService.log({
      action: 'bakery.billing_configuration.updated',
      correlationId,
      identityUserId,
      bakeryId,
      metadata: {
        configured: dto.configured,
      },
    });
    return savedSettings;
  }

  async acceptTerms(
    bakeryId: string,
    identityUserId: string,
    correlationId?: string,
  ): Promise<Bakery> {
    const bakery = await this.getBakeryProfile(bakeryId);
    bakery.acceptedTermsAt = bakery.acceptedTermsAt ?? new Date();
    const savedBakery = await this.bakeryRepository.save(bakery);
    await this.identityDomainSyncService.syncBakeryState(
      bakeryId,
      correlationId,
      true,
    );
    this.businessAuditService.log({
      action: 'bakery.terms.accepted',
      correlationId,
      identityUserId,
      identityOrganizationId: bakery.identityOrganizationId ?? undefined,
      bakeryId,
    });
    return savedBakery;
  }

  async getPublishEligibility(bakeryId: string, correlationId?: string) {
    const bakery = await this.getBakeryProfile(bakeryId);

    if (!bakery.identityOrganizationId) {
      throw new NotFoundException(
        'Bakery is not linked to an identity organization',
      );
    }

    await this.identityDomainSyncService.syncBakeryState(
      bakeryId,
      correlationId,
      true,
    );

    return this.identityClientService.getPublishEligibility(
      bakery.identityOrganizationId,
      correlationId,
    );
  }

  async publishBakery(
    bakeryId: string,
    identityUserId: string,
    correlationId?: string,
  ): Promise<Bakery> {
    const bakery = await this.getBakeryProfile(bakeryId);

    if (!bakery.identityOrganizationId) {
      throw new NotFoundException(
        'Bakery is not linked to an identity organization',
      );
    }

    await this.identityDomainSyncService.syncBakeryState(
      bakeryId,
      correlationId,
      true,
    );

    if (this.configService.get<boolean>('identity.requireStepUpForPublish')) {
      await this.assertRecentStepUp(
        identityUserId,
        VerificationPurpose.RESET_CRITICAL_STORE_SETTINGS,
        correlationId,
        'Step-up verification required before publishing the bakery storefront',
      );
    }

    const eligibility = await this.identityClientService.getPublishEligibility(
      bakery.identityOrganizationId,
      correlationId,
    );

    if (!eligibility.canPublish) {
      throw new BadRequestException({
        message: 'Bakery cannot be published yet',
        errors: eligibility.reasons,
      });
    }

    bakery.isPublished = true;
    const savedBakery = await this.bakeryRepository.save(bakery);
    this.businessAuditService.log({
      action: 'bakery.published',
      correlationId,
      identityUserId,
      identityOrganizationId: bakery.identityOrganizationId,
      bakeryId,
      metadata: {
        checks: eligibility.checks,
      },
    });
    return savedBakery;
  }

  async unpublishBakery(
    bakeryId: string,
    identityUserId: string,
    correlationId?: string,
  ): Promise<Bakery> {
    const bakery = await this.getBakeryProfile(bakeryId);
    bakery.isPublished = false;
    const savedBakery = await this.bakeryRepository.save(bakery);
    this.businessAuditService.log({
      action: 'bakery.unpublished',
      correlationId,
      identityUserId,
      identityOrganizationId: bakery.identityOrganizationId ?? undefined,
      bakeryId,
    });
    return savedBakery;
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

  private async assertRecentStepUp(
    identityUserId: string,
    purpose: VerificationPurpose,
    correlationId: string | undefined,
    message: string,
  ): Promise<void> {
    const result = await this.identityClientService.checkStepUp(
      identityUserId,
      purpose,
      correlationId,
    );

    if (!result.satisfied) {
      throw new ForbiddenException(message);
    }
  }
}
