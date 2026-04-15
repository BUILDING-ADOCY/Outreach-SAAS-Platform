export type StorefrontCatalogQuery = {
  bakerySlug: string;
  categoryId?: string;
  featured?: boolean;
  available?: boolean;
};

export type StorefrontProductSummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string | null;
  isAvailable: boolean;
};
