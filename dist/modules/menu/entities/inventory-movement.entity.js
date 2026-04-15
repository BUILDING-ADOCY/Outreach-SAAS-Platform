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
exports.InventoryMovement = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const inventory_movement_type_enum_1 = require("../../../common/enums/inventory-movement-type.enum");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
const location_entity_1 = require("../../location/entities/location.entity");
const product_variant_entity_1 = require("./product-variant.entity");
const product_entity_1 = require("./product.entity");
let InventoryMovement = class InventoryMovement {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, locationId: { required: true, type: () => String, nullable: true }, location: { required: true, type: () => require("../../location/entities/location.entity").Location, nullable: true }, productId: { required: true, type: () => String }, product: { required: true, type: () => require("./product.entity").Product }, productVariantId: { required: true, type: () => String, nullable: true }, productVariant: { required: true, type: () => require("./product-variant.entity").ProductVariant, nullable: true }, type: { required: true, enum: require("../../../common/enums/inventory-movement-type.enum").InventoryMovementType }, quantityChange: { required: true, type: () => Number }, quantityBefore: { required: true, type: () => Number }, quantityAfter: { required: true, type: () => Number }, unitCost: { required: true, type: () => Number, nullable: true }, reason: { required: true, type: () => String, nullable: true }, reference: { required: true, type: () => String, nullable: true }, performedBy: { required: true, type: () => String, nullable: true }, metadata: { required: true, type: () => Object, nullable: true }, createdAt: { required: true, type: () => Date } };
    }
};
exports.InventoryMovement = InventoryMovement;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], InventoryMovement.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryMovement.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], InventoryMovement.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "locationId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => location_entity_1.Location, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'locationId' }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "location", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryMovement.prototype, "productId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => product_entity_1.Product, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'productId' }),
    __metadata("design:type", product_entity_1.Product)
], InventoryMovement.prototype, "product", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "productVariantId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => product_variant_entity_1.ProductVariant, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'productVariantId' }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "productVariant", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: inventory_movement_type_enum_1.InventoryMovementType,
    }),
    __metadata("design:type", String)
], InventoryMovement.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], InventoryMovement.prototype, "quantityChange", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], InventoryMovement.prototype, "quantityBefore", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], InventoryMovement.prototype, "quantityAfter", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 10, scale: 2, nullable: true }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "unitCost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "reason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "reference", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "performedBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], InventoryMovement.prototype, "createdAt", void 0);
exports.InventoryMovement = InventoryMovement = __decorate([
    (0, typeorm_1.Entity)('inventory_movements'),
    (0, typeorm_1.Index)(['bakeryId', 'productId', 'createdAt']),
    (0, typeorm_1.Index)(['bakeryId', 'productVariantId', 'createdAt']),
    (0, typeorm_1.Index)(['locationId', 'createdAt'])
], InventoryMovement);
