import { amazonEnabled, amazonSearch } from "@/lib/providers/amazon";
import { cjEnabled, cjSearch } from "@/lib/providers/cj";
import type { Product, Provider, ProviderSearchInput } from "@/lib/providers/types";
import { walmartEnabled, walmartSearch } from "@/lib/providers/walmart";

const providers: Provider[] = [
  {
    key: "walmart",
    enabled: walmartEnabled,
    search: walmartSearch,
  },
  {
    key: "cj",
    enabled: cjEnabled,
    search: cjSearch,
  },
  {
    key: "amazon",
    enabled: amazonEnabled,
    search: amazonSearch,
  },
];

type ProviderStatus = {
  ok: boolean;
  ms: number;
  error?: string;
};

export type SearchAggregateResponse = {
  items: Product[];
  providers: Record<string, ProviderStatus>;
};

function dedupe(items: Product[]): Product[] {
  const seen = new Set<string>();
  const result: Product[] = [];

  for (const item of items) {
    const key = (item.affiliateUrl || item.productUrl || `${item.title}:${item.retailer}`).trim().toLowerCase();
    if (!key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    result.push(item);
  }

  return result;
}

export async function runSearch(input: ProviderSearchInput): Promise<SearchAggregateResponse> {
  const settled = await Promise.all(
    providers.map(async (provider) => {
      const started = Date.now();

      if (!provider.enabled()) {
        return {
          key: provider.key,
          items: [] as Product[],
          status: { ok: false, ms: Date.now() - started, error: "disabled" } as ProviderStatus,
        };
      }

      try {
        const items = await provider.search(input);
        return {
          key: provider.key,
          items,
          status: { ok: true, ms: Date.now() - started } as ProviderStatus,
        };
      } catch (error) {
        return {
          key: provider.key,
          items: [] as Product[],
          status: {
            ok: false,
            ms: Date.now() - started,
            error: error instanceof Error ? error.message : "provider_failed",
          } as ProviderStatus,
        };
      }
    }),
  );

  return {
    items: dedupe(settled.flatMap((entry) => entry.items)).slice(0, input.limit),
    providers: Object.fromEntries(settled.map((entry) => [entry.key, entry.status])),
  };
}
