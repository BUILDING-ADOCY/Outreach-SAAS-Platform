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
export declare class MenuService {
    private readonly bakeryRepository;
    private readonly categoryRepository;
    private readonly productRepository;
    private readonly productVariantRepository;
    constructor(bakeryRepository: Repository<Bakery>, categoryRepository: Repository<Category>, productRepository: Repository<Product>, productVariantRepository: Repository<ProductVariant>);
    createCategory(bakeryId: string, dto: CreateCategoryDto): Promise<Category>;
    listCategories(bakeryId: string, activeOnly?: boolean): Promise<Category[]>;
    getCategoryById(bakeryId: string, categoryId: string): Promise<Category>;
    updateCategory(bakeryId: string, categoryId: string, dto: UpdateCategoryDto): Promise<Category>;
    removeCategory(bakeryId: string, categoryId: string): Promise<void>;
    createProduct(bakeryId: string, dto: CreateProductDto): Promise<Product>;
    listProducts(bakeryId: string, query: QueryProductsDto): Promise<Product[]>;
    getProductById(bakeryId: string, productId: string): Promise<Product>;
    updateProduct(bakeryId: string, productId: string, dto: UpdateProductDto): Promise<Product>;
    removeProduct(bakeryId: string, productId: string): Promise<void>;
    createVariant(bakeryId: string, productId: string, dto: CreateProductVariantDto): Promise<ProductVariant>;
    updateVariant(bakeryId: string, productId: string, variantId: string, dto: UpdateProductVariantDto): Promise<ProductVariant>;
    removeVariant(bakeryId: string, productId: string, variantId: string): Promise<void>;
    getPublicMenu(slug: string, query: QueryProductsDto): Promise<{
        bakery: {
            id: string;
            name: string;
            slug: string;
            logoUrl: string | null;
            bannerUrl: string | null;
            currency: string;
        };
        categories: Category[];
        products: Product[];
    }>;
    getAdminMenu(bakeryId: string, query: QueryProductsDto): Promise<{
        categories: Category[];
        products: Product[];
    }>;
    private ensureUniqueProductSlug;
    private productSlugExists;
    private slugify;
    private normalizeVariantDefaults;
    private clearDefaultVariants;
}
