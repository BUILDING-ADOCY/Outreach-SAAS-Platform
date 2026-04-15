import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { MenuService } from './menu.service';
export declare class CategoryController {
    private readonly menuService;
    constructor(menuService: MenuService);
    createCategory(bakeryId: string, dto: CreateCategoryDto): Promise<{
        message: string;
        data: import("./entities/category.entity").Category;
    }>;
    listCategories(bakeryId: string): Promise<{
        message: string;
        data: import("./entities/category.entity").Category[];
    }>;
    getCategory(bakeryId: string, categoryId: string): Promise<{
        message: string;
        data: import("./entities/category.entity").Category;
    }>;
    updateCategory(bakeryId: string, categoryId: string, dto: UpdateCategoryDto): Promise<{
        message: string;
        data: import("./entities/category.entity").Category;
    }>;
    removeCategory(bakeryId: string, categoryId: string): Promise<{
        message: string;
        data: null;
    }>;
}
