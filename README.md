# ATLAS FINANCE

App web (Streamlit) para registrar y seguir tu cartera de inversiones: acciones,
CEDEARs, bonos, FCI y cripto. Cada usuario entra con su cuenta de Google y ve
solo su propia cartera.

> No constituye asesoramiento financiero.

## Qué hace hoy

- **Login con Google** (login nativo de Streamlit, OpenID Connect). La app no
  guarda contraseñas.
- **Mi cartera:** registrar compras y ventas, ver la tenencia por activo con
  precio promedio ponderado, y borrar operaciones propias.
- **Dashboard:** capital invertido, distribución por activo y por tipo.
- **Reportes:** descarga de tus operaciones en CSV.
- Próximamente: cotizaciones en vivo, análisis de activos, análisis técnico y
  reportes en Excel.

## Estructura

```
app.py                         páginas de la app
atlas/auth.py                  login y usuario actual
atlas/db.py                    base de datos; todo se filtra por usuario
tests/test_db.py               pruebas (incluye aislamiento entre usuarios)
.streamlit/config.toml         tema
.streamlit/secrets.toml.example plantilla de secretos
```

## Correr en tu computadora

Requiere Python 3.11 o superior.

```bash
python -m venv .venv
source .venv/bin/activate        # en Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

**Prueba rápida sin login** (un único usuario local, datos en `atlas.db`):

```bash
ATLAS_MODO_LOCAL=1 streamlit run app.py      # Windows PowerShell: $env:ATLAS_MODO_LOCAL="1"; streamlit run app.py
```

**Con login de Google:** copiá `.streamlit/secrets.toml.example` como
`.streamlit/secrets.toml`, completalo (ver abajo) y ejecutá `streamlit run app.py`.

Pruebas:

```bash
pip install pytest
pytest
```

## Publicar en Streamlit Community Cloud (gratis)

### 1. Base de datos

Community Cloud borra los archivos locales cada vez que la app se reinicia, así
que la cartera de los usuarios tiene que vivir en una base externa.

1. Creá una base Postgres gratis en [Neon](https://neon.tech) o
   [Supabase](https://supabase.com).
2. Copiá la cadena de conexión (`postgresql://...`). La app crea la tabla sola
   la primera vez.

### 2. Credenciales de Google

1. En [Google Cloud Console](https://console.cloud.google.com/) creá un proyecto.
2. *APIs y servicios → Pantalla de consentimiento de OAuth*: tipo **Externo**,
   completá nombre de la app y email de soporte. Publicala ("En producción")
   para que cualquier cuenta pueda entrar.
3. *Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web*.
   En **URI de redireccionamiento autorizados** agregá:
   - `http://localhost:8501/oauth2callback` (para probar en tu compu)
   - `https://TU-APP.streamlit.app/oauth2callback` (la URL final de la app)
4. Guardá el *Client ID* y el *Client secret*.

### 3. Desplegar

1. Entrá a [share.streamlit.io](https://share.streamlit.io) con tu GitHub.
2. *Create app* → repositorio `ATLAS-FINANCE`, rama `main`, archivo `app.py`.
   Elegí una URL (por ejemplo `atlas-finance`) y en *Advanced settings* Python 3.12.
3. En *Advanced settings → Secrets* pegá el contenido de
   `.streamlit/secrets.toml.example` con tus valores reales:
   - `redirect_uri = "https://TU-APP.streamlit.app/oauth2callback"`
   - `cookie_secret`: un valor aleatorio largo
     (`python -c "import secrets; print(secrets.token_hex(32))"`)
   - `client_id` y `client_secret` de Google
   - `[database] url` de Neon/Supabase
4. *Deploy*. Cada push a `main` vuelve a publicar la app.

### Seguridad

- Nunca subas `.streamlit/secrets.toml` (ya está en `.gitignore`).
- Sin la sección `[auth]` la app no deja entrar a nadie; `ATLAS_MODO_LOCAL=1`
  es solo para tu computadora, no lo definas en la nube.
