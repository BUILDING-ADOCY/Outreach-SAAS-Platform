import { BadRequestException } from '@nestjs/common';
import { PromotionType } from '../src/common/enums/promotion-type.enum';
import { PromotionService } from '../src/modules/promotion/promotion.service';

describe('PromotionService', () => {
  const promotionRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => value),
    softDelete: jest.fn(),
  };

  const service = new PromotionService(promotionRepository as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('normalizes promotion payloads before saving', async () => {
    promotionRepository.findOne.mockResolvedValue(null);

    const saved = await service.createPromotion('bakery_1', {
      name: ' Morning Pastry Drop ',
      code: ' morning12 ',
      type: PromotionType.PERCENTAGE,
      value: 12,
      active: true,
      startsAt: '2025-01-10T06:00:00.000Z',
      endsAt: '2025-01-20T12:00:00.000Z',
      channels: [' Storefront ', 'Instagram', 'Storefront'],
    });

    expect(saved).toEqual(
      expect.objectContaining({
        bakeryId: 'bakery_1',
        name: 'Morning Pastry Drop',
        code: 'MORNING12',
        channels: ['Storefront', 'Instagram'],
        usageCount: 0,
      }),
    );
  });

  it('rejects promotions whose end date is before the start date', async () => {
    await expect(
      service.createPromotion('bakery_1', {
        name: 'Invalid Window',
        code: 'INVALID',
        type: PromotionType.FIXED,
        value: 10,
        active: true,
        startsAt: '2025-01-20T12:00:00.000Z',
        endsAt: '2025-01-10T06:00:00.000Z',
        channels: ['Storefront'],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
