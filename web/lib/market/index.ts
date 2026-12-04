import { demoProvider } from "./demo";
import { twelveDataProvider } from "./twelvedata";
import type { MarketProvider } from "./types";

/** Elige el proveedor con la variable MARKET_PROVIDER (solo en el servidor). */
export function getProvider(): MarketProvider {
  switch (process.env.MARKET_PROVIDER) {
    case "twelvedata":
      return twelveDataProvider;
    default:
      return demoProvider;
  }
}

export * from "./types";
