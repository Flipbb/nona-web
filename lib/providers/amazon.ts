import type { Product, ProviderSearchInput } from "./types";

// TODO: Implement Amazon PA-API provider when account eligibility is confirmed.
// This stays disabled for MVP.
export function amazonEnabled(): boolean {
  return Boolean(
    process.env.AMAZON_PAAPI_ACCESS_KEY?.trim() &&
      process.env.AMAZON_PAAPI_SECRET_KEY?.trim() &&
      process.env.AMAZON_PAAPI_PARTNER_TAG?.trim(),
  );
}

export async function amazonSearch(input: ProviderSearchInput): Promise<Product[]> {
  void input;
  return [];
}
