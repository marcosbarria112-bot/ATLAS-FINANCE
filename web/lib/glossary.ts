// Definiciones cortas que aparecen al pasar el cursor (nivel principiante e intermedio)
// y que usa el analista IA para explicar términos.

export const GLOSSARY: Record<string, { term: string; short: string }> = {
  volatilidad: { term: "Volatilidad", short: "Cuánto sube y baja un precio. Más volatilidad significa más riesgo y movimientos más bruscos." },
  drawdown: { term: "Caída máxima", short: "La peor baja desde un máximo hasta un mínimo en el período. Muestra cuánto pudo haber dolido." },
  rsi: { term: "RSI", short: "Indicador de 0 a 100 que mide la fuerza de las subas recientes. Arriba de 70 suele leerse como sobrecompra; abajo de 30, sobreventa." },
  sma: { term: "Media móvil", short: "El promedio de los últimos cierres. Suaviza el ruido y ayuda a ver la tendencia." },
  beta: { term: "Beta", short: "Cuánto se mueve un activo cuando se mueve el mercado. Beta 1,5 significa que tiende a moverse un 50% más que el índice." },
  sharpe: { term: "Ratio de Sharpe", short: "Rendimiento obtenido por cada unidad de riesgo asumido. Más alto es mejor." },
  correlacion: { term: "Correlación", short: "Qué tan parecido se mueven dos activos, de -1 (opuestos) a 1 (idénticos). Combinar activos poco correlacionados reduce el riesgo." },
  cedear: { term: "CEDEAR", short: "Certificado que representa acciones extranjeras y se compra en pesos en BYMA. Su precio sigue a la acción y al dólar." },
  bono: { term: "Bono", short: "Un préstamo a un gobierno o empresa que paga intereses (cupones) y devuelve el capital (amortización)." },
  diversificacion: { term: "Diversificación", short: "Repartir el dinero entre activos distintos para que una mala noticia no afecte todo a la vez." },
  mep: { term: "Dólar MEP", short: "Dólar que se obtiene comprando un bono en pesos y vendiéndolo en dólares. Es legal y se usa para valuar CEDEARs y bonos." },
  merval: { term: "Merval", short: "El índice principal de la bolsa argentina: resume cómo se mueven las acciones locales más negociadas." },
  ppc: { term: "Precio promedio de compra", short: "Lo que pagaste en promedio por cada unidad, sumando todas tus compras." },
  rendimiento: { term: "Rendimiento", short: "Cuánto ganaste o perdiste en porcentaje sobre lo invertido." },
  tendencia: { term: "Tendencia", short: "La dirección general del precio. Si el precio está sobre su media móvil de 50 días, suele leerse como tendencia alcista." },
};
