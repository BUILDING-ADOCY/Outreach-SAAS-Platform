"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const bcrypt = __importStar(require("bcrypt"));
const payment_provider_enum_1 = require("../../common/enums/payment-provider.enum");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const user_entity_1 = require("../../modules/auth/entities/user.entity");
const bakery_settings_entity_1 = require("../../modules/bakery/entities/bakery-settings.entity");
const bakery_entity_1 = require("../../modules/bakery/entities/bakery.entity");
const category_entity_1 = require("../../modules/menu/entities/category.entity");
const product_variant_entity_1 = require("../../modules/menu/entities/product-variant.entity");
const product_entity_1 = require("../../modules/menu/entities/product.entity");
const data_source_1 = __importDefault(require("../data-source"));
async function seed() {
    await data_source_1.default.initialize();
    const bakeryRepository = data_source_1.default.getRepository(bakery_entity_1.Bakery);
    const bakerySettingsRepository = data_source_1.default.getRepository(bakery_settings_entity_1.BakerySettings);
    const userRepository = data_source_1.default.getRepository(user_entity_1.User);
    const categoryRepository = data_source_1.default.getRepository(category_entity_1.Category);
    const productRepository = data_source_1.default.getRepository(product_entity_1.Product);
    const variantRepository = data_source_1.default.getRepository(product_variant_entity_1.ProductVariant);
    const existingBakery = await bakeryRepository.findOne({
        where: {
            slug: 'sweet-crumbs',
        },
    });
    if (existingBakery) {
        console.log('Seed data already exists for sweet-crumbs.');
        await data_source_1.default.destroy();
        return;
    }
    const bakery = await bakeryRepository.save(bakeryRepository.create({
        name: 'Sweet Crumbs Bakery',
        slug: 'sweet-crumbs',
        email: 'owner@sweetcrumbs.test',
        phone: '+15551234567',
        address: '42 Main Street',
        city: 'Austin',
        state: 'Texas',
        country: 'USA',
        postalCode: '78701',
        logoUrl: 'https://cdn.example.com/sweet-crumbs/logo.png',
        bannerUrl: 'https://cdn.example.com/sweet-crumbs/banner.png',
        isActive: true,
    }));
    await bakerySettingsRepository.save(bakerySettingsRepository.create({
        bakeryId: bakery.id,
        currency: 'USD',
        timezone: 'America/Chicago',
        orderPrefix: 'SWT',
        allowOnlineOrders: true,
        allowCashOnDelivery: true,
        defaultPaymentProvider: payment_provider_enum_1.PaymentProvider.STRIPE,
        taxRate: 8.25,
    }));
    const passwordHash = await bcrypt.hash('Bakery123', 12);
    await userRepository.save(userRepository.create({
        bakeryId: bakery.id,
        name: 'Avery Baker',
        email: 'owner@sweetcrumbs.test',
        passwordHash,
        role: user_role_enum_1.UserRole.OWNER,
        isActive: true,
    }));
    const cakes = await categoryRepository.save(categoryRepository.create({
        bakeryId: bakery.id,
        name: 'Cakes',
        description: 'Signature cakes for celebrations and custom orders.',
        isActive: true,
        sortOrder: 1,
    }));
    const pastries = await categoryRepository.save(categoryRepository.create({
        bakeryId: bakery.id,
        name: 'Pastries',
        description: 'Fresh laminated pastries and morning favorites.',
        isActive: true,
        sortOrder: 2,
    }));
    const chocolateCake = await productRepository.save(productRepository.create({
        bakeryId: bakery.id,
        categoryId: cakes.id,
        name: 'Chocolate Celebration Cake',
        slug: 'chocolate-celebration-cake',
        description: 'Rich chocolate sponge layered with ganache and buttercream.',
        price: 38,
        compareAtPrice: 42,
        sku: 'CAKE-CHOC-001',
        isAvailable: true,
        isFeatured: true,
        imageUrl: 'https://cdn.example.com/sweet-crumbs/products/chocolate-cake.png',
        preparationTimeMinutes: 45,
    }));
    const croissant = await productRepository.save(productRepository.create({
        bakeryId: bakery.id,
        categoryId: pastries.id,
        name: 'Butter Croissant',
        slug: 'butter-croissant',
        description: 'Flaky all-butter croissant baked fresh every morning.',
        price: 4.5,
        compareAtPrice: null,
        sku: 'PASTRY-CROISSANT-001',
        isAvailable: true,
        isFeatured: true,
        imageUrl: 'https://cdn.example.com/sweet-crumbs/products/croissant.png',
        preparationTimeMinutes: 8,
    }));
    await variantRepository.save([
        variantRepository.create({
            productId: chocolateCake.id,
            name: '6 inch',
            price: 38,
            sku: 'CAKE-CHOC-6',
            isDefault: true,
            stockQuantity: 15,
        }),
        variantRepository.create({
            productId: chocolateCake.id,
            name: '8 inch',
            price: 52,
            sku: 'CAKE-CHOC-8',
            isDefault: false,
            stockQuantity: 10,
        }),
        variantRepository.create({
            productId: croissant.id,
            name: 'Single',
            price: 4.5,
            sku: 'PASTRY-CROISSANT-S',
            isDefault: true,
            stockQuantity: 80,
        }),
        variantRepository.create({
            productId: croissant.id,
            name: 'Box of 6',
            price: 24,
            sku: 'PASTRY-CROISSANT-6',
            isDefault: false,
            stockQuantity: 20,
        }),
    ]);
    console.log('Seed data created for Sweet Crumbs Bakery.');
    await data_source_1.default.destroy();
}
void seed();
