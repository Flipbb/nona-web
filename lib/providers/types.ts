export type Product = {
  id: string;
  title: string;
  brand?: string;
  price?: number;
  currency?: string;
  imageUrl?: string;
  productUrl: string;
  affiliateUrl?: string;
  retailer: string;
  provider: "walmart" | "cj" | "amazon";
  rating?: number;
  reviewCount?: number;
};

export type ProviderSearchInput = {
  q: string;
  limit: number;
};

export interface Provider {
  key: Product["provider"];
  enabled: () => boolean;
  search: (input: ProviderSearchInput) => Promise<Product[]>;
}
