import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Promotion } from './entities/promotion.entity';
import { CreatePromotionDto } from './dto/create-promotion.dto';
import { UpdatePromotionDto } from './dto/update-promotion.dto';

@Injectable()
export class PromotionService {
  constructor(
    @InjectRepository(Promotion)
    private readonly promotionRepository: Repository<Promotion>,
  ) {}

  async listPromotions(bakeryId: string): Promise<Promotion[]> {
    return this.promotionRepository.find({
      where: {
        bakeryId,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async getPromotionById(
    bakeryId: string,
    promotionId: string,
  ): Promise<Promotion> {
    const promotion = await this.promotionRepository.findOne({
      where: {
        id: promotionId,
        bakeryId,
      },
    });

    if (!promotion) {
      throw new NotFoundException('Promotion not found');
    }

    return promotion;
  }

  async createPromotion(
    bakeryId: string,
    dto: CreatePromotionDto,
  ): Promise<Promotion> {
    const normalized = this.normalizePayload(dto);
    await this.ensureCodeAvailable(bakeryId, normalized.code);

    return this.promotionRepository.save(
      this.promotionRepository.create({
        bakeryId,
        ...normalized,
        usageCount: 0,
      }),
    );
  }

  async updatePromotion(
    bakeryId: string,
    promotionId: string,
    dto: UpdatePromotionDto,
  ): Promise<Promotion> {
    const promotion = await this.getPromotionById(bakeryId, promotionId);
    const normalized = this.normalizePayload(dto, promotion);

    if (normalized.code !== promotion.code) {
      await this.ensureCodeAvailable(bakeryId, normalized.code, promotion.id);
    }

    Object.assign(promotion, normalized);
    return this.promotionRepository.save(promotion);
  }

  async removePromotion(bakeryId: string, promotionId: string): Promise<void> {
    await this.getPromotionById(bakeryId, promotionId);
    await this.promotionRepository.softDelete({
      id: promotionId,
      bakeryId,
    });
  }

  private async ensureCodeAvailable(
    bakeryId: string,
    code: string,
    excludePromotionId?: string,
  ): Promise<void> {
    const existing = await this.promotionRepository.findOne({
      where: {
        bakeryId,
        code,
      },
      withDeleted: false,
    });

    if (existing && existing.id !== excludePromotionId) {
      throw new BadRequestException('Promotion code already exists');
    }
  }

  private normalizePayload(
    dto: CreatePromotionDto | UpdatePromotionDto,
    currentPromotion?: Promotion,
  ) {
    const startsAt = dto.startsAt
      ? new Date(dto.startsAt)
      : currentPromotion?.startsAt;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : currentPromotion?.endsAt;

    if (!startsAt || !endsAt) {
      throw new BadRequestException('Promotion schedule is required');
    }

    if (startsAt >= endsAt) {
      throw new BadRequestException(
        'Promotion end date must be after the start date',
      );
    }

    const channels = (dto.channels ?? currentPromotion?.channels ?? [])
      .map((channel) => channel.trim())
      .filter(Boolean);

    if (!channels.length) {
      throw new BadRequestException(
        'At least one promotion channel is required',
      );
    }

    return {
      name: (dto.name ?? currentPromotion?.name ?? '').trim(),
      code: (dto.code ?? currentPromotion?.code ?? '').trim().toUpperCase(),
      type: dto.type ?? currentPromotion?.type,
      value:
        dto.value !== undefined
          ? Number(dto.value)
          : Number(currentPromotion?.value ?? 0),
      active: dto.active ?? currentPromotion?.active ?? true,
      startsAt,
      endsAt,
      channels: [...new Set(channels)],
    };
  }
}
