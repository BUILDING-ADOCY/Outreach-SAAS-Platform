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
exports.MenuService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bakery_entity_1 = require("../bakery/entities/bakery.entity");
const category_entity_1 = require("./entities/category.entity");
const product_variant_entity_1 = require("./entities/product-variant.entity");
const product_entity_1 = require("./entities/product.entity");
let MenuService = class MenuService {
    constructor(bakeryRepository, categoryRepository, productRepository, productVariantRepository) {
        this.bakeryRepository = bakeryRepository;
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
    }
    async createCategory(bakeryId, dto) {
        const name = dto.name.trim();
        const categoryExists = await this.categoryRepository.exists({
            where: {
                bakeryId,
                name,
            },
        });
        if (categoryExists) {
            throw new common_1.ConflictException('Category name already exists for this bakery');
        }
        return this.categoryRepository.save(this.categoryRepository.create({
            bakeryId,
            name,
            description: dto.description?.trim() ?? null,
            isActive: dto.isActive ?? true,
            sortOrder: dto.sortOrder ?? 0,
        }));
    }
    async listCategories(bakeryId, activeOnly = false) {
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
    async getCategoryById(bakeryId, categoryId) {
        const category = await this.categoryRepository.findOne({
            where: {
                id: categoryId,
                bakeryId,
            },
        });
        if (!category) {
            throw new common_1.NotFoundException('Category not found');
        }
        return category;
    }
    async updateCategory(bakeryId, categoryId, dto) {
        const category = await this.getCategoryById(bakeryId, categoryId);
        if (dto.name && dto.name.trim() !== category.name) {
            const nameExists = await this.categoryRepository.exists({
                where: {
                    bakeryId,
                    name: dto.name.trim(),
                },
            });
            if (nameExists) {
                throw new common_1.ConflictException('Category name already exists for this bakery');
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
    async removeCategory(bakeryId, categoryId) {
        await this.getCategoryById(bakeryId, categoryId);
        await this.categoryRepository.softDelete({
            id: categoryId,
            bakeryId,
        });
    }
    async createProduct(bakeryId, dto) {
        await this.getCategoryById(bakeryId, dto.categoryId);
        const product = await this.productRepository.save(this.productRepository.create({
            bakeryId,
            categoryId: dto.categoryId,
            name: dto.name.trim(),
            slug: await this.ensureUniqueProductSlug(bakeryId, dto.slug ?? dto.name),
            description: dto.description?.trim() ?? null,
            price: dto.price,
            compareAtPrice: dto.compareAtPrice ?? null,
            sku: dto.sku?.trim() ?? null,
            isAvailable: dto.isAvailable ?? true,
            isFeatured: dto.isFeatured ?? false,
            imageUrl: dto.imageUrl ?? null,
            preparationTimeMinutes: dto.preparationTimeMinutes ?? 0,
        }));
        if (dto.variants?.length) {
            const variants = this.normalizeVariantDefaults(dto.variants).map((variant) => this.productVariantRepository.create({
                productId: product.id,
                name: variant.name.trim(),
                price: variant.price,
                sku: variant.sku?.trim() ?? null,
                isDefault: variant.isDefault ?? false,
                stockQuantity: variant.stockQuantity ?? 0,
            }));
            await this.productVariantRepository.save(variants);
        }
        return this.getProductById(bakeryId, product.id);
    }
    async listProducts(bakeryId, query) {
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
    async getProductById(bakeryId, productId) {
        const product = await this.productRepository
            .createQueryBuilder('product')
            .leftJoinAndSelect('product.category', 'category')
            .leftJoinAndSelect('product.variants', 'variants', 'variants.deletedAt IS NULL')
            .where('product.id = :productId', { productId })
            .andWhere('product.bakeryId = :bakeryId', { bakeryId })
            .andWhere('product.deletedAt IS NULL')
            .getOne();
        if (!product) {
            throw new common_1.NotFoundException('Product not found');
        }
        return product;
    }
    async updateProduct(bakeryId, productId, dto) {
        const product = await this.getProductById(bakeryId, productId);
        if (dto.categoryId && dto.categoryId !== product.categoryId) {
            await this.getCategoryById(bakeryId, dto.categoryId);
            product.categoryId = dto.categoryId;
        }
        if (dto.name) {
            product.name = dto.name.trim();
        }
        if (dto.slug && dto.slug !== product.slug) {
            product.slug = await this.ensureUniqueProductSlug(bakeryId, dto.slug, product.id);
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
    async removeProduct(bakeryId, productId) {
        await this.getProductById(bakeryId, productId);
        await this.productVariantRepository.softDelete({
            productId,
        });
        await this.productRepository.softDelete({
            id: productId,
            bakeryId,
        });
    }
    async createVariant(bakeryId, productId, dto) {
        await this.getProductById(bakeryId, productId);
        if (dto.isDefault) {
            await this.clearDefaultVariants(productId);
        }
        const existingVariantCount = await this.productVariantRepository.count({
            where: {
                productId,
            },
        });
        return this.productVariantRepository.save(this.productVariantRepository.create({
            productId,
            name: dto.name.trim(),
            price: dto.price,
            sku: dto.sku?.trim() ?? null,
            isDefault: dto.isDefault ?? existingVariantCount === 0,
            stockQuantity: dto.stockQuantity ?? 0,
        }));
    }
    async updateVariant(bakeryId, productId, variantId, dto) {
        await this.getProductById(bakeryId, productId);
        const variant = await this.productVariantRepository.findOne({
            where: {
                id: variantId,
                productId,
            },
        });
        if (!variant) {
            throw new common_1.NotFoundException('Product variant not found');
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
    async removeVariant(bakeryId, productId, variantId) {
        await this.getProductById(bakeryId, productId);
        const variant = await this.productVariantRepository.findOne({
            where: {
                id: variantId,
                productId,
            },
        });
        if (!variant) {
            throw new common_1.NotFoundException('Product variant not found');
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
    async getPublicMenu(slug, query) {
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
            throw new common_1.NotFoundException('Bakery not found');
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
    async getAdminMenu(bakeryId, query) {
        const [categories, products] = await Promise.all([
            this.listCategories(bakeryId),
            this.listProducts(bakeryId, query),
        ]);
        return {
            categories,
            products,
        };
    }
    async ensureUniqueProductSlug(bakeryId, slugSeed, productId) {
        const baseSlug = this.slugify(slugSeed);
        let slug = baseSlug;
        let suffix = 1;
        while (await this.productSlugExists(bakeryId, slug, productId)) {
            suffix += 1;
            slug = `${baseSlug}-${suffix}`;
        }
        return slug;
    }
    async productSlugExists(bakeryId, slug, productId) {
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
    slugify(value) {
        return (value
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'product');
    }
    normalizeVariantDefaults(variants) {
        const defaultVariants = variants.filter((variant) => variant.isDefault);
        if (defaultVariants.length > 1) {
            throw new common_1.BadRequestException('Only one product variant can be marked as default');
        }
        if (defaultVariants.length === 0 && variants.length > 0) {
            return variants.map((variant, index) => ({
                ...variant,
                isDefault: index === 0,
            }));
        }
        return variants;
    }
    async clearDefaultVariants(productId) {
        await this.productVariantRepository.update({
            productId,
        }, {
            isDefault: false,
        });
    }
};
exports.MenuService = MenuService;
exports.MenuService = MenuService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(bakery_entity_1.Bakery)),
    __param(1, (0, typeorm_1.InjectRepository)(category_entity_1.Category)),
    __param(2, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(3, (0, typeorm_1.InjectRepository)(product_variant_entity_1.ProductVariant)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], MenuService);
