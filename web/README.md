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

## Datos de mercado y noticias

Toda la app habla con dos interfaces de `lib/market/types.ts`: `MarketProvider` (precios) y
`NewsProvider` (noticias). Cada mercado puede usar un proveedor distinto:

| Variable | Qué cubre | Valores |
|---|---|---|
| `MARKET_PROVIDER` | Todo, salvo que lo pisen las dos de abajo | `demo` (por defecto), `twelvedata` |
| `MARKET_PROVIDER_BYMA` | Acciones argentinas, CEDEARs, bonos y Merval | igual que arriba |
| `MARKET_PROVIDER_US` | Acciones e índices de EE.UU. | igual que arriba |
| `NEWS_PROVIDER` | Noticias | `demo` (por defecto), `marketaux` |

- `demo`: series simuladas y noticias de ejemplo. **No son datos reales**; la app lo indica en pantalla.
- `twelvedata` (`TWELVEDATA_API_KEY`): para mostrar precios a usuarios hace falta el plan **Venture** o superior
  (el plan personal no permite mostrar datos a terceros).
- `marketaux` (`MARKETAUX_API_KEY`, `MARKETAUX_LANGUAGES`): trae noticias de Argentina y de los activos de la
  cartera. Se muestra solo título, resumen corto y enlace a la fuente. Requiere permiso escrito de Marketaux
  para uso comercial.

La comparación de proveedores, costos y licencias está en [`docs/proveedores-de-datos.md`](../docs/proveedores-de-datos.md).
Yahoo Finance / yfinance no permite uso comercial, por eso no se usa. Para agregar otro proveedor,
implementá la interfaz y sumalo en `lib/market/index.ts`.

## Despliegue

Pensada para Vercel: importar el repo con *Root Directory* = `web`. Variables: ver `.env.example`
(proveedores de precios y noticias, sus claves, `ANTHROPIC_API_KEY` y `ATLAS_AI_MODEL`).

## Pendientes antes de lanzar

- Firmar los contratos de datos (ver `docs/proveedores-de-datos.md`) y escribir el conector de BYMA con su documentación.
- Login y base de datos por usuario (hoy la cartera y los dibujos se guardan en el navegador).
- Cobro (Mercado Pago Suscripciones) y revisión legal de los textos.

Los gráficos usan [TradingView Lightweight Charts](https://github.com/tradingview/lightweight-charts)
(Apache 2.0); se mantiene el logo de atribución que la librería muestra por defecto.
