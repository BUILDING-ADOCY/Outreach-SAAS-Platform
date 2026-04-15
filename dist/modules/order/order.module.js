"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const bakery_module_1 = require("../bakery/bakery.module");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const customer_entity_1 = require("../customer/entities/customer.entity");
const location_entity_1 = require("../location/entities/location.entity");
const inventory_stock_entity_1 = require("../menu/entities/inventory-stock.entity");
const product_location_availability_entity_1 = require("../menu/entities/product-location-availability.entity");
const product_variant_entity_1 = require("../menu/entities/product-variant.entity");
const product_entity_1 = require("../menu/entities/product.entity");
const notification_module_1 = require("../notification/notification.module");
const outbox_module_1 = require("../outbox/outbox.module");
const order_controller_1 = require("./order.controller");
const public_order_controller_1 = require("./public-order.controller");
const order_service_1 = require("./order.service");
const order_event_entity_1 = require("./entities/order-event.entity");
const order_item_entity_1 = require("./entities/order-item.entity");
const order_entity_1 = require("./entities/order.entity");
let OrderModule = class OrderModule {
};
exports.OrderModule = OrderModule;
exports.OrderModule = OrderModule = __decorate([
    (0, common_1.Module)({
        imports: [
            bakery_module_1.BakeryModule,
            notification_module_1.NotificationModule,
            outbox_module_1.OutboxModule,
            typeorm_1.TypeOrmModule.forFeature([
                order_entity_1.Order,
                order_item_entity_1.OrderItem,
                order_event_entity_1.OrderEvent,
                product_entity_1.Product,
                product_variant_entity_1.ProductVariant,
                product_location_availability_entity_1.ProductLocationAvailability,
                inventory_stock_entity_1.InventoryStock,
                customer_entity_1.Customer,
                bakery_settings_entity_1.BakerySettings,
                location_entity_1.Location,
            ]),
        ],
        controllers: [order_controller_1.OrderController, public_order_controller_1.PublicOrderController],
        providers: [order_service_1.OrderService],
        exports: [order_service_1.OrderService, typeorm_1.TypeOrmModule],
    })
], OrderModule);
