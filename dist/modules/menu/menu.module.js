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
const identity_client_module_1 = require("../identity-client/identity-client.module");
const category_controller_1 = require("./category.controller");
const inventory_controller_1 = require("./inventory.controller");
const inventory_service_1 = require("./inventory.service");
const product_controller_1 = require("./product.controller");
const menu_service_1 = require("./menu.service");
const category_entity_1 = require("./entities/category.entity");
const inventory_movement_entity_1 = require("./entities/inventory-movement.entity");
const inventory_stock_entity_1 = require("./entities/inventory-stock.entity");
const product_location_availability_entity_1 = require("./entities/product-location-availability.entity");
const product_variant_entity_1 = require("./entities/product-variant.entity");
const product_entity_1 = require("./entities/product.entity");
let MenuModule = class MenuModule {
};
exports.MenuModule = MenuModule;
exports.MenuModule = MenuModule = __decorate([
    (0, common_1.Module)({
        imports: [
            identity_client_module_1.IdentityClientModule,
            typeorm_1.TypeOrmModule.forFeature([
                bakery_entity_1.Bakery,
                category_entity_1.Category,
                product_entity_1.Product,
                product_variant_entity_1.ProductVariant,
                inventory_movement_entity_1.InventoryMovement,
                inventory_stock_entity_1.InventoryStock,
                product_location_availability_entity_1.ProductLocationAvailability,
            ]),
        ],
        controllers: [category_controller_1.CategoryController, product_controller_1.ProductController, inventory_controller_1.InventoryController],
        providers: [menu_service_1.MenuService, inventory_service_1.InventoryService],
        exports: [menu_service_1.MenuService, inventory_service_1.InventoryService, typeorm_1.TypeOrmModule],
    })
], MenuModule);
