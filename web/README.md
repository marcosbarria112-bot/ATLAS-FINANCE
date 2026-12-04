# Atlas · app web

App web de inversiones (Next.js 16 + React 19 + TypeScript) para el público argentino y de EE.UU.:
acciones de BYMA, CEDEARs, bonos, ETFs e índices.

## Qué incluye

- **Inicio**: patrimonio, curva de valor de la cartera, lectura del día, noticias que te afectan, activos que seguís.
- **Gráficos**: velas o línea, medias móviles, EMA, volumen y RSI en panel propio, y herramientas de dibujo
  (horizontal con alerta, tendencia, zona, medición, Fibonacci). Los dibujos se guardan por activo.
- **Cartera**: posiciones multiactivo (bonos valuados cada 100 VN y en USD al dólar de referencia),
  resultado, reparto por tipo, exposición al dólar, concentración y correlaciones (experto).
- **Comparador**: dos activos en base 100, métricas frente a frente, correlación y veredicto.
- **Noticias**: feed ordenado por exposición de tu cartera, activos seguidos, impacto y antigüedad.
- **Analista IA**: responde con Claude si hay `ANTHROPIC_API_KEY`; si no, con un motor local de reglas
  que usa las mismas métricas. Siempre se basa en los datos calculados por la app.
- **Nivel adaptable**: principiante, intermedio o experto (test de 3 preguntas al entrar). Cambia el
  lenguaje, las métricas visibles, las herramientas del gráfico y el estilo del analista.

## Desarrollo

```bash
cd web
npm install
cp .env.example .env.local   # opcional
npm run dev                  # http://localhost:3000
npm test                     # tests de indicadores, cartera, analista y noticias
npm run build
```

## Datos de mercado

Toda la app habla con la interfaz `MarketProvider` (`lib/market/types.ts`). Se elige con `MARKET_PROVIDER`:

| Valor | Uso |
|---|---|
| `demo` (por defecto) | Series simuladas y deterministas. **No son cotizaciones reales**; la app lo indica en pantalla. |
| `twelvedata` | Adaptador para Twelve Data (`TWELVEDATA_API_KEY`). Sin probar: confirmar licencia de redistribución y cobertura de BYMA. |

Yahoo Finance / yfinance no permite uso comercial, por eso no se usa. Para agregar otro proveedor,
implementá `MarketProvider` y sumalo en `lib/market/index.ts`.

## Despliegue

Pensada para Vercel: importar el repo con *Root Directory* = `web`. Variables: `MARKET_PROVIDER`,
`TWELVEDATA_API_KEY`, `ANTHROPIC_API_KEY`, `ATLAS_AI_MODEL` (opcional).

## Pendientes antes de lanzar

- Proveedor de precios y de noticias con licencia comercial.
- Login y base de datos por usuario (hoy la cartera y los dibujos se guardan en el navegador).
- Cobro (Mercado Pago Suscripciones) y revisión legal de los textos.

Los gráficos usan [TradingView Lightweight Charts](https://github.com/tradingview/lightweight-charts)
(Apache 2.0); se mantiene el logo de atribución que la librería muestra por defecto.
