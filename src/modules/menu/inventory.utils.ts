import { InventoryStockStatus } from '../../common/enums/inventory-stock-status.enum';
import { ProductVariant } from './entities/product-variant.entity';
import { Product } from './entities/product.entity';

const toNumber = (value: number | string | null | undefined): number | null =>
  value === null || value === undefined ? null : Number(value);

const roundMoney = (value: number): number => Number(value.toFixed(2));

export interface VariantInventoryView {
  id: string;
  productId: string;
  name: string;
  sku: string | null;
  price: number;
  compareAtPrice: number | null;
  costPrice: number | null;
  isDefault: boolean;
  isAvailable: boolean;
  trackInventory: boolean;
  stockQuantity: number;
  lowStockThreshold: number;
  stockStatus: InventoryStockStatus;
  orderable: boolean;
  retailValue: number;
  costValue: number;
}

export interface ProductInventoryView {
  stockStatus: InventoryStockStatus;
  orderable: boolean;
  hasVariants: boolean;
  trackInventory: boolean;
  stockQuantity: number;
  lowStockThreshold: number | null;
  retailValue: number;
  costValue: number;
}

export const buildVariantInventoryView = (
  variant: ProductVariant,
): VariantInventoryView => {
  const price = toNumber(variant.price) ?? 0;
  const compareAtPrice = toNumber(variant.compareAtPrice);
  const costPrice = toNumber(variant.costPrice);
  const stockQuantity = variant.stockQuantity;
  const lowStockThreshold = variant.lowStockThreshold;

  let stockStatus = InventoryStockStatus.NOT_TRACKED;

  if (variant.trackInventory) {
    if (stockQuantity <= 0) {
      stockStatus = InventoryStockStatus.OUT_OF_STOCK;
    } else if (lowStockThreshold > 0 && stockQuantity <= lowStockThreshold) {
      stockStatus = InventoryStockStatus.LOW_STOCK;
    } else {
      stockStatus = InventoryStockStatus.IN_STOCK;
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
    orderable:
      variant.isAvailable && (!variant.trackInventory || stockQuantity > 0),
    retailValue: variant.trackInventory ? roundMoney(stockQuantity * price) : 0,
    costValue:
      variant.trackInventory && costPrice !== null
        ? roundMoney(stockQuantity * costPrice)
        : 0,
  };
};

export const buildProductInventoryView = (
  product: Product,
  variants: ProductVariant[] = product.variants ?? [],
): ProductInventoryView => {
  const hasVariants = variants.length > 0;

  if (hasVariants) {
    const variantViews = variants.map((variant) =>
      buildVariantInventoryView(variant),
    );
    const trackedVariants = variantViews.filter(
      (variant) => variant.trackInventory,
    );
    const stockQuantity = trackedVariants.reduce(
      (total, variant) => total + variant.stockQuantity,
      0,
    );

    let stockStatus = InventoryStockStatus.NOT_TRACKED;

    if (trackedVariants.length > 0) {
      if (
        trackedVariants.every(
          (variant) =>
            variant.stockStatus === InventoryStockStatus.OUT_OF_STOCK,
        )
      ) {
        stockStatus = InventoryStockStatus.OUT_OF_STOCK;
      } else if (
        trackedVariants.some(
          (variant) =>
            variant.stockStatus === InventoryStockStatus.OUT_OF_STOCK ||
            variant.stockStatus === InventoryStockStatus.LOW_STOCK,
        )
      ) {
        stockStatus = InventoryStockStatus.LOW_STOCK;
      } else {
        stockStatus = InventoryStockStatus.IN_STOCK;
      }
    }

    return {
      stockStatus,
      orderable:
        product.isAvailable &&
        product.isPublished &&
        variantViews.some((variant) => variant.orderable),
      hasVariants: true,
      trackInventory: trackedVariants.length > 0,
      stockQuantity,
      lowStockThreshold: null,
      retailValue: roundMoney(
        variantViews.reduce((total, variant) => total + variant.retailValue, 0),
      ),
      costValue: roundMoney(
        variantViews.reduce((total, variant) => total + variant.costValue, 0),
      ),
    };
  }

  const price = toNumber(product.price) ?? 0;
  const costPrice = toNumber(product.costPrice);
  let stockStatus = InventoryStockStatus.NOT_TRACKED;

  if (product.trackInventory) {
    if (product.stockQuantity <= 0) {
      stockStatus = InventoryStockStatus.OUT_OF_STOCK;
    } else if (
      product.lowStockThreshold > 0 &&
      product.stockQuantity <= product.lowStockThreshold
    ) {
      stockStatus = InventoryStockStatus.LOW_STOCK;
    } else {
      stockStatus = InventoryStockStatus.IN_STOCK;
    }
  }

  return {
    stockStatus,
    orderable:
      product.isAvailable &&
      product.isPublished &&
      (!product.trackInventory || product.stockQuantity > 0),
    hasVariants: false,
    trackInventory: product.trackInventory,
    stockQuantity: product.stockQuantity,
    lowStockThreshold: product.lowStockThreshold,
    retailValue: product.trackInventory
      ? roundMoney(product.stockQuantity * price)
      : 0,
    costValue:
      product.trackInventory && costPrice !== null
        ? roundMoney(product.stockQuantity * costPrice)
        : 0,
  };
};

export const buildStorefrontProductView = (product: Product) => {
  const variants = (product.variants ?? []).map((variant) =>
    buildVariantInventoryView(variant),
  );
  const inventory = buildProductInventoryView(product, product.variants ?? []);
  const productPrice = toNumber(product.price) ?? 0;
  const defaultVariant =
    variants.find((variant) => variant.isDefault) ?? variants[0] ?? null;
  const minPrice =
    variants.length > 0
      ? Math.min(...variants.map((variant) => variant.price))
      : productPrice;
  const maxPrice =
    variants.length > 0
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
      displayCompareAtPrice:
        defaultVariant?.compareAtPrice ?? toNumber(product.compareAtPrice),
      minPrice,
      maxPrice,
    },
    inventory,
    orderable: inventory.orderable,
  };
};
