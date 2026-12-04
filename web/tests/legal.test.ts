import { describe, expect, it } from "vitest";
import { codigoTramite } from "@/lib/legal";

describe("codigoTramite", () => {
  const now = new Date("2026-12-04T10:00:00Z");
  it("usa prefijo y fecha según el tipo", () => {
    expect(codigoTramite("baja", now, () => 0)).toBe("BAJ-20261204-00000");
    expect(codigoTramite("arrepentimiento", now, () => 0.5)).toMatch(/^ARR-20261204-[0-9A-Z]{5}$/);
  });
});
