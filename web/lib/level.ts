export type Level = "principiante" | "intermedio" | "experto";

export const LEVELS: { id: Level; label: string; hint: string }[] = [
  { id: "principiante", label: "Principiante", hint: "Explicaciones simples y lo esencial a la vista" },
  { id: "intermedio", label: "Intermedio", hint: "Indicadores clave con una breve interpretación" },
  { id: "experto", label: "Experto", hint: "Todas las métricas, herramientas y datos crudos" },
];

export function atLeast(level: Level, min: Level): boolean {
  const order: Level[] = ["principiante", "intermedio", "experto"];
  return order.indexOf(level) >= order.indexOf(min);
}
