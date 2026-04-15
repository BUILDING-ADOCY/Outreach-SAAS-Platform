"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const inventory_movement_type_enum_1 = require("../../common/enums/inventory-movement-type.enum");
const inventory_stock_status_enum_1 = require("../../common/enums/inventory-stock-status.enum");
const audit_service_1 = require("../audit/audit.service");
const inventory_movement_entity_1 = require("./entities/inventory-movement.entity");
const product_variant_entity_1 = require("./entities/product-variant.entity");
const product_entity_1 = require("./entities/product.entity");
const inventory_utils_1 = require("./inventory.utils");
let InventoryService = class InventoryService {
    constructor(dataSource, productRepository, productVariantRepository, inventoryMovementRepository, auditService) {
        this.dataSource = dataSource;
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
        this.inventoryMovementRepository = inventoryMovementRepository;
        this.auditService = auditService;
    }
    async getInventorySummary(bakeryId, query) {
        const products = await this.loadProducts(bakeryId, query);
        const items = products
            .map((product) => (0, inventory_utils_1.buildStorefrontProductView)(product))
            .filter((product) => {
            if (!query.stockStatus) {
                return true;
            }
            return product.inventory.stockStatus === query.stockStatus;
        });
        const totals = items.reduce((summary, product) => {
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
                    if (variant.stockStatus === inventory_stock_status_enum_1.InventoryStockStatus.OUT_OF_STOCK) {
                        summary.outOfStockItems += 1;
                    }
                    if (variant.stockStatus === inventory_stock_status_enum_1.InventoryStockStatus.LOW_STOCK) {
                        summary.lowStockItems += 1;
                    }
                }
            }
            else {
                if (product.inventory.trackInventory) {
                    summary.trackedItems += 1;
                }
                if (product.inventory.stockStatus === inventory_stock_status_enum_1.InventoryStockStatus.OUT_OF_STOCK) {
                    summary.outOfStockItems += 1;
                }
                if (product.inventory.stockStatus === inventory_stock_status_enum_1.InventoryStockStatus.LOW_STOCK) {
                    summary.lowStockItems += 1;
                }
            }
            return summary;
        }, {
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
        });
        return {
            totals: {
                ...totals,
                inventoryRetailValue: Number(totals.inventoryRetailValue.toFixed(2)),
                inventoryCostValue: Number(totals.inventoryCostValue.toFixed(2)),
            },
            items,
        };
    }
    async getInventoryAlerts(bakeryId) {
        const { items } = await this.getInventorySummary(bakeryId, {});
        return items.filter((product) => {
            if (product.inventory.stockStatus === inventory_stock_status_enum_1.InventoryStockStatus.LOW_STOCK ||
                product.inventory.stockStatus === inventory_stock_status_enum_1.InventoryStockStatus.OUT_OF_STOCK) {
                return true;
            }
            return product.variants.some((variant) => variant.stockStatus === inventory_stock_status_enum_1.InventoryStockStatus.LOW_STOCK ||
                variant.stockStatus === inventory_stock_status_enum_1.InventoryStockStatus.OUT_OF_STOCK);
        });
    }
    async listInventoryMovements(bakeryId, productId, limit = 50) {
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
    async adjustProductInventory(bakeryId, productId, performedBy, dto, correlationId) {
        return this.dataSource.transaction(async (manager) => {
            this.assertManualInventoryMovement(dto);
            const productRepository = manager.getRepository(product_entity_1.Product);
            const variantRepository = manager.getRepository(product_variant_entity_1.ProductVariant);
            const movementRepository = manager.getRepository(inventory_movement_entity_1.InventoryMovement);
            const product = await productRepository
                .createQueryBuilder('product')
                .leftJoinAndSelect('product.category', 'category')
                .where('product.id = :productId', { productId })
                .andWhere('product.bakeryId = :bakeryId', { bakeryId })
                .setLock('pessimistic_write')
                .getOne();
            if (!product) {
                throw new common_1.NotFoundException('Product not found');
            }
            const hasVariants = (await variantRepository.count({
                where: {
                    productId,
                },
            })) > 0;
            if (hasVariants) {
                throw new common_1.BadRequestException('Adjust inventory on variants for products that use product variants');
            }
            if (!product.trackInventory) {
                throw new common_1.BadRequestException('Inventory tracking is disabled for this product');
            }
            const quantityBefore = product.stockQuantity;
            const quantityAfter = quantityBefore + dto.quantityChange;
            if (quantityAfter < 0) {
                throw new common_1.BadRequestException('Inventory quantity cannot go below zero');
            }
            product.stockQuantity = quantityAfter;
            if (dto.unitCost !== undefined) {
                product.costPrice = dto.unitCost;
            }
            await productRepository.save(product);
            const movement = await movementRepository.save(movementRepository.create({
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
            }));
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
                ...(0, inventory_utils_1.buildStorefrontProductView)(product),
                inventory: (0, inventory_utils_1.buildProductInventoryView)(product, []),
            };
        });
    }
    async adjustVariantInventory(bakeryId, productId, variantId, performedBy, dto, correlationId) {
        return this.dataSource.transaction(async (manager) => {
            this.assertManualInventoryMovement(dto);
            const productRepository = manager.getRepository(product_entity_1.Product);
            const variantRepository = manager.getRepository(product_variant_entity_1.ProductVariant);
            const movementRepository = manager.getRepository(inventory_movement_entity_1.InventoryMovement);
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
                throw new common_1.NotFoundException('Product not found');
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
                throw new common_1.NotFoundException('Product variant not found');
            }
            if (!variant.trackInventory) {
                throw new common_1.BadRequestException('Inventory tracking is disabled for this variant');
            }
            const quantityBefore = variant.stockQuantity;
            const quantityAfter = quantityBefore + dto.quantityChange;
            if (quantityAfter < 0) {
                throw new common_1.BadRequestException('Inventory quantity cannot go below zero');
            }
            variant.stockQuantity = quantityAfter;
            if (dto.unitCost !== undefined) {
                variant.costPrice = dto.unitCost;
            }
            await variantRepository.save(variant);
            const movement = await movementRepository.save(movementRepository.create({
                bakeryId,
                productId,
                productVariantId: variant.id,
                type: dto.type,
                quantityChange: dto.quantityChange,
                quantityBefore,
                quantityAfter,
                unitCost: dto.unitCost ?? variant.costPrice ?? product.costPrice ?? null,
                reason: dto.reason?.trim() ?? null,
                reference: dto.reference?.trim() ?? null,
                performedBy,
                metadata: dto.metadata ?? null,
            }));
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
                compareAtPrice: variant.compareAtPrice === null
                    ? null
                    : Number(variant.compareAtPrice),
                costPrice: variant.costPrice === null ? null : Number(variant.costPrice),
                inventory: (0, inventory_utils_1.buildProductInventoryView)(product, [variant]),
            };
        });
    }
    async loadProducts(bakeryId, query) {
        const qb = this.productRepository
            .createQueryBuilder('product')
            .leftJoinAndSelect('product.category', 'category')
            .leftJoinAndSelect('product.variants', 'variants', 'variants.deletedAt IS NULL')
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
            qb.andWhere("(LOWER(product.name) LIKE :search OR LOWER(COALESCE(product.description, '')) LIKE :search OR LOWER(COALESCE(product.sku, '')) LIKE :search)", {
                search: `%${query.search.trim().toLowerCase()}%`,
            });
        }
        qb.orderBy('category.sortOrder', 'ASC')
            .addOrderBy('product.isFeatured', 'DESC')
            .addOrderBy('product.name', 'ASC')
            .addOrderBy('variants.isDefault', 'DESC')
            .addOrderBy('variants.name', 'ASC');
        return qb.getMany();
    }
    async getProductOrFail(bakeryId, productId) {
        const product = await this.productRepository.findOne({
            where: {
                id: productId,
                bakeryId,
            },
        });
        if (!product) {
            throw new common_1.NotFoundException('Product not found');
        }
        return product;
    }
    assertManualInventoryMovement(dto) {
        const disallowedTypes = new Set([
            inventory_movement_type_enum_1.InventoryMovementType.INITIAL_STOCK,
            inventory_movement_type_enum_1.InventoryMovementType.SALE,
            inventory_movement_type_enum_1.InventoryMovementType.ORDER_CANCELLATION,
        ]);
        if (disallowedTypes.has(dto.type)) {
            throw new common_1.BadRequestException(`${dto.type} cannot be used for manual inventory adjustments`);
        }
        if (dto.type === inventory_movement_type_enum_1.InventoryMovementType.RESTOCK && dto.quantityChange < 0) {
            throw new common_1.BadRequestException('RESTOCK must increase inventory');
        }
        if (dto.type === inventory_movement_type_enum_1.InventoryMovementType.RETURN && dto.quantityChange < 0) {
            throw new common_1.BadRequestException('RETURN must increase inventory');
        }
        if (dto.type === inventory_movement_type_enum_1.InventoryMovementType.WASTE && dto.quantityChange > 0) {
            throw new common_1.BadRequestException('WASTE must reduce inventory');
        }
    }
};
exports.InventoryService = InventoryService;
exports.InventoryService = InventoryService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectDataSource)()),
    __param(1, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(2, (0, typeorm_1.InjectRepository)(product_variant_entity_1.ProductVariant)),
    __param(3, (0, typeorm_1.InjectRepository)(inventory_movement_entity_1.InventoryMovement)),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        audit_service_1.AuditService])
], InventoryService);
