# Proveedores de precios y noticias con licencia

Investigado el 4 de diciembre de 2026. Los precios son de lista en dólares por mes y pueden cambiar:
confirmalos con cada proveedor antes de firmar. Nada de esto es asesoramiento legal.

## Recomendación

1. **Precios de BYMA (acciones argentinas, CEDEARs, bonos, Merval): BYMA Market Data, directo.**
   Es la fuente oficial y la única que publica por escrito que se pueden mostrar los datos a usuarios finales.
   Todos los activos que hoy usa Atlas, salvo S&P 500 y Nasdaq 100, cotizan en BYMA, incluidos los CEDEARs.
2. **Precios de EE.UU.: no hacen falta para lanzar.** Solo los usan los índices S&P 500 y Nasdaq 100.
   Se pueden reemplazar por el CEDEAR de SPY como referencia, o sumar Twelve Data Venture (US$499/mes) más adelante.
3. **Noticias: Marketaux** (desde US$29/mes), **con permiso escrito** para uso comercial. Ya está conectado.
   Sumar las noticias oficiales de BYMA (hechos relevantes, balances) cuando se firme el contrato.

Costo de arranque estimado: entre US$130 y US$650 por mes, según si BYMA da precios de cierre o con demora de 20 minutos
y si se contrata como cliente directo o a través de un agente miembro.

## Precios

| Proveedor | Cobertura | Demora | Mostrar a usuarios | Costo |
|---|---|---|---|---|
| **BYMA Market Data** | Todo BYMA: acciones, CEDEARs, bonos, índices, opciones, futuros | Tiempo real, 20 min o cierre | **Sí**, si cada usuario acepta por escrito no retransmitir los datos | No miembro: cierre US$50, demora US$500, tiempo real US$1.000. Miembro: cierre gratis, demora US$100. Tarifa "retail" de US$30 a US$120 (ver nota) |
| Twelve Data Venture | EE.UU., Europa y BCBA (Buenos Aires) | BCBA: 30 min | Sí ("external display") | US$499 (20% off el primer año para startups) |
| Twelve Data Enterprise | Igual, más redistribución | Igual | Sí, y redistribución | US$1.099 |
| Twelve Data Grow / Pro | Igual | Igual | **No** (solo uso interno) | US$79 / US$229 |
| EODHD comercial | 60+ bolsas, incluye noticias | Demora o cierre | Interno: **no**. Enterprise: no lo aclara | US$499 interno, US$2.499 enterprise |
| Yahoo / yfinance | Amplia | Variable | **No** (uso personal) | — |

Notas:
- BYMA: se contrata por mail a marketdata@byma.com.ar, firmando un contrato de Market Data. La página dice que las APIs
  "no están disponibles para personas" pero también publica una tarifa retail: preguntar cuál aplica a una app.
  La documentación técnica de la API no es pública: llega con el contrato. Por eso el conector de BYMA todavía no está escrito.
- BYMA exige que cada usuario se comprometa por escrito a no retransmitir los datos: hay que sumarlo a los términos y
  condiciones y a la aceptación en el registro.
- Twelve Data muestra BCBA en su plan, pero no confirma bonos argentinos (AL30, GD30) ni CEDEARs. Sus términos dicen que
  los datos de bolsas de terceros siguen sujetos a las reglas de cada bolsa, así que igual conviene el contrato con BYMA.
- Los datos abiertos de BYMA (open.bymadata.com.ar, librerías como PyOBD) no tienen licencia comercial publicada: no usarlos.

## Noticias

| Proveedor | Cobertura | Mostrar a usuarios | Costo |
|---|---|---|---|
| **Marketaux** | 5.000+ fuentes, 30+ idiomas, filtra por país y por ticker, con sentimiento | Sus términos web son de uso personal: **pedir permiso escrito** para una app paga | Basic US$29 (2.500 pedidos/día), Standard US$49, Pro US$99 |
| BYMA Market Data News | Hechos relevantes, balances y avisos de emisoras argentinas | Igual que los precios de BYMA | US$50 no miembro, gratis para miembros |
| EODHD Enterprise | Noticias globales con sentimiento | No lo aclara | US$2.499 |
| Benzinga, Finnhub | EE.UU. | Solo con contrato | A cotizar |

Atlas muestra solo el título, un resumen de hasta 280 caracteres y el enlace a la nota original, que es el uso que
la mayoría de los proveedores acepta. No se copia el texto completo.

## Qué tiene que hacer Marcos

1. Escribir a marketdata@byma.com.ar pidiendo el contrato de Market Data para una app web de información con usuarios
   finales: precios de cierre y con demora, índices y noticias. Preguntar por la tarifa retail y si conviene ir vía un agente miembro.
2. Crear la cuenta de Marketaux, pedirles por escrito permiso para mostrar titulares y resúmenes con enlace en una app paga,
   y cargar `MARKETAUX_API_KEY` y `NEWS_PROVIDER=marketaux` en Vercel.
3. Decidir si los índices de EE.UU. se quedan (Twelve Data Venture, US$499/mes) o se usa el CEDEAR de SPY como referencia.

## Fuentes

- [BYMA: APIs de Market Data y precios](https://www.byma.com.ar/en/products/data-products/market-data/apis)
- [BYMA: productos de datos y redistribución](https://www.byma.com.ar/en/products/productos-de-datos)
- [Twelve Data: planes comerciales](https://twelvedata.com/pricing-business)
- [Twelve Data: planes personales](https://twelvedata.com/pricing)
- [Twelve Data: términos de uso](https://twelvedata.com/terms)
- [Twelve Data: Bolsa de Buenos Aires (BCBA)](https://support.twelvedata.com/en/articles/5747754-buenos-aires-stock-exchange-bcba)
- [EODHD: precios comerciales](https://eodhd.com/commercial-pricing)
- [Marketaux: precios](https://marketaux.com/pricing)
- [Marketaux: términos](https://www.marketaux.com/tos)
