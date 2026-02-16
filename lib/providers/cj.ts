import type { Product, ProviderSearchInput } from "./types";

const CJ_GRAPHQL_ENDPOINT = "https://ads.api.cj.com/query";

const PRODUCT_SEARCH_QUERY = `
  query ProductSearch($query: String!, $limit: Int!) {
    productSearch(query: $query, limit: $limit) {
      products {
        id
        title
        linkUrl
        buyUrl
        imageUrl
        advertiserName
        brand
        price {
          amount
          currency
        }
        rating
        reviewCount
      }
    }
  }
`;

function asNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseFloat(value.replace(/[^\d.]/g, ""));
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

function toProduct(raw: unknown, index: number): Product | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const item = raw as Record<string, unknown>;
  const title = typeof item.title === "string" ? item.title : undefined;
  if (!title) {
    return null;
  }

  const rawId = item.id;
  const productId =
    typeof rawId === "string" || typeof rawId === "number"
      ? String(rawId)
      : `cj-${index}`;

  const productUrl =
    (typeof item.linkUrl === "string" && item.linkUrl) ||
    (typeof item.buyUrl === "string" && item.buyUrl) ||
    "https://www.cj.com";

  const priceObj = item.price && typeof item.price === "object" ? (item.price as Record<string, unknown>) : null;

  return {
    id: `cj:${productId}`,
    title,
    brand: typeof item.brand === "string" ? item.brand : undefined,
    price: asNumber(priceObj?.amount),
    currency: typeof priceObj?.currency === "string" ? priceObj.currency : "USD",
    imageUrl: typeof item.imageUrl === "string" ? item.imageUrl : undefined,
    productUrl,
    affiliateUrl: typeof item.buyUrl === "string" ? item.buyUrl : undefined,
    retailer: typeof item.advertiserName === "string" ? item.advertiserName : "CJ Partner",
    provider: "cj",
    rating: asNumber(item.rating),
    reviewCount: asNumber(item.reviewCount),
  };
}

function extractProducts(payload: unknown): unknown[] {
  if (!payload || typeof payload !== "object") {
    return [];
  }

  const root = payload as Record<string, unknown>;
  const data = root.data;
  if (!data || typeof data !== "object") {
    return [];
  }

  const productSearch = (data as Record<string, unknown>).productSearch;
  if (!productSearch || typeof productSearch !== "object") {
    return [];
  }

  const products = (productSearch as Record<string, unknown>).products;
  return Array.isArray(products) ? products : [];
}

function getApiKey(): string | null {
  return process.env.CJ_API_KEY?.trim() || null;
}

export function cjEnabled(): boolean {
  return Boolean(getApiKey());
}

export async function cjSearch(input: ProviderSearchInput): Promise<Product[]> {
  const apiKey = getApiKey();

  if (!apiKey) {
    throw new Error("Missing CJ_API_KEY");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(process.env.CJ_GRAPHQL_ENDPOINT?.trim() || CJ_GRAPHQL_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${apiKey}`,
        "CJ-Api-Key": apiKey,
      },
      body: JSON.stringify({
        query: PRODUCT_SEARCH_QUERY,
        variables: {
          query: input.q,
          limit: Math.max(1, Math.min(input.limit, 50)),
        },
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    const text = await response.text();

    if (!response.ok) {
      throw new Error(`CJ request failed (${response.status}): ${text.slice(0, 240)}`);
    }

    const payload = text ? (JSON.parse(text) as unknown) : {};
    return extractProducts(payload)
      .map((entry, index) => toProduct(entry, index))
      .filter((entry): entry is Product => entry !== null)
      .slice(0, input.limit);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("CJ request timed out after 10s");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
