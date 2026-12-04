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
- **Cuentas**: entrar con Google guarda cartera, dibujos, alertas de precio, nivel y lista de seguimiento en
  Postgres, por usuario. Sin cuenta se usa como invitado (todo en el navegador) y, al entrar por primera vez,
  lo que el invitado armó se pasa a su cuenta. En `/cuenta` se ve qué está guardado y se puede borrar la cuenta.
- **Nivel adaptable**: principiante, intermedio o experto (test de 3 preguntas al entrar). Cambia el
  lenguaje, las métricas visibles, las herramientas del gráfico y el estilo del analista.

## Desarrollo

```bash
cd web
npm install
cp .env.example .env.local   # opcional
npm run dev                  # http://localhost:3000
npm test                     # tests de indicadores, cartera, analista, noticias y validación
TEST_DATABASE_URL=postgres://... npm test   # suma los tests contra Postgres real
npm run db:migrate           # crea o actualiza las tablas (usa DATABASE_URL)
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

## Cuentas y base de datos

- **Login**: [Better Auth](https://better-auth.com) con Google (`lib/server/auth.ts`, rutas en `/api/auth/*`).
  Usuarios y sesiones viven en la misma base que los datos; no hay proveedor de login externo que pagar.
- **Base**: Postgres. Esquema en `db/migrations/` (tablas de Better Auth + `user_profile`, `holding`,
  `chart_drawing`, `price_alert`). `npm run db:migrate` aplica las migraciones pendientes; en Vercel se aplican
  solas en cada build de producción.
- **API del usuario** (`/api/me`, `/api/me/import`, `/api/me/drawings/[símbolo]`, `/api/me/alerts`): siempre
  toma el usuario de la sesión del servidor y valida todo lo que recibe (`lib/userdata.ts`).
- **Alertas**: las líneas horizontales marcadas con «Seguir este precio» quedan en `price_alert`, listas para
  que un proceso programado avise por mail o push (pendiente).
- Si falta `DATABASE_URL`, `BETTER_AUTH_SECRET` o las credenciales de Google, el login se oculta y la app
  sigue en modo invitado.

### Puesta en marcha (una vez)

1. **Base**: en Vercel → Storage → *Neon* (Marketplace) → conectarla al proyecto. Carga `DATABASE_URL`.
2. **Google**: en [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → Crear credenciales →
   ID de cliente OAuth → *Aplicación web*. Orígenes: `https://TU-DOMINIO` y `http://localhost:3000`.
   URIs de redirección: `https://TU-DOMINIO/api/auth/callback/google` y
   `http://localhost:3000/api/auth/callback/google`. Completar también la *pantalla de consentimiento*
   (nombre Atlas, logo, link a términos y privacidad) y publicarla.
3. **Variables en Vercel**: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET`
   (`openssl rand -base64 32`) y, solo en Production, `BETTER_AUTH_URL=https://TU-DOMINIO`.
4. Deploy. El build de producción crea las tablas.

El login con Google en previews necesita que la URL del preview esté registrada en Google; lo simple es
probarlo en local y en producción.

## Planes y cobro (Mercado Pago Suscripciones)

Dos planes: **Gratis** y **Premium** (mensual o anual, en ARS). Los precios salen de `lib/billing/plans.ts`
(supuestos de la propuesta comercial: $7.900/mes y $69.900/año, ajustables con `ATLAS_PREMIUM_MENSUAL_ARS` y
`ATLAS_PREMIUM_ANUAL_ARS`). Sin access token de Mercado Pago el cobro queda apagado y todo está desbloqueado.

| Premium incluye | Dónde se bloquea |
|---|---|
| Analista con IA avanzada (Claude) | Servidor: `/api/ai` responde con el motor local si el usuario no es Premium |
| Dibujo profesional (zonas, medición, Fibonacci) | `components/ProChart.tsx` |
| Cartera de más de 10 posiciones | `app/cartera/page.tsx` |
| Correlaciones de cartera | `app/cartera/page.tsx` |

**Flujo.** `/planes` → `/suscripcion` (resumen + aceptación) → `POST /api/billing/subscribe` crea una suscripción
*pending* sin plan asociado (`POST /preapproval`, monto y frecuencia del catálogo del servidor,
`external_reference = atlas:<oferta>:<uuid>:<userId>`) → el usuario paga en el checkout de Mercado Pago
(`init_point`: tarjeta o dinero en cuenta, Atlas nunca ve la tarjeta) → vuelve a `/suscripcion?estado=retorno`.
El webhook (`/api/webhooks/mercadopago`) valida la firma `x-signature`, consulta el estado real y activa o
desactiva Premium. `/api/billing/me` además reconcilia con Mercado Pago si el dato puede estar viejo.

**Gestión y botón de baja.** `/suscripcion` permite pausar, reactivar y dar de baja (`POST /api/subscriptions/:id`
con `pause | reactivate | cancel`). La baja muestra un código de confirmación y conserva Premium hasta el fin del
período pagado. El "Botón de baja de servicio" público (`/baja`, sin login) también cancela en Mercado Pago la suscripción del usuario logueado o la asociada al email informado.

**Configuración.**
1. En el [panel de desarrolladores](https://www.mercadopago.com.ar/developers/panel/app) crear la app y copiar el
   access token (usar las credenciales de prueba hasta homologar).
2. En *Webhooks*, URL `https://<tu-dominio>/api/webhooks/mercadopago`, eventos **Planes y suscripciones**
   (`subscription_preapproval`, `subscription_authorized_payment`), y copiar la clave secreta.
3. Variables: `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `APP_URL` (https en producción).
4. Probar con un comprador de prueba de Mercado Pago, entrando con su cuenta. Sin login ni base configurados,
   `ATLAS_DEV_AUTH=1` y `ATLAS_DEV_USER_EMAIL=<email del comprador de prueba>` simulan la sesión (solo desarrollo).

**Login y base.** El cobro usa la sesión de Better Auth (`lib/auth/session.ts` → `currentUser()`) y guarda las
suscripciones en la tabla `subscription` de la misma base (`db/migrations/002_subscriptions.sql`, se aplica con
`npm run db:migrate`). Sin `DATABASE_URL` se guardan en memoria: sirve para probar, no para cobrar en producción.
Al borrar la cuenta, primero se cancela la suscripción en Mercado Pago.

## Despliegue

Pensada para Vercel: importar el repo con *Root Directory* = `web`. Variables: ver `.env.example`
(proveedores de precios y noticias, sus claves, `ANTHROPIC_API_KEY`, `ATLAS_AI_MODEL` y las de cuentas de arriba).

`TWELVEDATA_API_KEY`, `ANTHROPIC_API_KEY`, `ATLAS_AI_MODEL` (opcional) y las de cobro (ver arriba).

## Pendientes antes de lanzar

- Firmar los contratos de datos (ver `docs/proveedores-de-datos.md`) y escribir el conector de BYMA con su documentación.
- Avisos de alertas de precio (mail o push) con un proceso programado que lea `price_alert`.
- Cobro (Mercado Pago Suscripciones) y revisión legal de los textos.

- Login y base de datos por usuario (hoy la cartera y los dibujos se guardan en el navegador).
- Probar el cobro de punta a punta con credenciales de prueba, homologar y pasar a credenciales de producción.
- Revisión legal de los textos (términos, baja, arrepentimiento, datos del titular).

Los gráficos usan [TradingView Lightweight Charts](https://github.com/tradingview/lightweight-charts)
(Apache 2.0); se mantiene el logo de atribución que la librería muestra por defecto.
