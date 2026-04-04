import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Bakery } from '../bakery/entities/bakery.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { Category } from './entities/category.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { Product } from './entities/product.entity';

@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(Bakery)
    private readonly bakeryRepository: Repository<Bakery>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly productVariantRepository: Repository<ProductVariant>,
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
  ): Promise<Product> {
    await this.getCategoryById(bakeryId, dto.categoryId);

    const product = await this.productRepository.save(
      this.productRepository.create({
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
        sku: dto.sku?.trim() ?? null,
        isAvailable: dto.isAvailable ?? true,
        isFeatured: dto.isFeatured ?? false,
        imageUrl: dto.imageUrl ?? null,
        preparationTimeMinutes: dto.preparationTimeMinutes ?? 0,
      }),
    );

    if (dto.variants?.length) {
      const variants = this.normalizeVariantDefaults(dto.variants).map(
        (variant) =>
          this.productVariantRepository.create({
            productId: product.id,
            name: variant.name.trim(),
            price: variant.price,
            sku: variant.sku?.trim() ?? null,
            isDefault: variant.isDefault ?? false,
            stockQuantity: variant.stockQuantity ?? 0,
          }),
      );

      await this.productVariantRepository.save(variants);
    }

    return this.getProductById(bakeryId, product.id);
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
  ): Promise<Product> {
    const product = await this.getProductById(bakeryId, productId);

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

    if (dto.sku !== undefined) {
      product.sku = dto.sku.trim();
    }

    if (dto.isAvailable !== undefined) {
      product.isAvailable = dto.isAvailable;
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

    await this.productRepository.save(product);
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
  }

  async createVariant(
    bakeryId: string,
    productId: string,
    dto: CreateProductVariantDto,
  ): Promise<ProductVariant> {
    await this.getProductById(bakeryId, productId);

    if (dto.isDefault) {
      await this.clearDefaultVariants(productId);
    }

    const existingVariantCount = await this.productVariantRepository.count({
      where: {
        productId,
      },
    });

    return this.productVariantRepository.save(
      this.productVariantRepository.create({
        productId,
        name: dto.name.trim(),
        price: dto.price,
        sku: dto.sku?.trim() ?? null,
        isDefault: dto.isDefault ?? existingVariantCount === 0,
        stockQuantity: dto.stockQuantity ?? 0,
      }),
    );
  }

  async updateVariant(
    bakeryId: string,
    productId: string,
    variantId: string,
    dto: UpdateProductVariantDto,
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

    if (dto.isDefault) {
      await this.clearDefaultVariants(productId);
    }

    if (dto.name !== undefined) {
      variant.name = dto.name.trim();
    }

    if (dto.price !== undefined) {
      variant.price = dto.price;
    }

    if (dto.sku !== undefined) {
      variant.sku = dto.sku.trim();
    }

    if (dto.isDefault !== undefined) {
      variant.isDefault = dto.isDefault;
    }

    if (dto.stockQuantity !== undefined) {
      variant.stockQuantity = dto.stockQuantity;
    }

    return this.productVariantRepository.save(variant);
  }

  async removeVariant(
    bakeryId: string,
    productId: string,
    variantId: string,
  ): Promise<void> {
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
      available: true,
    });

    return {
      bakery: {
        id: bakery.id,
        name: bakery.name,
        slug: bakery.slug,
        logoUrl: bakery.logoUrl,
        bannerUrl: bakery.bannerUrl,
        currency: bakery.settings?.currency ?? 'USD',
      },
      categories,
      products: products.filter((product) => product.category?.isActive),
    };
  }

  async getAdminMenu(bakeryId: string, query: QueryProductsDto) {
    const [categories, products] = await Promise.all([
      this.listCategories(bakeryId),
      this.listProducts(bakeryId, query),
    ]);

    return {
      categories,
      products,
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
}
