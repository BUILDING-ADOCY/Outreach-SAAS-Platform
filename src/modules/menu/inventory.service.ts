import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { InventoryMovementType } from '../../common/enums/inventory-movement-type.enum';
import { InventoryStockStatus } from '../../common/enums/inventory-stock-status.enum';
import { AuditService } from '../audit/audit.service';
import { QueryProductsDto } from './dto/query-products.dto';
import { AdjustInventoryDto } from './dto/adjust-inventory.dto';
import { QueryInventoryDto } from './dto/query-inventory.dto';
import { InventoryMovement } from './entities/inventory-movement.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { Product } from './entities/product.entity';
import {
  buildProductInventoryView,
  buildStorefrontProductView,
} from './inventory.utils';

@Injectable()
export class InventoryService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly productVariantRepository: Repository<ProductVariant>,
    @InjectRepository(InventoryMovement)
    private readonly inventoryMovementRepository: Repository<InventoryMovement>,
    private readonly auditService: AuditService,
  ) {}

  async getInventorySummary(bakeryId: string, query: QueryInventoryDto) {
    const products = await this.loadProducts(bakeryId, query);
    const items = products
      .map((product) => buildStorefrontProductView(product))
      .filter((product) => {
        if (!query.stockStatus) {
          return true;
        }

        return product.inventory.stockStatus === query.stockStatus;
      });

    const totals = items.reduce(
      (summary, product) => {
        summary.totalProducts += 1;
        summary.totalVariants += product.variants.length;
        summary.publishedProducts += product.isPublished ? 1 : 0;
        summary.orderableProducts += product.orderable ? 1 : 0;
        summary.inventoryUnits += product.inventory.stockQuantity;
        summary.inventoryRetailValue += product.inventory.retailValue;
        summary.inventoryCostValue += product.inventory.costValue;

        if (product.hasVariants) {
          for (const variant of product.variants) {
            if (variant.trackInventory) {
              summary.trackedItems += 1;
            }

            if (variant.stockStatus === InventoryStockStatus.OUT_OF_STOCK) {
              summary.outOfStockItems += 1;
            }

            if (variant.stockStatus === InventoryStockStatus.LOW_STOCK) {
              summary.lowStockItems += 1;
            }
          }
        } else {
          if (product.inventory.trackInventory) {
            summary.trackedItems += 1;
          }

          if (
            product.inventory.stockStatus === InventoryStockStatus.OUT_OF_STOCK
          ) {
            summary.outOfStockItems += 1;
          }

          if (
            product.inventory.stockStatus === InventoryStockStatus.LOW_STOCK
          ) {
            summary.lowStockItems += 1;
          }
        }

        return summary;
      },
      {
        totalProducts: 0,
        totalVariants: 0,
        trackedItems: 0,
        lowStockItems: 0,
        outOfStockItems: 0,
        publishedProducts: 0,
        orderableProducts: 0,
        inventoryUnits: 0,
        inventoryRetailValue: 0,
        inventoryCostValue: 0,
      },
    );

    return {
      totals: {
        ...totals,
        inventoryRetailValue: Number(totals.inventoryRetailValue.toFixed(2)),
        inventoryCostValue: Number(totals.inventoryCostValue.toFixed(2)),
      },
      items,
    };
  }

  async getInventoryAlerts(bakeryId: string) {
    const { items } = await this.getInventorySummary(bakeryId, {});

    return items.filter((product) => {
      if (
        product.inventory.stockStatus === InventoryStockStatus.LOW_STOCK ||
        product.inventory.stockStatus === InventoryStockStatus.OUT_OF_STOCK
      ) {
        return true;
      }

      return product.variants.some(
        (variant) =>
          variant.stockStatus === InventoryStockStatus.LOW_STOCK ||
          variant.stockStatus === InventoryStockStatus.OUT_OF_STOCK,
      );
    });
  }

  async listInventoryMovements(
    bakeryId: string,
    productId: string,
    limit = 50,
  ): Promise<InventoryMovement[]> {
    await this.getProductOrFail(bakeryId, productId);

    return this.inventoryMovementRepository.find({
      where: {
        bakeryId,
        productId,
      },
      relations: {
        productVariant: true,
      },
      order: {
        createdAt: 'DESC',
      },
      take: limit,
    });
  }

  async adjustProductInventory(
    bakeryId: string,
    productId: string,
    performedBy: string,
    dto: AdjustInventoryDto,
    correlationId?: string,
  ) {
    return this.dataSource.transaction(async (manager) => {
      this.assertManualInventoryMovement(dto);

      const productRepository = manager.getRepository(Product);
      const variantRepository = manager.getRepository(ProductVariant);
      const movementRepository = manager.getRepository(InventoryMovement);

      const product = await productRepository
        .createQueryBuilder('product')
        .leftJoinAndSelect('product.category', 'category')
        .where('product.id = :productId', { productId })
        .andWhere('product.bakeryId = :bakeryId', { bakeryId })
        .setLock('pessimistic_write')
        .getOne();

      if (!product) {
        throw new NotFoundException('Product not found');
      }

      const hasVariants =
        (await variantRepository.count({
          where: {
            productId,
          },
        })) > 0;

      if (hasVariants) {
        throw new BadRequestException(
          'Adjust inventory on variants for products that use product variants',
        );
      }

      if (!product.trackInventory) {
        throw new BadRequestException(
          'Inventory tracking is disabled for this product',
        );
      }

      const quantityBefore = product.stockQuantity;
      const quantityAfter = quantityBefore + dto.quantityChange;

      if (quantityAfter < 0) {
        throw new BadRequestException(
          'Inventory quantity cannot go below zero',
        );
      }

      product.stockQuantity = quantityAfter;

      if (dto.unitCost !== undefined) {
        product.costPrice = dto.unitCost;
      }

      await productRepository.save(product);
      const movement = await movementRepository.save(
        movementRepository.create({
          bakeryId,
          productId: product.id,
          productVariantId: null,
          type: dto.type,
          quantityChange: dto.quantityChange,
          quantityBefore,
          quantityAfter,
          unitCost: dto.unitCost ?? product.costPrice ?? null,
          reason: dto.reason?.trim() ?? null,
          reference: dto.reference?.trim() ?? null,
          performedBy,
          metadata: dto.metadata ?? null,
        }),
      );

      await this.auditService.record({
        bakeryId,
        actorIdentityUserId: performedBy,
        action: 'inventory.product.adjusted',
        entityType: 'inventory_movement',
        entityId: movement.id,
        correlationId: correlationId ?? null,
        afterSnapshot: {
          productId: product.id,
          quantityBefore,
          quantityAfter,
          type: dto.type,
        },
        metadata: dto.metadata ?? null,
      });

      return {
        ...buildStorefrontProductView(product),
        inventory: buildProductInventoryView(product, []),
      };
    });
  }

  async adjustVariantInventory(
    bakeryId: string,
    productId: string,
    variantId: string,
    performedBy: string,
    dto: AdjustInventoryDto,
    correlationId?: string,
  ) {
    return this.dataSource.transaction(async (manager) => {
      this.assertManualInventoryMovement(dto);

      const productRepository = manager.getRepository(Product);
      const variantRepository = manager.getRepository(ProductVariant);
      const movementRepository = manager.getRepository(InventoryMovement);

      const product = await productRepository
        .createQueryBuilder('product')
        .where('product.id = :productId', {
          productId,
        })
        .andWhere('product.bakeryId = :bakeryId', {
          bakeryId,
        })
        .setLock('pessimistic_write')
        .getOne();

      if (!product) {
        throw new NotFoundException('Product not found');
      }

      const variant = await variantRepository
        .createQueryBuilder('variant')
        .where('variant.id = :variantId', {
          variantId,
        })
        .andWhere('variant.productId = :productId', {
          productId,
        })
        .setLock('pessimistic_write')
        .getOne();

      if (!variant) {
        throw new NotFoundException('Product variant not found');
      }

      if (!variant.trackInventory) {
        throw new BadRequestException(
          'Inventory tracking is disabled for this variant',
        );
      }

      const quantityBefore = variant.stockQuantity;
      const quantityAfter = quantityBefore + dto.quantityChange;

      if (quantityAfter < 0) {
        throw new BadRequestException(
          'Inventory quantity cannot go below zero',
        );
      }

      variant.stockQuantity = quantityAfter;

      if (dto.unitCost !== undefined) {
        variant.costPrice = dto.unitCost;
      }

      await variantRepository.save(variant);
      const movement = await movementRepository.save(
        movementRepository.create({
          bakeryId,
          productId,
          productVariantId: variant.id,
          type: dto.type,
          quantityChange: dto.quantityChange,
          quantityBefore,
          quantityAfter,
          unitCost:
            dto.unitCost ?? variant.costPrice ?? product.costPrice ?? null,
          reason: dto.reason?.trim() ?? null,
          reference: dto.reference?.trim() ?? null,
          performedBy,
          metadata: dto.metadata ?? null,
        }),
      );

      await this.auditService.record({
        bakeryId,
        actorIdentityUserId: performedBy,
        action: 'inventory.variant.adjusted',
        entityType: 'inventory_movement',
        entityId: movement.id,
        correlationId: correlationId ?? null,
        afterSnapshot: {
          productId,
          productVariantId: variant.id,
          quantityBefore,
          quantityAfter,
          type: dto.type,
        },
        metadata: dto.metadata ?? null,
      });

      return {
        ...variant,
        price: Number(variant.price),
        compareAtPrice:
          variant.compareAtPrice === null
            ? null
            : Number(variant.compareAtPrice),
        costPrice:
          variant.costPrice === null ? null : Number(variant.costPrice),
        inventory: buildProductInventoryView(product, [variant]),
      };
    });
  }

  async loadProducts(
    bakeryId: string,
    query: QueryInventoryDto | QueryProductsDto,
  ): Promise<Product[]> {
    const qb = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect(
        'product.variants',
        'variants',
        'variants.deletedAt IS NULL',
      )
      .where('product.bakeryId = :bakeryId', { bakeryId })
      .andWhere('product.deletedAt IS NULL');

    if (query.categoryId) {
      qb.andWhere('product.categoryId = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    if (query.available !== undefined) {
      qb.andWhere('product.isAvailable = :available', {
        available: query.available,
      });
    }

    if ('published' in query && query.published !== undefined) {
      qb.andWhere('product.isPublished = :published', {
        published: query.published,
      });
    }

    if ('featured' in query && query.featured !== undefined) {
      qb.andWhere('product.isFeatured = :featured', {
        featured: query.featured,
      });
    }

    if (query.search) {
      qb.andWhere(
        "(LOWER(product.name) LIKE :search OR LOWER(COALESCE(product.description, '')) LIKE :search OR LOWER(COALESCE(product.sku, '')) LIKE :search)",
        {
          search: `%${query.search.trim().toLowerCase()}%`,
        },
      );
    }

    qb.orderBy('category.sortOrder', 'ASC')
      .addOrderBy('product.isFeatured', 'DESC')
      .addOrderBy('product.name', 'ASC')
      .addOrderBy('variants.isDefault', 'DESC')
      .addOrderBy('variants.name', 'ASC');

    return qb.getMany();
  }

  private async getProductOrFail(
    bakeryId: string,
    productId: string,
  ): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: {
        id: productId,
        bakeryId,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  private assertManualInventoryMovement(dto: AdjustInventoryDto): void {
    const disallowedTypes = new Set<InventoryMovementType>([
      InventoryMovementType.INITIAL_STOCK,
      InventoryMovementType.SALE,
      InventoryMovementType.ORDER_CANCELLATION,
    ]);

    if (disallowedTypes.has(dto.type)) {
      throw new BadRequestException(
        `${dto.type} cannot be used for manual inventory adjustments`,
      );
    }

    if (dto.type === InventoryMovementType.RESTOCK && dto.quantityChange < 0) {
      throw new BadRequestException('RESTOCK must increase inventory');
    }

    if (dto.type === InventoryMovementType.RETURN && dto.quantityChange < 0) {
      throw new BadRequestException('RETURN must increase inventory');
    }

    if (dto.type === InventoryMovementType.WASTE && dto.quantityChange > 0) {
      throw new BadRequestException('WASTE must reduce inventory');
    }
  }
}
