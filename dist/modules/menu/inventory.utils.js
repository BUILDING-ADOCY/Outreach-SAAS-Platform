"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildStorefrontProductView = exports.buildProductInventoryView = exports.buildVariantInventoryView = void 0;
const inventory_stock_status_enum_1 = require("../../common/enums/inventory-stock-status.enum");
const toNumber = (value) => value === null || value === undefined ? null : Number(value);
const roundMoney = (value) => Number(value.toFixed(2));
const buildVariantInventoryView = (variant) => {
    const price = toNumber(variant.price) ?? 0;
    const compareAtPrice = toNumber(variant.compareAtPrice);
    const costPrice = toNumber(variant.costPrice);
    const stockQuantity = variant.stockQuantity;
    const lowStockThreshold = variant.lowStockThreshold;
    let stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.NOT_TRACKED;
    if (variant.trackInventory) {
        if (stockQuantity <= 0) {
            stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.OUT_OF_STOCK;
        }
        else if (lowStockThreshold > 0 && stockQuantity <= lowStockThreshold) {
            stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.LOW_STOCK;
        }
        else {
            stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.IN_STOCK;
        }
    }
    return {
        id: variant.id,
        productId: variant.productId,
        name: variant.name,
        sku: variant.sku,
        price,
        compareAtPrice,
        costPrice,
        isDefault: variant.isDefault,
        isAvailable: variant.isAvailable,
        trackInventory: variant.trackInventory,
        stockQuantity,
        lowStockThreshold,
        stockStatus,
        orderable: variant.isAvailable && (!variant.trackInventory || stockQuantity > 0),
        retailValue: variant.trackInventory ? roundMoney(stockQuantity * price) : 0,
        costValue: variant.trackInventory && costPrice !== null
            ? roundMoney(stockQuantity * costPrice)
            : 0,
    };
};
exports.buildVariantInventoryView = buildVariantInventoryView;
const buildProductInventoryView = (product, variants = product.variants ?? []) => {
    const hasVariants = variants.length > 0;
    if (hasVariants) {
        const variantViews = variants.map((variant) => (0, exports.buildVariantInventoryView)(variant));
        const trackedVariants = variantViews.filter((variant) => variant.trackInventory);
        const stockQuantity = trackedVariants.reduce((total, variant) => total + variant.stockQuantity, 0);
        let stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.NOT_TRACKED;
        if (trackedVariants.length > 0) {
            if (trackedVariants.every((variant) => variant.stockStatus === inventory_stock_status_enum_1.InventoryStockStatus.OUT_OF_STOCK)) {
                stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.OUT_OF_STOCK;
            }
            else if (trackedVariants.some((variant) => variant.stockStatus === inventory_stock_status_enum_1.InventoryStockStatus.OUT_OF_STOCK ||
                variant.stockStatus === inventory_stock_status_enum_1.InventoryStockStatus.LOW_STOCK)) {
                stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.LOW_STOCK;
            }
            else {
                stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.IN_STOCK;
            }
        }
        return {
            stockStatus,
            orderable: product.isAvailable &&
                product.isPublished &&
                variantViews.some((variant) => variant.orderable),
            hasVariants: true,
            trackInventory: trackedVariants.length > 0,
            stockQuantity,
            lowStockThreshold: null,
            retailValue: roundMoney(variantViews.reduce((total, variant) => total + variant.retailValue, 0)),
            costValue: roundMoney(variantViews.reduce((total, variant) => total + variant.costValue, 0)),
        };
    }
    const price = toNumber(product.price) ?? 0;
    const costPrice = toNumber(product.costPrice);
    let stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.NOT_TRACKED;
    if (product.trackInventory) {
        if (product.stockQuantity <= 0) {
            stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.OUT_OF_STOCK;
        }
        else if (product.lowStockThreshold > 0 &&
            product.stockQuantity <= product.lowStockThreshold) {
            stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.LOW_STOCK;
        }
        else {
            stockStatus = inventory_stock_status_enum_1.InventoryStockStatus.IN_STOCK;
        }
    }
    return {
        stockStatus,
        orderable: product.isAvailable &&
            product.isPublished &&
            (!product.trackInventory || product.stockQuantity > 0),
        hasVariants: false,
        trackInventory: product.trackInventory,
        stockQuantity: product.stockQuantity,
        lowStockThreshold: product.lowStockThreshold,
        retailValue: product.trackInventory
            ? roundMoney(product.stockQuantity * price)
            : 0,
        costValue: product.trackInventory && costPrice !== null
            ? roundMoney(product.stockQuantity * costPrice)
            : 0,
    };
};
exports.buildProductInventoryView = buildProductInventoryView;
const buildStorefrontProductView = (product) => {
    const variants = (product.variants ?? []).map((variant) => (0, exports.buildVariantInventoryView)(variant));
    const inventory = (0, exports.buildProductInventoryView)(product, product.variants ?? []);
    const productPrice = toNumber(product.price) ?? 0;
    const defaultVariant = variants.find((variant) => variant.isDefault) ?? variants[0] ?? null;
    const minPrice = variants.length > 0
        ? Math.min(...variants.map((variant) => variant.price))
        : productPrice;
    const maxPrice = variants.length > 0
        ? Math.max(...variants.map((variant) => variant.price))
        : productPrice;
    return {
        ...product,
        price: productPrice,
        compareAtPrice: toNumber(product.compareAtPrice),
        costPrice: toNumber(product.costPrice),
        hasVariants: variants.length > 0,
        variants,
        pricing: {
            currency: null,
            displayPrice: defaultVariant?.price ?? productPrice,
            displayCompareAtPrice: defaultVariant?.compareAtPrice ?? toNumber(product.compareAtPrice),
            minPrice,
            maxPrice,
        },
        inventory,
        orderable: inventory.orderable,
    };
};
exports.buildStorefrontProductView = buildStorefrontProductView;
