"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MenuModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const bakery_entity_1 = require("../bakery/entities/bakery.entity");
const category_controller_1 = require("./category.controller");
const product_controller_1 = require("./product.controller");
const menu_service_1 = require("./menu.service");
const category_entity_1 = require("./entities/category.entity");
const product_variant_entity_1 = require("./entities/product-variant.entity");
const product_entity_1 = require("./entities/product.entity");
let MenuModule = class MenuModule {
};
exports.MenuModule = MenuModule;
exports.MenuModule = MenuModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([bakery_entity_1.Bakery, category_entity_1.Category, product_entity_1.Product, product_variant_entity_1.ProductVariant]),
        ],
        controllers: [category_controller_1.CategoryController, product_controller_1.ProductController],
        providers: [menu_service_1.MenuService],
        exports: [menu_service_1.MenuService, typeorm_1.TypeOrmModule],
    })
], MenuModule);
