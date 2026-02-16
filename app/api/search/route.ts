import { NextResponse } from "next/server";
import type { Product } from "@/lib/providers/types";
import { runSearch } from "@/lib/search";

const TTL_MS = 5 * 60 * 1000;

type CacheValue = {
  ts: number;
  items: Product[];
  providers: Record<string, { ok: boolean; ms: number; error?: string }>;
};

const cache = new Map<string, CacheValue>();

function getCached(key: string): CacheValue | null {
  const entry = cache.get(key);
  if (!entry) {
    return null;
  }

  if (Date.now() - entry.ts > TTL_MS) {
    cache.delete(key);
    return null;
  }

  return entry;
}

function setCached(key: string, value: Omit<CacheValue, "ts">) {
  cache.set(key, { ts: Date.now(), ...value });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const rawLimit = Number.parseInt(searchParams.get("limit") ?? "24", 10);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 48) : 24;

  if (q.length < 2) {
    return NextResponse.json({ error: "invalid_query", message: "q must be at least 2 characters" }, { status: 400 });
  }

  const key = `${q.toLowerCase()}::${limit}`;
  const cached = getCached(key);
  if (cached) {
    return NextResponse.json({
      query: q,
      items: cached.items,
      providers: cached.providers,
      cached: true,
    });
  }

  const { items, providers } = await runSearch({ q, limit });
  setCached(key, { items, providers });

  return NextResponse.json({
    query: q,
    items,
    providers,
    cached: false,
  });
}
