import { NextResponse } from "next/server";
import { getAsset } from "@/lib/catalog";
import { providerFor, RANGE_DAYS, type Range } from "@/lib/market";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const symbol = (url.searchParams.get("symbol") ?? "").toUpperCase();
  const range = (url.searchParams.get("range") ?? "1A") as Range;
  if (!getAsset(symbol)) return NextResponse.json({ error: `Símbolo desconocido: ${symbol}` }, { status: 404 });
  if (!(range in RANGE_DAYS)) return NextResponse.json({ error: `Rango inválido: ${range}` }, { status: 400 });
  const provider = providerFor(symbol);
  try {
    const candles = await provider.history(symbol, range);
    return NextResponse.json({ symbol, range, provider: provider.id, live: provider.live, attribution: provider.attribution, candles });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
