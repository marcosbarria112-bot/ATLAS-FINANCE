// Analista ATLAS. Arma el contexto (datos calculados por la app) y responde:
// con Claude si hay ANTHROPIC_API_KEY, o con el motor local de reglas si no.

import { ASSETS, benchmarkFor, getAsset } from "./catalog";
import { compare, describeComparison, describeProfile, profile, riskLabel } from "./analysis";
import { GLOSSARY } from "./glossary";
import type { Level } from "./level";
import type { MarketProvider } from "./market/types";
import { diversificationLabel, summarize, type Holding } from "./portfolio";
import { TYPE_LABEL } from "./catalog";

export interface AnalystRequest {
  question: string;
  level: Level;
  holdings: Holding[];
  fx: number;
  focus?: string;
}

const normalize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// Cómo la gente suele nombrar cada activo.
const ALIASES: Record<string, string[]> = {
  GGAL: ["galicia"], YPFD: ["ypf"], PAMP: ["pampa"], BMA: ["banco macro"], TXAR: ["ternium"], ALUA: ["aluar"],
  AAPL: ["apple"], MSFT: ["microsoft"], NVDA: ["nvidia"], MELI: ["mercadolibre", "mercado libre"], KO: ["coca cola", "coca-cola", "coca"],
  AMZN: ["amazon"], TSLA: ["tesla"], NDX: ["nasdaq"], AL30: ["bonar 2030"], GD30: ["global 2030"], GD35: ["global 2035"], AE38: ["bonar 2038"],
};

export function detectSymbols(text: string): string[] {
  const t = ` ${normalize(text).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ")} `;
  const found: string[] = [];
  for (const a of ASSETS) {
    const names = [a.symbol.toLowerCase(), ...(ALIASES[a.symbol] ?? [])];
    if (names.some((n) => t.includes(` ${n.replace(/-/g, " ")} `))) found.push(a.symbol);
  }
  if (/\bmerval\b/.test(t) && !found.includes("MERV")) found.push("MERV");
  if (/\bs&?p ?500\b|\bsp500\b/.test(normalize(text)) && !found.includes("SPX")) found.push("SPX");
  return found;
}

function detectTerm(text: string): string | null {
  const t = normalize(text);
  if (!/(que es|que significa|explica|explicame|definicion|como funciona)/.test(t)) return null;
  const aliases: Record<string, string> = {
    "media movil": "sma",
    "caida maxima": "drawdown",
    "max drawdown": "drawdown",
    "dolar mep": "mep",
    "precio promedio": "ppc",
    "correlacion": "correlacion",
    "diversificar": "diversificacion",
  };
  for (const [k, v] of Object.entries(aliases)) if (t.includes(k)) return v;
  for (const k of Object.keys(GLOSSARY)) if (t.includes(k)) return k;
  return null;
}

