"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const audit_module_1 = require("../audit/audit.module");
const bakery_module_1 = require("../bakery/bakery.module");
const location_module_1 = require("../location/location.module");
const menu_module_1 = require("../menu/menu.module");
const order_module_1 = require("../order/order.module");
const cart_controller_1 = require("./cart.controller");
const public_cart_controller_1 = require("./public-cart.controller");
const cart_service_1 = require("./cart.service");
const checkout_service_1 = require("./checkout.service");
const cart_entity_1 = require("./entities/cart.entity");
const cart_item_entity_1 = require("./entities/cart-item.entity");
const checkout_session_entity_1 = require("./entities/checkout-session.entity");
const product_entity_1 = require("../menu/entities/product.entity");
const product_variant_entity_1 = require("../menu/entities/product-variant.entity");
const product_location_availability_entity_1 = require("../menu/entities/product-location-availability.entity");
const location_entity_1 = require("../location/entities/location.entity");
const customer_entity_1 = require("../customer/entities/customer.entity");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
let CartModule = class CartModule {
};
exports.CartModule = CartModule;
exports.CartModule = CartModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                cart_entity_1.Cart,
                cart_item_entity_1.CartItem,
                checkout_session_entity_1.CheckoutSession,
                product_entity_1.Product,
                product_variant_entity_1.ProductVariant,
                product_location_availability_entity_1.ProductLocationAvailability,
                location_entity_1.Location,
                customer_entity_1.Customer,
                bakery_settings_entity_1.BakerySettings,
            ]),
            bakery_module_1.BakeryModule,
            menu_module_1.MenuModule,
            location_module_1.LocationModule,
            order_module_1.OrderModule,
            audit_module_1.AuditModule,
        ],
        controllers: [cart_controller_1.CartController, public_cart_controller_1.PublicCartController],
        providers: [cart_service_1.CartService, checkout_service_1.CheckoutService],
        exports: [cart_service_1.CartService, checkout_service_1.CheckoutService],
    })
], CartModule);
