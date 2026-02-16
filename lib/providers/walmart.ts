import type { Product, ProviderSearchInput } from "./types";

const WALMART_SEARCH_URL = "https://developer.api.walmart.com/api-proxy/service/affil/product/v2/search";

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

function pickString(record: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }
  return undefined;
}

function toProduct(raw: unknown, index: number): Product | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const item = raw as Record<string, unknown>;
  const title = pickString(item, ["name", "title", "productName"]);
  if (!title) {
    return null;
  }

  const productId = pickString(item, ["itemId", "usItemId", "productId", "upc"]) || `wm-${index}`;
  const productUrl =
    pickString(item, ["productUrl", "url", "canonicalUrl"]) ||
    `https://www.walmart.com/ip/${encodeURIComponent(productId)}`;

  return {
    id: `walmart:${productId}`,
    title,
    brand: pickString(item, ["brandName", "brand"]),
    price: asNumber(item.salePrice ?? item.price),
    currency: "USD",
    imageUrl: pickString(item, ["mediumImage", "thumbnailImage", "image", "imageUrl"]),
    productUrl,
    affiliateUrl: pickString(item, ["affiliateUrl", "trackingUrl", "addToCartUrl"]),
    retailer: "Walmart",
    provider: "walmart",
    rating: asNumber(item.customerRating ?? item.rating),
    reviewCount: asNumber(item.numReviews ?? item.reviewCount),
  };
}

function extractItems(payload: unknown): unknown[] {
  if (!payload || typeof payload !== "object") {
    return [];
  }

  const root = payload as Record<string, unknown>;
  if (Array.isArray(root.items)) {
    return root.items;
  }
  if (Array.isArray(root.results)) {
    return root.results;
  }

  const nested = root.data;
  if (nested && typeof nested === "object" && Array.isArray((nested as Record<string, unknown>).items)) {
    return (nested as Record<string, unknown>).items as unknown[];
  }

  return [];
}

function getApiKey(): string | null {
  return process.env.WALMART_API_KEY?.trim() || null;
}

function getAccessToken(): string | null {
  return process.env.WALMART_ACCESS_TOKEN?.trim() || null;
}

export function walmartEnabled(): boolean {
  return Boolean(getApiKey() || getAccessToken());
}

export async function walmartSearch(input: ProviderSearchInput): Promise<Product[]> {
  const apiKey = getApiKey();
  const accessToken = getAccessToken();

  if (!apiKey && !accessToken) {
    throw new Error("Missing Walmart credentials");
  }

  const url = new URL(process.env.WALMART_AFFILIATE_ENDPOINT?.trim() || WALMART_SEARCH_URL);
  url.searchParams.set("query", input.q);
  url.searchParams.set("numItems", String(Math.max(1, Math.min(input.limit, 50))));
  url.searchParams.set("format", "json");
  if (apiKey) {
    url.searchParams.set("apiKey", apiKey);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...(accessToken ? { "WM_SEC.ACCESS_TOKEN": accessToken } : {}),
      },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      const snippet = (await response.text()).slice(0, 240);
      throw new Error(`Walmart request failed (${response.status}): ${snippet}`);
    }

    const payload = (await response.json()) as unknown;
    return extractItems(payload)
      .map((entry, index) => toProduct(entry, index))
      .filter((entry): entry is Product => entry !== null)
      .slice(0, input.limit);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Walmart request timed out after 10s");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