/** Datos que el analista conoce de esta consulta, en texto plano. */
export async function buildContext(req: AnalystRequest, provider: MarketProvider): Promise<string> {
  const lines: string[] = [];
  const symbols = new Set(detectSymbols(req.question));
  if (req.focus) symbols.add(req.focus);
  for (const s of [...symbols].slice(0, 4)) {
    const asset = getAsset(s);
    if (!asset) continue;
    const [c, b] = await Promise.all([provider.history(s, "2A"), provider.history(benchmarkFor(asset), "2A")]);
    const p = profile(s, c, b);
    lines.push(
      `${s} (${asset.name}, ${TYPE_LABEL[asset.type]}, ${asset.currency}): precio ${p.price}, ret1m ${(p.ret1m * 100).toFixed(1)}%, ret3m ${(p.ret3m * 100).toFixed(1)}%, ret12m ${(p.ret1y * 100).toFixed(1)}%, vol ${(p.vol * 100).toFixed(1)}%, maxDD ${(p.maxDD * 100).toFixed(1)}%, sharpe ${p.sharpe.toFixed(2)}, beta ${p.beta.toFixed(2)} vs ${benchmarkFor(asset)}, RSI14 ${p.rsi?.toFixed(1)}, SMA50 ${p.sma50?.toFixed(2)}, SMA200 ${p.sma200?.toFixed(2)}, tendencia ${p.trend}`,
    );
  }
  if (req.holdings.length) {
    const quotes = await provider.quotes(req.holdings.map((h) => h.symbol));
    const s = summarize(req.holdings, quotes, req.fx);
    lines.push(
      `Cartera del usuario (ARS, dólar de referencia ${req.fx}): valor ${Math.round(s.valueArs)}, costo ${Math.round(s.costArs)}, resultado ${(s.pnlPct * 100).toFixed(1)}%, exposición al dólar ${(s.usdExposure * 100).toFixed(0)}%, mayor peso ${(s.topWeight * 100).toFixed(0)}%, concentración ${s.concentration.toFixed(2)}.`,
      ...s.positions.map(
        (p) => `- ${p.symbol} ${TYPE_LABEL[p.type]}: ${p.quantity} u. a ${p.price} (PPC ${p.avgPrice}), peso ${(p.weight * 100).toFixed(1)}%, resultado ${(p.pnlPct * 100).toFixed(1)}%`,
      ),
    );
  }
  return lines.join("\n");
}

export function systemPrompt(level: Level, live: boolean): string {
  const style = {
    principiante:
      "El usuario recién empieza. Usá lenguaje simple, frases cortas y una analogía cotidiana cuando ayude. Explicá cada término técnico la primera vez que aparece. Evitá fórmulas.",
    intermedio:
      "El usuario conoce lo básico. Usá cifras concretas con una breve interpretación de cada una. Podés usar términos como volatilidad, RSI o media móvil sin definirlos en detalle.",
    experto:
      "El usuario es experto. Sé denso y preciso: métricas, niveles técnicos, escenarios y riesgos. Sin explicaciones básicas.",
  }[level];
  return [
    "Sos el analista financiero de ATLAS, una app de inversiones para el público argentino (acciones BYMA, CEDEARs, bonos, índices) y de EE.UU.",
    "Respondés en español rioplatense, con voseo, en Markdown breve (negritas y listas cortas; sin tablas largas).",
    style,
    "Basá cada cifra en el bloque de DATOS que te da la app. Si un dato no está, decilo y no lo inventes.",
    live
      ? "Los datos provienen de un proveedor de mercado."
      : "Los datos son de DEMOSTRACIÓN (simulados): aclaralo en una línea al final cuando cites precios o rendimientos.",
    "No das recomendaciones personalizadas de compra o venta ni prometés rendimientos: ofrecés análisis educativo, escenarios y preguntas para que el usuario decida. Cerrá con la frase: \"Esto no es asesoramiento financiero.\"",
  ].join("\n");
}

