import { getAsset, type AssetType } from "@/lib/catalog";

/**
 * Insignia del activo: monograma sobre un tinte del color de su tipo (el mismo color que usa
 * el reparto de la cartera), así el tipo se reconoce de un vistazo en cada lista.
 */
export function SymBadge({ symbol, type, className = "" }: { symbol: string; type?: AssetType; className?: string }) {
  const t = type ?? getAsset(symbol)?.type;
  return (
    <span className={`sym-badge ${className}`} data-type={t} aria-hidden="true">
      {symbol.slice(0, 4)}
    </span>
  );
}
