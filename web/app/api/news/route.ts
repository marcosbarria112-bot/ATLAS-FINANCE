import { NextResponse } from "next/server";
import { getProvider } from "@/lib/market";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const symbols = (url.searchParams.get("symbols") ?? "").split(",").filter(Boolean);
  const provider = getProvider();
  const items = await provider.news(symbols);
  return NextResponse.json({ provider: provider.id, items });
}
