"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const payment_provider_enum_1 = require("../../common/enums/payment-provider.enum");
const bakery_settings_entity_1 = require("../../modules/bakery/entities/bakery-settings.entity");
const bakery_entity_1 = require("../../modules/bakery/entities/bakery.entity");
const location_entity_1 = require("../../modules/location/entities/location.entity");
const category_entity_1 = require("../../modules/menu/entities/category.entity");
const product_variant_entity_1 = require("../../modules/menu/entities/product-variant.entity");
const product_entity_1 = require("../../modules/menu/entities/product.entity");
const data_source_1 = __importDefault(require("../data-source"));
async function seed() {
    await data_source_1.default.initialize();
    const bakeryRepository = data_source_1.default.getRepository(bakery_entity_1.Bakery);
    const bakerySettingsRepository = data_source_1.default.getRepository(bakery_settings_entity_1.BakerySettings);
    const locationRepository = data_source_1.default.getRepository(location_entity_1.Location);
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
        identityOrganizationId: process.env.IDENTITY_SEED_ORGANIZATION_ID?.trim() || null,
        isActive: true,
        isPublished: true,
        acceptedTermsAt: new Date(),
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
        paymentAccountConfiguredAt: new Date(),
    }));
    await locationRepository.save(locationRepository.create({
        bakeryId: bakery.id,
        name: 'Main Street Storefront',
        slug: 'main-street',
        addressLine1: '42 Main Street',
        city: 'Austin',
        state: 'Texas',
        country: 'USA',
        postalCode: '78701',
        phone: '+15551234567',
        timezone: 'America/Chicago',
        isDefault: true,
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
        costPrice: 21,
        sku: 'CAKE-CHOC-001',
        isAvailable: true,
        isPublished: true,
        isFeatured: true,
        imageUrl: 'https://cdn.example.com/sweet-crumbs/products/chocolate-cake.png',
        preparationTimeMinutes: 45,
        trackInventory: false,
        stockQuantity: 0,
        lowStockThreshold: 0,
    }));
    const croissant = await productRepository.save(productRepository.create({
        bakeryId: bakery.id,
        categoryId: pastries.id,
        name: 'Butter Croissant',
        slug: 'butter-croissant',
        description: 'Flaky all-butter croissant baked fresh every morning.',
        price: 4.5,
        compareAtPrice: null,
        costPrice: 1.8,
        sku: 'PASTRY-CROISSANT-001',
        isAvailable: true,
        isPublished: true,
        isFeatured: true,
        imageUrl: 'https://cdn.example.com/sweet-crumbs/products/croissant.png',
        preparationTimeMinutes: 8,
        trackInventory: false,
        stockQuantity: 0,
        lowStockThreshold: 0,
    }));
    await variantRepository.save([
        variantRepository.create({
            productId: chocolateCake.id,
            name: '6 inch',
            price: 38,
            compareAtPrice: 42,
            costPrice: 21,
            sku: 'CAKE-CHOC-6',
            isDefault: true,
            isAvailable: true,
            trackInventory: true,
            stockQuantity: 15,
            lowStockThreshold: 3,
        }),
        variantRepository.create({
            productId: chocolateCake.id,
            name: '8 inch',
            price: 52,
            compareAtPrice: 58,
            costPrice: 29,
            sku: 'CAKE-CHOC-8',
            isDefault: false,
            isAvailable: true,
            trackInventory: true,
            stockQuantity: 10,
            lowStockThreshold: 2,
        }),
        variantRepository.create({
            productId: croissant.id,
            name: 'Single',
            price: 4.5,
            compareAtPrice: null,
            costPrice: 1.8,
            sku: 'PASTRY-CROISSANT-S',
            isDefault: true,
            isAvailable: true,
            trackInventory: true,
            stockQuantity: 80,
            lowStockThreshold: 12,
        }),
        variantRepository.create({
            productId: croissant.id,
            name: 'Box of 6',
            price: 24,
            compareAtPrice: 27,
            costPrice: 10.5,
            sku: 'PASTRY-CROISSANT-6',
            isDefault: false,
            isAvailable: true,
            trackInventory: true,
            stockQuantity: 20,
            lowStockThreshold: 4,
        }),
    ]);
    console.log('Seed data created for Sweet Crumbs Bakery.');
    await data_source_1.default.destroy();
}
void seed();