/** Motor local: responde sin modelo externo usando las métricas calculadas. */
export async function localAnswer(req: AnalystRequest, provider: MarketProvider): Promise<string> {
  const footer = provider.live
    ? "\n\n_Esto no es asesoramiento financiero._"
    : "\n\n_Datos de demostración. Esto no es asesoramiento financiero._";
  const term = detectTerm(req.question);
  if (term && GLOSSARY[term]) {
    const g = GLOSSARY[term];
    return `**${g.term}**: ${g.short}${footer}`;
  }

  const symbols = detectSymbols(req.question);
  if (req.focus && !symbols.includes(req.focus)) symbols.push(req.focus);
  const q = normalize(req.question);

  if (symbols.length >= 2) {
    const [sa, sb] = symbols;
    const [ca, cb] = await Promise.all([provider.history(sa, "2A"), provider.history(sb, "2A")]);
    const [ba, bb] = await Promise.all([
      provider.history(benchmarkFor(getAsset(sa)!), "2A"),
      provider.history(benchmarkFor(getAsset(sb)!), "2A"),
    ]);
    const c = compare(profile(sa, ca, ba), profile(sb, cb, bb), ca, cb);
    return describeComparison(c, req.level) + footer;
  }

  if (symbols.length === 1) {
    const s = symbols[0];
    const asset = getAsset(s)!;
    const [c, b] = await Promise.all([provider.history(s, "2A"), provider.history(benchmarkFor(asset), "2A")]);
    return describeProfile(profile(s, c, b), req.level, asset) + footer;
  }

  if (/cartera|portafolio|portfolio|mis inversiones|riesgo|diversific|que tengo/.test(q)) {
    if (!req.holdings.length) {
      return `Todavía no cargaste posiciones. Andá a **Cartera** y sumá tus activos: con eso te digo cuánto riesgo tenés y si está bien repartido.${footer}`;
    }
    const quotes = await provider.quotes(req.holdings.map((h) => h.symbol));
    const s = summarize(req.holdings, quotes, req.fx);
    const div = diversificationLabel(s);
    const top = s.positions[0];
    const types = s.byType.map((t) => `${TYPE_LABEL[t.type]} ${(t.weight * 100).toFixed(0)}%`).join(", ");
    if (req.level === "principiante") {
      return [
        `Tu cartera vale **$${Math.round(s.valueArs).toLocaleString("es-AR")}** y ${s.pnlArs >= 0 ? "va ganando" : "va perdiendo"} ${(Math.abs(s.pnlPct) * 100).toFixed(1).replace(".", ",")}% sobre lo que pusiste.`,
        `Diversificación: **${div.label.toLowerCase()}**. Tu activo más grande es ${top.name} con el ${(top.weight * 100).toFixed(0)}% del total${top.weight > 0.3 ? ": si le va mal, se nota mucho en toda la cartera." : "."}`,
        `Alrededor del ${(s.usdExposure * 100).toFixed(0)}% de tu dinero sigue al dólar (CEDEARs y bonos en dólares). Eso te protege si el peso se devalúa.`,
      ].join("\n\n") + footer;
    }
    const vols = await Promise.all(
      s.positions.map(async (p) => {
        const c = await provider.history(p.symbol, "1A");
        return profile(p.symbol, c).vol * p.weight;
      }),
    );
    const naiveVol = vols.reduce((a, b) => a + b, 0);
    return [
      `Valor ${Math.round(s.valueArs).toLocaleString("es-AR")} ARS · resultado ${(s.pnlPct * 100).toFixed(1)}% · diversificación ${div.label.toLowerCase()} (HHI norm. ${s.concentration.toFixed(2)}).`,
      `Composición: ${types}. Exposición dólar ${(s.usdExposure * 100).toFixed(0)}%.`,
      `Volatilidad ponderada (sin correlaciones, cota superior): ${(naiveVol * 100).toFixed(1)}%, riesgo ${riskLabel(naiveVol)}.`,
      top.weight > 0.3
        ? `Concentración: ${top.symbol} pesa ${(top.weight * 100).toFixed(0)}%. Un límite habitual por posición es 15-25%.`
        : "Ninguna posición supera el 30% del total.",
    ].join("\n\n") + footer;
  }

  const examples =
    req.level === "principiante"
      ? ["¿Qué es un CEDEAR?", "¿Mi cartera está bien repartida?", "Contame sobre GGAL"]
      : req.level === "intermedio"
        ? ["Compará AAPL y MSFT", "¿Cómo viene YPFD?", "¿Cuánto riesgo tiene mi cartera?"]
        : ["NVDA vs NDX", "Analizá GD30", "Riesgo de mi cartera"];
  return `Puedo analizar un activo, comparar dos, revisar tu cartera o explicarte un concepto. Probá con: ${examples.map((e) => `"${e}"`).join(", ")}.${footer}`;
}
