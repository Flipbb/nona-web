"use client";

import Image from "next/image";
import { FormEvent, useState } from "react";
import type { Product } from "@/lib/providers/types";

type ProviderStatus = {
  ok: boolean;
  ms: number;
  error?: string;
};

type SearchResponse = {
  query: string;
  items: Product[];
  providers: Record<string, ProviderStatus>;
  cached: boolean;
  error?: string;
  message?: string;
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Product[]>([]);
  const [providers, setProviders] = useState<Record<string, ProviderStatus>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [cached, setCached] = useState(false);

  async function handleSearch(searchQuery: string) {
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}&limit=24`);
      const data = (await response.json()) as SearchResponse;

      if (!response.ok) {
        throw new Error(data.message || "Search failed");
      }

      setItems(data.items ?? []);
      setProviders(data.providers ?? {});
      setCached(Boolean(data.cached));
    } catch (searchError) {
      const message = searchError instanceof Error ? searchError.message : "Search failed";
      setError(message);
      setItems([]);
      setProviders({});
      setCached(false);
    } finally {
      setIsLoading(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setError("Type at least 2 characters to search.");
      return;
    }

    void handleSearch(trimmed);
  }

  return (
    <main className="min-h-screen bg-white">
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-neutral-900">Nona Universal Search</h1>
          <p className="mt-2 text-neutral-600">Find affiliate products across partner providers in one place.</p>

          <form onSubmit={onSubmit} className="mt-8 flex gap-3">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search strollers, carriers, sound machines..."
              className="w-full rounded-2xl border border-neutral-200 px-4 py-3 shadow-sm outline-none focus:border-neutral-400"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="rounded-2xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white disabled:opacity-60"
            >
              {isLoading ? "Searching..." : "Search"}
            </button>
          </form>

          {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
          {cached ? <p className="mt-2 text-xs text-neutral-500">Served from cache</p> : null}
          {Object.keys(providers).length > 0 ? (
            <p className="mt-2 text-xs text-neutral-500">
              {Object.entries(providers)
                .map(([name, status]) => (status.ok ? `${name}: ok (${status.ms}ms)` : `${name}: unavailable`))
                .join(" | ")}
            </p>
          ) : null}
        </div>

        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Results</h2>

          {!isLoading && items.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-5 text-sm text-neutral-600">
              Search results will appear here.
            </p>
          ) : null}

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => {
              const href = item.affiliateUrl || item.productUrl;
              const price =
                typeof item.price === "number"
                  ? new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: item.currency || "USD",
                    }).format(item.price)
                  : null;

              return (
                <article key={item.id} className="rounded-2xl border border-neutral-200 p-4 shadow-sm">
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt={item.title} width={400} height={240} className="h-32 w-full rounded-xl object-cover" />
                  ) : (
                    <div className="h-32 rounded-xl bg-neutral-100" />
                  )}
                  <p className="mt-3 text-xs uppercase tracking-wide text-neutral-500">{item.retailer}</p>
                  <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-neutral-900">{item.title}</h3>
                  {price ? <p className="mt-2 text-sm font-medium text-neutral-800">{price}</p> : null}
                  <a href={href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-medium underline underline-offset-4">
                    View deal
                  </a>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-14 border-t border-neutral-200 pt-8">
          <h2 className="text-lg font-semibold tracking-tight">Village Picks</h2>
          <p className="mt-3 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-4 text-sm text-neutral-600">
            Coming soon.
          </p>
        </section>
      </section>
    </main>
  );
}
