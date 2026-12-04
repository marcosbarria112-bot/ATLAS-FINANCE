"use client";

import { useEffect, useState } from "react";
import type { Candle, NewsItem, Quote, Range } from "@/lib/market/types";

const memo = new Map<string, Promise<unknown>>();

function load<T>(url: string): Promise<T> {
  let p = memo.get(url) as Promise<T> | undefined;
  if (!p) {
    p = fetch(url).then(async (r) => {
      if (!r.ok) throw new Error((await r.json().catch(() => ({})))?.error ?? `Error ${r.status}`);
      return r.json() as Promise<T>;
    });
    p.catch(() => memo.delete(url));
    memo.set(url, p);
    setTimeout(() => memo.delete(url), 60_000);
  }
  return p;
}

function useFetch<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!url) return;
    let alive = true;
    setError(null);
    load<T>(url)
      .then((d) => alive && setData(d))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [url]);
  return { data, error, loading: !data && !error };
}

export function useHistory(symbol: string | null, range: Range = "1A") {
  const r = useFetch<{ candles: Candle[]; live: boolean }>(
    symbol ? `/api/market/history?symbol=${encodeURIComponent(symbol)}&range=${range}` : null,
  );
  return { candles: r.data?.candles ?? null, live: r.data?.live ?? false, error: r.error, loading: r.loading };
}

export function useQuotes(symbols: string[]) {
  const key = [...new Set(symbols)].sort().join(",");
  const r = useFetch<{ quotes: Quote[]; live: boolean }>(key ? `/api/market/quotes?symbols=${key}` : null);
  return { quotes: r.data?.quotes ?? [], live: r.data?.live ?? false, error: r.error, loading: r.loading && !!key };
}

export function useAllQuotes() {
  const r = useFetch<{ quotes: Quote[]; live: boolean }>(`/api/market/quotes`);
  return { quotes: r.data?.quotes ?? [], live: r.data?.live ?? false, loading: r.loading };
}

export function useNews(symbols: string[]) {
  const r = useFetch<{ items: NewsItem[]; live: boolean; attribution?: string }>(
    `/api/news?symbols=${[...new Set(symbols)].sort().join(",")}`,
  );
  return {
    items: r.data?.items ?? [],
    live: r.data?.live ?? false,
    attribution: r.data?.attribution,
    error: r.error,
    loading: r.loading,
  };
}

export function useHistories(symbols: string[], range: Range) {
  const key = [...new Set(symbols)].sort().join(",");
  const [data, setData] = useState<Record<string, Candle[]> | null>(null);
  useEffect(() => {
    let alive = true;
    const list = key ? key.split(",") : [];
    Promise.all(
      list.map((s) =>
        load<{ candles: Candle[] }>(`/api/market/history?symbol=${s}&range=${range}`).then((d) => [s, d.candles] as const),
      ),
    )
      .then((pairs) => alive && setData(Object.fromEntries(pairs)))
      .catch(() => alive && setData({}));
    return () => {
      alive = false;
    };
  }, [key, range]);
  return data;
}
