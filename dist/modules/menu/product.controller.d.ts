import { CreateProductDto } from './dto/create-product.dto';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { MenuService } from './menu.service';
export declare class ProductController {
    private readonly menuService;
    constructor(menuService: MenuService);
    getPublicMenu(slug: string, query: QueryProductsDto): Promise<{
        message: string;
        data: {
            bakery: {
                id: string;
                name: string;
                slug: string;
                logoUrl: string | null;
                bannerUrl: string | null;
                currency: string;
            };
            categories: import("./entities/category.entity").Category[];
            products: import("./entities/product.entity").Product[];
        };
    }>;
    getAdminMenu(bakeryId: string, query: QueryProductsDto): Promise<{
        message: string;
        data: {
            categories: import("./entities/category.entity").Category[];
            products: import("./entities/product.entity").Product[];
        };
    }>;
    createProduct(bakeryId: string, dto: CreateProductDto): Promise<{
        message: string;
        data: import("./entities/product.entity").Product;
    }>;
    listProducts(bakeryId: string, query: QueryProductsDto): Promise<{
        message: string;
        data: import("./entities/product.entity").Product[];
    }>;
    getProduct(bakeryId: string, productId: string): Promise<{
        message: string;
        data: import("./entities/product.entity").Product;
    }>;
    updateProduct(bakeryId: string, productId: string, dto: UpdateProductDto): Promise<{
        message: string;
        data: import("./entities/product.entity").Product;
    }>;
    removeProduct(bakeryId: string, productId: string): Promise<{
        message: string;
        data: null;
    }>;
    createVariant(bakeryId: string, productId: string, dto: CreateProductVariantDto): Promise<{
        message: string;
        data: import("./entities/product-variant.entity").ProductVariant;
    }>;
    updateVariant(bakeryId: string, productId: string, variantId: string, dto: UpdateProductVariantDto): Promise<{
        message: string;
        data: import("./entities/product-variant.entity").ProductVariant;
    }>;
    removeVariant(bakeryId: string, productId: string, variantId: string): Promise<{
        message: string;
        data: null;
    }>;
}
