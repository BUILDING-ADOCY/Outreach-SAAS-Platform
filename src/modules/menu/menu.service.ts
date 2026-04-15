import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { InventoryMovementType } from '../../common/enums/inventory-movement-type.enum';
import { Bakery } from '../bakery/entities/bakery.entity';
import { IdentityDomainSyncService } from '../identity-client/identity-domain-sync.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { Category } from './entities/category.entity';
import { InventoryMovement } from './entities/inventory-movement.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { Product } from './entities/product.entity';
import { buildStorefrontProductView } from './inventory.utils';

@Injectable()
export class MenuService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Bakery)
    private readonly bakeryRepository: Repository<Bakery>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly productVariantRepository: Repository<ProductVariant>,
    @InjectRepository(InventoryMovement)
    private readonly inventoryMovementRepository: Repository<InventoryMovement>,
    private readonly identityDomainSyncService: IdentityDomainSyncService,
  ) {}

  async createCategory(
    bakeryId: string,
    dto: CreateCategoryDto,
  ): Promise<Category> {
    const name = dto.name.trim();
    const categoryExists = await this.categoryRepository.exists({
      where: {
        bakeryId,
        name,
      },
    });

    if (categoryExists) {
      throw new ConflictException(
        'Category name already exists for this bakery',
      );
    }

    return this.categoryRepository.save(
      this.categoryRepository.create({
        bakeryId,
        name,
        description: dto.description?.trim() ?? null,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 0,
      }),
    );
  }

  async listCategories(
    bakeryId: string,
    activeOnly = false,
  ): Promise<Category[]> {
    return this.categoryRepository.find({
      where: {
        bakeryId,
        ...(activeOnly ? { isActive: true } : {}),
      },
      order: {
        sortOrder: 'ASC',
        name: 'ASC',
      },
    });
  }

  async getCategoryById(
    bakeryId: string,
    categoryId: string,
  ): Promise<Category> {
    const category = await this.categoryRepository.findOne({
      where: {
        id: categoryId,
        bakeryId,
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return category;
  }

  async updateCategory(
    bakeryId: string,
    categoryId: string,
    dto: UpdateCategoryDto,
  ): Promise<Category> {
    const category = await this.getCategoryById(bakeryId, categoryId);

    if (dto.name && dto.name.trim() !== category.name) {
      const nameExists = await this.categoryRepository.exists({
        where: {
          bakeryId,
          name: dto.name.trim(),
        },
      });

      if (nameExists) {
        throw new ConflictException(
          'Category name already exists for this bakery',
        );
      }

      category.name = dto.name.trim();
    }

    if (dto.description !== undefined) {
      category.description = dto.description.trim();
    }

    if (dto.isActive !== undefined) {
      category.isActive = dto.isActive;
    }

    if (dto.sortOrder !== undefined) {
      category.sortOrder = dto.sortOrder;
    }

    return this.categoryRepository.save(category);
  }

  async removeCategory(bakeryId: string, categoryId: string): Promise<void> {
    await this.getCategoryById(bakeryId, categoryId);
    await this.categoryRepository.softDelete({
      id: categoryId,
      bakeryId,
    });
  }

  async createProduct(
    bakeryId: string,
    dto: CreateProductDto,
    performedBy?: string,
  ): Promise<Product> {
    this.validatePricePair(dto.price, dto.compareAtPrice);
    this.assertProductInventoryConfiguration(dto);

    for (const variant of dto.variants ?? []) {
      this.validatePricePair(variant.price, variant.compareAtPrice);
    }

    const productId = await this.dataSource.transaction(async (manager) => {
      await this.getCategoryById(bakeryId, dto.categoryId);

      const productRepository = manager.getRepository(Product);
      const variantRepository = manager.getRepository(ProductVariant);
      const hasVariants = Boolean(dto.variants?.length);

      const product = await productRepository.save(
        productRepository.create({
          bakeryId,
          categoryId: dto.categoryId,
          name: dto.name.trim(),
          slug: await this.ensureUniqueProductSlug(
            bakeryId,
            dto.slug ?? dto.name,
          ),
          description: dto.description?.trim() ?? null,
          price: dto.price,
          compareAtPrice: dto.compareAtPrice ?? null,
          costPrice: dto.costPrice ?? null,
          sku: dto.sku?.trim() ?? null,
          isAvailable: dto.isAvailable ?? true,
          isPublished: dto.isPublished ?? true,
          isFeatured: dto.isFeatured ?? false,
          imageUrl: dto.imageUrl ?? null,
          preparationTimeMinutes: dto.preparationTimeMinutes ?? 0,
          trackInventory: hasVariants ? false : (dto.trackInventory ?? true),
          stockQuantity: hasVariants ? 0 : (dto.stockQuantity ?? 0),
          lowStockThreshold: hasVariants ? 0 : (dto.lowStockThreshold ?? 0),
        }),
      );

      if (product.trackInventory && product.stockQuantity > 0) {
        await this.createInventoryMovement(manager, {
          bakeryId,
          productId: product.id,
          type: InventoryMovementType.INITIAL_STOCK,
          quantityChange: product.stockQuantity,
          quantityBefore: 0,
          quantityAfter: product.stockQuantity,
          unitCost: product.costPrice ?? null,
          reason: 'Initial product stock created with the product record',
          reference: 'product:create',
          performedBy: performedBy ?? null,
          metadata: null,
        });
      }

      if (dto.variants?.length) {
        const variants = await variantRepository.save(
          this.normalizeVariantDefaults(dto.variants).map((variant) =>
            variantRepository.create({
              productId: product.id,
              name: variant.name.trim(),
              price: variant.price,
              compareAtPrice: variant.compareAtPrice ?? null,
              costPrice: variant.costPrice ?? product.costPrice ?? null,
              sku: variant.sku?.trim() ?? null,
              isDefault: variant.isDefault ?? false,
              isAvailable: variant.isAvailable ?? true,
              trackInventory: variant.trackInventory ?? true,
              stockQuantity: variant.stockQuantity ?? 0,
              lowStockThreshold: variant.lowStockThreshold ?? 0,
            }),
          ),
        );

        for (const variant of variants) {
          if (variant.trackInventory && variant.stockQuantity > 0) {
            await this.createInventoryMovement(manager, {
              bakeryId,
              productId: product.id,
              productVariantId: variant.id,
              type: InventoryMovementType.INITIAL_STOCK,
              quantityChange: variant.stockQuantity,
              quantityBefore: 0,
              quantityAfter: variant.stockQuantity,
              unitCost: variant.costPrice ?? product.costPrice ?? null,
              reason: 'Initial variant stock created with the product record',
              reference: 'product:create',
              performedBy: performedBy ?? null,
              metadata: null,
            });
          }
        }
      }

      return product.id;
    });

    await this.identityDomainSyncService.syncBakeryState(bakeryId);
    return this.getProductById(bakeryId, productId);
  }

  async listProducts(
    bakeryId: string,
    query: QueryProductsDto,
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

    if (query.featured !== undefined) {
      qb.andWhere('product.isFeatured = :featured', {
        featured: query.featured,
      });
    }

    if (query.available !== undefined) {
      qb.andWhere('product.isAvailable = :available', {
        available: query.available,
      });
    }

    if (query.published !== undefined) {
      qb.andWhere('product.isPublished = :published', {
        published: query.published,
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

  async getProductById(bakeryId: string, productId: string): Promise<Product> {
    const product = await this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect(
        'product.variants',
        'variants',
        'variants.deletedAt IS NULL',
      )
      .where('product.id = :productId', { productId })
      .andWhere('product.bakeryId = :bakeryId', { bakeryId })
      .andWhere('product.deletedAt IS NULL')
      .getOne();

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  async updateProduct(
    bakeryId: string,
    productId: string,
    dto: UpdateProductDto,
    performedBy?: string,
  ): Promise<Product> {
    const product = await this.getProductById(bakeryId, productId);
    const hasVariants = product.variants.length > 0;
    const nextPrice = dto.price ?? Number(product.price);
    const nextCompareAtPrice =
      dto.compareAtPrice !== undefined
        ? dto.compareAtPrice
        : product.compareAtPrice === null
          ? null
          : Number(product.compareAtPrice);

    this.validatePricePair(nextPrice, nextCompareAtPrice);

    if (
      hasVariants &&
      (dto.trackInventory !== undefined ||
        dto.stockQuantity !== undefined ||
        dto.lowStockThreshold !== undefined)
    ) {
      throw new BadRequestException(
        'Inventory for products with variants must be managed at the variant level',
      );
    }

    if (dto.categoryId && dto.categoryId !== product.categoryId) {
      await this.getCategoryById(bakeryId, dto.categoryId);
      product.categoryId = dto.categoryId;
    }

    if (dto.name) {
      product.name = dto.name.trim();
    }

    if (dto.slug && dto.slug !== product.slug) {
      product.slug = await this.ensureUniqueProductSlug(
        bakeryId,
        dto.slug,
        product.id,
      );
    }

    if (dto.description !== undefined) {
      product.description = dto.description.trim();
    }

    if (dto.price !== undefined) {
      product.price = dto.price;
    }

    if (dto.compareAtPrice !== undefined) {
      product.compareAtPrice = dto.compareAtPrice;
    }

    if (dto.costPrice !== undefined) {
      product.costPrice = dto.costPrice;
    }

    if (dto.sku !== undefined) {
      product.sku = dto.sku.trim();
    }

    if (dto.isAvailable !== undefined) {
      product.isAvailable = dto.isAvailable;
    }

    if (dto.isPublished !== undefined) {
      product.isPublished = dto.isPublished;
    }

    if (dto.isFeatured !== undefined) {
      product.isFeatured = dto.isFeatured;
    }

    if (dto.imageUrl !== undefined) {
      product.imageUrl = dto.imageUrl;
    }

    if (dto.preparationTimeMinutes !== undefined) {
      product.preparationTimeMinutes = dto.preparationTimeMinutes;
    }

    const previousStockQuantity = product.stockQuantity;

    if (dto.trackInventory !== undefined) {
      product.trackInventory = dto.trackInventory;
    }

    if (dto.stockQuantity !== undefined) {
      product.stockQuantity = dto.stockQuantity;
    }

    if (dto.lowStockThreshold !== undefined) {
      product.lowStockThreshold = dto.lowStockThreshold;
    }

    await this.productRepository.save(product);

    if (
      !hasVariants &&
      product.trackInventory &&
      dto.stockQuantity !== undefined &&
      dto.stockQuantity !== previousStockQuantity
    ) {
      await this.createInventoryMovement(this.dataSource.manager, {
        bakeryId,
        productId: product.id,
        type: InventoryMovementType.MANUAL_ADJUSTMENT,
        quantityChange: dto.stockQuantity - previousStockQuantity,
        quantityBefore: previousStockQuantity,
        quantityAfter: dto.stockQuantity,
        unitCost: product.costPrice ?? null,
        reason: 'Inventory quantity updated through product edit',
        reference: 'product:update',
        performedBy: performedBy ?? null,
        metadata: null,
      });
    }

    await this.identityDomainSyncService.syncBakeryState(bakeryId);
    return this.getProductById(bakeryId, product.id);
  }

  async removeProduct(bakeryId: string, productId: string): Promise<void> {
    await this.getProductById(bakeryId, productId);
    await this.productVariantRepository.softDelete({
      productId,
    });
    await this.productRepository.softDelete({
      id: productId,
      bakeryId,
    });
    await this.identityDomainSyncService.syncBakeryState(bakeryId);
  }

  async createVariant(
    bakeryId: string,
    productId: string,
    dto: CreateProductVariantDto,
    performedBy?: string,
  ): Promise<ProductVariant> {
    this.validatePricePair(dto.price, dto.compareAtPrice);
    const product = await this.getProductById(bakeryId, productId);

    if (
      product.variants.length === 0 &&
      product.trackInventory &&
      product.stockQuantity > 0
    ) {
      throw new BadRequestException(
        'Clear product-level stock before adding product variants',
      );
    }

    if (dto.isDefault) {
      await this.clearDefaultVariants(productId);
    }

    const existingVariantCount = product.variants.length;
    const variant = await this.productVariantRepository.save(
      this.productVariantRepository.create({
        productId,
        name: dto.name.trim(),
        price: dto.price,
        compareAtPrice: dto.compareAtPrice ?? null,
        costPrice: dto.costPrice ?? product.costPrice ?? null,
        sku: dto.sku?.trim() ?? null,
        isDefault: dto.isDefault ?? existingVariantCount === 0,
        isAvailable: dto.isAvailable ?? true,
        trackInventory: dto.trackInventory ?? true,
        stockQuantity: dto.stockQuantity ?? 0,
        lowStockThreshold: dto.lowStockThreshold ?? 0,
      }),
    );

    if (existingVariantCount === 0) {
      product.trackInventory = false;
      product.stockQuantity = 0;
      product.lowStockThreshold = 0;
      await this.productRepository.save(product);
    }

    if (variant.trackInventory && variant.stockQuantity > 0) {
      await this.createInventoryMovement(this.dataSource.manager, {
        bakeryId,
        productId,
        productVariantId: variant.id,
        type: InventoryMovementType.INITIAL_STOCK,
        quantityChange: variant.stockQuantity,
        quantityBefore: 0,
        quantityAfter: variant.stockQuantity,
        unitCost: variant.costPrice ?? product.costPrice ?? null,
        reason: 'Initial stock created with the new variant',
        reference: 'variant:create',
        performedBy: performedBy ?? null,
        metadata: null,
      });
    }

    return variant;
  }

  async updateVariant(
    bakeryId: string,
    productId: string,
    variantId: string,
    dto: UpdateProductVariantDto,
    performedBy?: string,
  ): Promise<ProductVariant> {
    await this.getProductById(bakeryId, productId);

    const variant = await this.productVariantRepository.findOne({
      where: {
        id: variantId,
        productId,
      },
    });

    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    const nextPrice = dto.price ?? Number(variant.price);
    const nextCompareAtPrice =
      dto.compareAtPrice !== undefined
        ? dto.compareAtPrice
        : variant.compareAtPrice === null
          ? null
          : Number(variant.compareAtPrice);

    this.validatePricePair(nextPrice, nextCompareAtPrice);

    if (dto.isDefault) {
      await this.clearDefaultVariants(productId);
    }

    const previousStockQuantity = variant.stockQuantity;
    const wasDefault = variant.isDefault;

    if (dto.name !== undefined) {
      variant.name = dto.name.trim();
    }

    if (dto.price !== undefined) {
      variant.price = dto.price;
    }

    if (dto.compareAtPrice !== undefined) {
      variant.compareAtPrice = dto.compareAtPrice;
    }

    if (dto.costPrice !== undefined) {
      variant.costPrice = dto.costPrice;
    }

    if (dto.sku !== undefined) {
      variant.sku = dto.sku.trim();
    }

    if (dto.isDefault !== undefined) {
      variant.isDefault = dto.isDefault;
    }

    if (dto.isAvailable !== undefined) {
      variant.isAvailable = dto.isAvailable;
    }

    if (dto.trackInventory !== undefined) {
      variant.trackInventory = dto.trackInventory;
    }

    if (dto.stockQuantity !== undefined) {
      variant.stockQuantity = dto.stockQuantity;
    }

    if (dto.lowStockThreshold !== undefined) {
      variant.lowStockThreshold = dto.lowStockThreshold;
    }

    const updatedVariant = await this.productVariantRepository.save(variant);

    if (
      updatedVariant.trackInventory &&
      dto.stockQuantity !== undefined &&
      dto.stockQuantity !== previousStockQuantity
    ) {
      await this.createInventoryMovement(this.dataSource.manager, {
        bakeryId,
        productId,
        productVariantId: updatedVariant.id,
        type: InventoryMovementType.MANUAL_ADJUSTMENT,
        quantityChange: dto.stockQuantity - previousStockQuantity,
        quantityBefore: previousStockQuantity,
        quantityAfter: dto.stockQuantity,
        unitCost: updatedVariant.costPrice ?? null,
        reason: 'Inventory quantity updated through variant edit',
        reference: 'variant:update',
        performedBy: performedBy ?? null,
        metadata: null,
      });
    }

    if (wasDefault && dto.isDefault === false) {
      await this.ensureFallbackDefaultVariant(productId);
    }

    return updatedVariant;
  }

  async removeVariant(
    bakeryId: string,
    productId: string,
    variantId: string,
  ): Promise<void> {
    const product = await this.getProductById(bakeryId, productId);

    const variant = await this.productVariantRepository.findOne({
      where: {
        id: variantId,
        productId,
      },
    });

    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    await this.productVariantRepository.softDelete({
      id: variantId,
      productId,
    });

    if (variant.isDefault) {
      const fallbackVariant = await this.productVariantRepository.findOne({
        where: {
          productId,
        },
        order: {
          createdAt: 'ASC',
        },
      });

      if (fallbackVariant) {
        fallbackVariant.isDefault = true;
        await this.productVariantRepository.save(fallbackVariant);
      } else {
        product.trackInventory = true;
        await this.productRepository.save(product);
      }
    }
  }

  async getPublicMenu(slug: string, query: QueryProductsDto) {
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

    const categories = await this.listCategories(bakery.id, true);
    const products = await this.listProducts(bakery.id, {
      ...query,
      available: undefined,
      published: true,
    });
    const storefrontProducts = products
      .filter((product) => product.category?.isActive)
      .map((product) => {
        const storefrontProduct = buildStorefrontProductView(product);

        return {
          ...storefrontProduct,
          pricing: {
            ...storefrontProduct.pricing,
            currency: bakery.settings?.currency ?? 'USD',
          },
        };
      })
      .filter((product) =>
        query.available === undefined
          ? true
          : product.orderable === query.available,
      );

    return {
      bakery: {
        id: bakery.id,
        name: bakery.name,
        slug: bakery.slug,
        email: bakery.email,
        phone: bakery.phone,
        city: bakery.city,
        state: bakery.state,
        country: bakery.country,
        logoUrl: bakery.logoUrl,
        bannerUrl: bakery.bannerUrl,
        currency: bakery.settings?.currency ?? 'USD',
        allowOnlineOrders: bakery.settings?.allowOnlineOrders ?? false,
        allowCashOnDelivery: bakery.settings?.allowCashOnDelivery ?? false,
        defaultPaymentProvider: bakery.settings?.defaultPaymentProvider ?? null,
        taxRate: bakery.settings?.taxRate ?? 0,
      },
      categories,
      products: storefrontProducts,
    };
  }

  async getAdminMenu(bakeryId: string, query: QueryProductsDto) {
    const [categories, products] = await Promise.all([
      this.listCategories(bakeryId),
      this.listProducts(bakeryId, query),
    ]);

    return {
      categories,
      products: products.map((product) => buildStorefrontProductView(product)),
    };
  }

  private async ensureUniqueProductSlug(
    bakeryId: string,
    slugSeed: string,
    productId?: string,
  ): Promise<string> {
    const baseSlug = this.slugify(slugSeed);
    let slug = baseSlug;
    let suffix = 1;

    while (await this.productSlugExists(bakeryId, slug, productId)) {
      suffix += 1;
      slug = `${baseSlug}-${suffix}`;
    }

    return slug;
  }

  private async productSlugExists(
    bakeryId: string,
    slug: string,
    productId?: string,
  ): Promise<boolean> {
    const qb = this.productRepository
      .createQueryBuilder('product')
      .where('product.bakeryId = :bakeryId', { bakeryId })
      .andWhere('product.slug = :slug', { slug })
      .andWhere('product.deletedAt IS NULL');

    if (productId) {
      qb.andWhere('product.id != :productId', { productId });
    }

    return (await qb.getCount()) > 0;
  }

  private slugify(value: string): string {
    return (
      value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'product'
    );
  }

  private normalizeVariantDefaults(
    variants: CreateProductVariantDto[],
  ): CreateProductVariantDto[] {
    const defaultVariants = variants.filter((variant) => variant.isDefault);

    if (defaultVariants.length > 1) {
      throw new BadRequestException(
        'Only one product variant can be marked as default',
      );
    }

    if (defaultVariants.length === 0 && variants.length > 0) {
      return variants.map((variant, index) => ({
        ...variant,
        isDefault: index === 0,
      }));
    }

    return variants;
  }

  private async clearDefaultVariants(productId: string): Promise<void> {
    await this.productVariantRepository.update(
      {
        productId,
      },
      {
        isDefault: false,
      },
    );
  }

  private async ensureFallbackDefaultVariant(productId: string): Promise<void> {
    const currentDefault = await this.productVariantRepository.findOne({
      where: {
        productId,
        isDefault: true,
      },
    });

    if (currentDefault) {
      return;
    }

    const fallbackVariant = await this.productVariantRepository.findOne({
      where: {
        productId,
      },
      order: {
        createdAt: 'ASC',
      },
    });

    if (fallbackVariant) {
      fallbackVariant.isDefault = true;
      await this.productVariantRepository.save(fallbackVariant);
    }
  }

  private validatePricePair(
    price: number,
    compareAtPrice?: number | null,
  ): void {
    if (
      compareAtPrice !== null &&
      compareAtPrice !== undefined &&
      compareAtPrice < price
    ) {
      throw new BadRequestException(
        'compareAtPrice must be greater than or equal to price',
      );
    }
  }

  private assertProductInventoryConfiguration(dto: CreateProductDto): void {
    if (
      dto.variants?.length &&
      ((dto.stockQuantity ?? 0) > 0 || (dto.lowStockThreshold ?? 0) > 0)
    ) {
      throw new BadRequestException(
        'Use variant-level stock configuration when creating a product with variants',
      );
    }
  }

  private async createInventoryMovement(
    manager: EntityManager,
    payload: {
      bakeryId: string;
      productId: string;
      productVariantId?: string | null;
      type: InventoryMovementType;
      quantityChange: number;
      quantityBefore: number;
      quantityAfter: number;
      unitCost: number | null;
      reason: string | null;
      reference: string | null;
      performedBy: string | null;
      metadata: Record<string, unknown> | null;
    },
  ): Promise<void> {
    const movementRepository = manager.getRepository(InventoryMovement);

    await movementRepository.save(
      movementRepository.create({
        bakeryId: payload.bakeryId,
        productId: payload.productId,
        productVariantId: payload.productVariantId ?? null,
        type: payload.type,
        quantityChange: payload.quantityChange,
        quantityBefore: payload.quantityBefore,
        quantityAfter: payload.quantityAfter,
        unitCost: payload.unitCost,
        reason: payload.reason,
        reference: payload.reference,
        performedBy: payload.performedBy,
        metadata: payload.metadata,
      }),
    );
  }
}
