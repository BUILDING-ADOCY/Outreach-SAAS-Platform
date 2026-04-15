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
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryStock = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const location_entity_1 = require("../../location/entities/location.entity");
const product_variant_entity_1 = require("./product-variant.entity");
const product_entity_1 = require("./product.entity");
let InventoryStock = class InventoryStock {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, locationId: { required: true, type: () => String }, location: { required: true, type: () => require("../../location/entities/location.entity").Location }, productId: { required: true, type: () => String }, product: { required: true, type: () => require("./product.entity").Product }, productVariantId: { required: true, type: () => String, nullable: true }, productVariant: { required: true, type: () => require("./product-variant.entity").ProductVariant, nullable: true }, trackInventory: { required: true, type: () => Boolean }, stockQuantity: { required: true, type: () => Number }, lowStockThreshold: { required: true, type: () => Number }, updatedAt: { required: true, type: () => Date }, createdAt: { required: true, type: () => Date } };
    }
};
exports.InventoryStock = InventoryStock;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], InventoryStock.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryStock.prototype, "locationId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => location_entity_1.Location, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'locationId' }),
    __metadata("design:type", location_entity_1.Location)
], InventoryStock.prototype, "location", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryStock.prototype, "productId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => product_entity_1.Product, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'productId' }),
    __metadata("design:type", product_entity_1.Product)
], InventoryStock.prototype, "product", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryStock.prototype, "productVariantId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => product_variant_entity_1.ProductVariant, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'productVariantId' }),
    __metadata("design:type", Object)
], InventoryStock.prototype, "productVariant", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: true }),
    __metadata("design:type", Boolean)
], InventoryStock.prototype, "trackInventory", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], InventoryStock.prototype, "stockQuantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], InventoryStock.prototype, "lowStockThreshold", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], InventoryStock.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], InventoryStock.prototype, "createdAt", void 0);
exports.InventoryStock = InventoryStock = __decorate([
    (0, typeorm_1.Entity)('inventory_stocks'),
    (0, typeorm_1.Index)(['locationId', 'productId']),
    (0, typeorm_1.Index)(['locationId', 'productVariantId'])
], InventoryStock);
