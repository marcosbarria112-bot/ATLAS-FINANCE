# Sistema visual de Atlas: "Terminal índigo"

Atlas es una herramienta para mirar números durante mucho tiempo y tomar decisiones con dinero real. El diseño busca tres sensaciones: **confianza**, **calma** y **foco**. Se inspira en la claridad de las terminales de trading (paneles claros, cifras alineadas, jerarquía fuerte), con una identidad propia.

## Colores y por qué

| Rol | Oscuro | Claro | Razón |
|---|---|---|---|
| Lienzo | `#0f1218` | `#f2f4f7` | Grafito azulado de baja saturación. El fondo oscuro reduce el brillo en sesiones largas; el leve tinte frío transmite estabilidad sin el "azul marino de banco". |
| Paneles | `#151922` | `#ffffff` | Un escalón más claro que el lienzo: los paneles se separan sin sombras ni bordes gruesos. |
| Texto | `#e7eaf0` / `#a7afbf` / `#838ca0` | `#121722` / `#454e60` / `#667085` | Tres niveles de jerarquía, todos con contraste AA o mejor. |
| Acento (índigo Atlas) | `#7b8cff`, botón `#4f5fe8` | `#4255e8` | El azul es el color más asociado a la confianza y la seguridad. El matiz violeta lo diferencia de otras plataformas y lo aleja de verde y rojo, así nunca se confunde una acción con un resultado. Se usa solo en acciones, selección y foco. |
| Suba | `#3cc68a` | `#0b7a4c` | Verde = ganancia. Reservado **solo** para resultados positivos. |
| Baja | `#f0616d` | `#d02f3f` | Rojo coral, algo desaturado: comunica pérdida sin el tono de alarma de un rojo puro, que empuja a decisiones por pánico. |
| Aviso | `#e5b045` | `#8a5c00` | Ámbar para "impacto alto" y datos de demostración. |
| Peligro | `#f0616d` | `#d02f3f` | Solo para acciones destructivas (borrar cuenta, dar de baja). No cambia con el modo daltonismo y siempre va con texto. |
| Series | índigo, naranja, cian, lavanda, amarillo | | Medias móviles, comparador y reparto de cartera. Ninguna serie usa verde ni rojo. |

### Reglas

- **Verde y rojo solo para ganancias y pérdidas.** Ningún botón, ícono o adorno los usa.
- **Nunca solo color.** Todo cambio lleva signo (`+`/`−`) y, en los lugares clave, flecha (▲/▼). Las noticias dicen "▲ Positiva" o "▼ Negativa" en texto.
- **Modo daltonismo.** En Preferencias, "Azul y naranja" reemplaza verde/rojo (par distinguible con deuteranopía y protanopía).
- **La curva de tu cartera es índigo aunque baje.** El resultado ya está en las cifras; una gran área roja en la pantalla de inicio genera ansiedad, sobre todo en principiantes.
- **Un solo acento.** Si algo es índigo, se puede tocar o está seleccionado.

## Tipografía

**Manrope** (variable) para todo, con cifras tabulares (`tnum`) en toda la app: los precios se alinean en columnas como en una terminal y no "bailan" al actualizarse. Pesos: 800 para títulos y valores grandes, 700 para cifras y encabezados de panel, 500–600 para texto.

Escala: 34 (patrimonio) · 24 (precio del activo) · 22 (título de página) · 14,5 (títulos de noticias) · 13,5 (paneles y texto) · 12 (etiquetas).

## Estructura

- **Barra superior** con navegación, buscador global de activos, nivel y preferencias. En el celular, la navegación pasa a una barra inferior.
- **Cinta de cotizaciones** debajo de la barra.
- **Barra de estado** inferior: origen de los datos, nivel, dólar de referencia y si BYMA está en rueda.
- **Paneles** con encabezado separado por una línea, radio de 10 px, sin sombras. Separación de 12 px.

## Para otras pantallas

Usá los tokens (`--surface`, `--border`, `--text-2`, `--accent`, `--up`, `--down`, `--accent-soft`, etc.). Los nombres anteriores (`--ink-*`, `--brass`, `--line`) siguen funcionando como alias, así las pantallas nuevas heredan la paleta. Para tintes usá `color-mix(in srgb, var(--accent) 15%, transparent)` o los tokens `--accent-soft`, `--up-soft`, `--down-soft`, `--warn-soft`, en lugar de `rgba(...)` fijos.
