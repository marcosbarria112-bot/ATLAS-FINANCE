# Sistema visual de Atlas: "Terminal índigo" (grafito y cobre)

Atlas es una herramienta para mirar números durante mucho tiempo y tomar decisiones con dinero real. El diseño busca tres sensaciones: **confianza**, **calma** y **foco**. Se inspira en la claridad de las terminales de trading (paneles claros, cifras alineadas, jerarquía fuerte), con una identidad propia.

## Colores y por qué

| Rol | Oscuro | Claro | Razón |
|---|---|---|---|
| Lienzo | `#0f1115` | `#f2f3f5` | Grafito neutro. El fondo oscuro reduce el brillo en sesiones largas. |
| Paneles | `#15181f` | `#ffffff` | Es el grafito del logo: la app y la marca comparten la misma base. Los paneles se separan del lienzo sin sombras. |
| Texto | `#ecedf0` / `#a8adb8` / `#858a96` | `#14161c` / `#464b57` / `#676c78` | Tres niveles de jerarquía, todos con contraste AA o mejor. |
| Marca (cobre) | `#e8935a` | `#b45f24` | El cobre del logo. Solo en el logo, el acceso a Premium y la identidad del analista. Nunca en datos ni resultados; las acciones siguen en índigo. |
| Acento (índigo Atlas) | `#7b8cff`, botón `#4f5fe8` | `#4255e8` | El azul es el color más asociado a la confianza y la seguridad. El matiz violeta lo diferencia de otras plataformas y lo aleja de verde y rojo, así nunca se confunde una acción con un resultado. Se usa solo en acciones, selección y foco. |
| Suba | `#3cc68a` | `#0b7a4c` | Verde = ganancia. Reservado **solo** para resultados positivos. |
| Baja | `#f0616d` | `#d02f3f` | Rojo coral, algo desaturado: comunica pérdida sin el tono de alarma de un rojo puro, que empuja a decisiones por pánico. |
| Aviso | `#e5b045` | `#8a5c00` | Ámbar para "impacto alto" y datos de demostración. |
| Peligro | `#f0616d` | `#d02f3f` | Solo para acciones destructivas (borrar cuenta, dar de baja). No cambia con el modo daltonismo y siempre va con texto. |
| Series | `#7b8cff` `#d9862a` `#1fa3b8` `#a89a2a` `#b77cf0` | `#4255e8` `#d97b06` `#0e93b5` `#a68a00` `#9b4fe0` | Índigo, naranja, cian, oliva, violeta, en ese orden fijo. Medias móviles, comparador y reparto de cartera. Ninguna serie usa verde ni rojo. Validadas con el validador de paletas de la skill dataviz: banda de luminosidad, separación con daltonismo (ΔE ≥ 8 entre vecinas) y contraste 3:1 sobre el panel, en ambos temas. |

### Reglas

- **Verde y rojo solo para ganancias y pérdidas.** Ningún botón, ícono o adorno los usa.
- **Nunca solo color.** Todo cambio lleva signo (`+`/`−`) y, en los lugares clave, flecha (▲/▼). Las noticias dicen "▲ Positiva" o "▼ Negativa" en texto.
- **Modo daltonismo.** En Preferencias, "Azul y naranja" reemplaza verde/rojo (par distinguible con deuteranopía y protanopía).
- **La curva de tu cartera es índigo aunque baje.** El resultado ya está en las cifras; una gran área roja en la pantalla de inicio genera ansiedad, sobre todo en principiantes.
- **Un solo acento.** Si algo es índigo, se puede tocar o está seleccionado.

### Gráficos

- Líneas de 2 px; áreas con un lavado plano al 10 %, sin degradados.
- Grilla solo horizontal, en líneas finas y sólidas del color de borde. Ejes con cifras redondas (3,2 M).
- Todo gráfico responde al cursor (y al teclado en la curva de la cartera) con una mira y el valor exacto.
- Partes de un total: barra segmentada fina con 2 px de separación y una lista con muestra, monto y porcentaje (no tortas ni anillos).
- El color sigue a la entidad (tipo de activo, serie), nunca a su puesto.
- Líneas de referencia (base 100, RSI 30/70) punteadas, en gris secundario y con su nombre.

## Tipografía

**Manrope** (variable) para todo, con cifras tabulares (`tnum`) en toda la app: los precios se alinean en columnas como en una terminal y no "bailan" al actualizarse. Pesos: 800 para títulos y valores grandes, 700 para cifras y encabezados de panel, 500–600 para texto.

Escala: 48 (patrimonio, 40 en el celular) · 28 (título de página) · 24 (precio del activo) · 18 (cifras clave) · 15 (bajadas) · 14 (paneles y texto) · 12,5 (etiquetas). La palabra ATLAS de la barra va en mayúsculas espaciadas, como en el logotipo.

## Estructura

- **Barra superior** con navegación, buscador global de activos, nivel y preferencias. En el celular, la navegación pasa a una barra inferior.
- **Cinta de cotizaciones** debajo de la barra.
- **Barra de estado** inferior: origen de los datos, nivel, dólar de referencia y si BYMA está en rueda.
- **Paneles** con encabezado separado por una línea, radio de 12 px (14 px el bloque principal de cada pantalla), sin sombras. Separación de 14 px.
- **Inicio** abre con un bloque principal: el patrimonio en grande, el resultado del día y la curva de 6 meses en el mismo panel, con las cifras clave debajo.
- **Quitar** un activo pide confirmación en el mismo lugar antes de borrarlo.

## Para otras pantallas

Usá los tokens (`--surface`, `--border`, `--text-2`, `--accent`, `--up`, `--down`, `--accent-soft`, etc.). Los nombres anteriores (`--ink-*`, `--brass`, `--line`) siguen funcionando como alias, así las pantallas nuevas heredan la paleta. Para tintes usá `color-mix(in srgb, var(--accent) 15%, transparent)` o los tokens `--accent-soft`, `--up-soft`, `--down-soft`, `--warn-soft`, en lugar de `rgba(...)` fijos.
