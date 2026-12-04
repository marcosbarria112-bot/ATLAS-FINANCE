import { NextResponse } from "next/server";
import { getNewsProvider } from "@/lib/market";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const symbols = (url.searchParams.get("symbols") ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 50);
  const provider = getNewsProvider();
  try {
    const items = await provider.news(symbols);
    return NextResponse.json({ provider: provider.id, live: provider.live, attribution: provider.attribution, items });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, items: [] }, { status: 502 });
  }
}
