import { NextResponse } from "next/server";
import { getProvider } from "@/lib/market";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const symbols = (url.searchParams.get("symbols") ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const provider = getProvider();
  try {
    const quotes = await provider.quotes(symbols);
    return NextResponse.json({ provider: provider.id, live: provider.live, quotes });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
