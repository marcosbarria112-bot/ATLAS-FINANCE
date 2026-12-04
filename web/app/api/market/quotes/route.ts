import { NextResponse } from "next/server";
import { ASSETS } from "@/lib/catalog";
import { getProvider } from "@/lib/market";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const symbols = (url.searchParams.get("symbols") ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 60);
  const provider = getProvider();
  try {
    const quotes = await provider.quotes(symbols.length ? symbols : ASSETS.map((a) => a.symbol));
    return NextResponse.json({ provider: provider.id, live: provider.live, attribution: provider.attribution, quotes });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
