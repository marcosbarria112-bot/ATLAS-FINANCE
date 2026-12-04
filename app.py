import datetime as dt
import os

import plotly.express as px
import streamlit as st

from atlas import db
from atlas.auth import boton_salir, requerir_usuario

st.set_page_config(
    page_title="ATLAS FINANCE",
    page_icon="📊",
    layout="wide"
)

st.markdown("""
<style>
.stApp {
    background-color: #101722;
    color: #E8EDF5;
}
[data-testid="stSidebar"] {
    background-color: #172231;
}
h1, h2, h3 {
    color: #E8EDF5;
}
[data-testid="stMetric"] {
    background-color: #1B293A;
    padding: 18px;
    border-radius: 12px;
    border: 1px solid #293B50;
}
</style>
""", unsafe_allow_html=True)


def _url_base_de_datos() -> str:
    try:
        url = st.secrets.get("database", {}).get("url")
    except Exception:  # sin archivo de secrets
        url = None
    return url or os.environ.get("DATABASE_URL") or "sqlite:///atlas.db"


@st.cache_resource
def obtener_engine():
    return db.crear_engine(_url_base_de_datos())


def pesos(valor: float) -> str:
    texto = f"{valor:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"$ {texto}"


def layout_oscuro(fig):
    fig.update_layout(paper_bgcolor="#101722", plot_bgcolor="#101722")
    return fig


usuario = requerir_usuario()
engine = obtener_engine()

st.sidebar.title("ATLAS FINANCE")
st.sidebar.caption("Financial Analysis Platform")
st.sidebar.write(f"👤 {usuario.nombre}")
boton_salir()

pagina = st.sidebar.radio(
    "NAVEGACIÓN",
    [
        "Dashboard",
        "Mi cartera",
        "Análisis de activos",
        "Análisis técnico",
        "Reportes"
    ]
)

st.sidebar.divider()
st.sidebar.caption("Versión 1.1 | No constituye asesoramiento financiero")

operaciones = db.listar_operaciones(engine, usuario.id)
tenencias = db.posiciones(operaciones)

if pagina == "Dashboard":

    st.title("Dashboard financiero")
    st.caption("Panel general de seguimiento de inversiones")

    if tenencias.empty:
        st.info(
            "Todavía no registraste operaciones. Andá a **Mi cartera** para "
            "cargar tu primera compra."
        )
    else:
        col1, col2, col3 = st.columns(3)
        col1.metric("Capital invertido", pesos(tenencias["invertido"].sum()))
        col2.metric("Activos en cartera", len(tenencias))
        col3.metric("Operaciones registradas", len(operaciones))

        st.divider()

        izq, der = st.columns(2)
        with izq:
            st.subheader("Distribución por activo")
            fig = px.pie(
                tenencias, names="ticker", values="invertido",
                template="plotly_dark", hole=0.45,
            )
            st.plotly_chart(layout_oscuro(fig), width="stretch")
        with der:
            st.subheader("Distribución por tipo")
            por_tipo = tenencias.groupby("tipo_activo", as_index=False)["invertido"].sum()
            fig = px.bar(
                por_tipo, x="tipo_activo", y="invertido",
                template="plotly_dark",
                labels={"tipo_activo": "Tipo", "invertido": "Invertido"},
            )
            st.plotly_chart(layout_oscuro(fig), width="stretch")

        st.caption(
            "Los montos son a costo de compra. El valor de mercado actual "
            "llegará cuando conectemos una fuente de cotizaciones."
        )

elif pagina == "Mi cartera":

    st.title("Mi cartera")

    with st.form("nueva_operacion", clear_on_submit=True):
        st.subheader("Registrar operación")
        c1, c2, c3 = st.columns(3)
        fecha = c1.date_input("Fecha", value=dt.date.today(), max_value=dt.date.today())
        ticker = c2.text_input("Ticker", placeholder="Ej: GGAL, AAPL, AL30")
        tipo_activo = c3.selectbox("Tipo de activo", db.TIPOS_ACTIVO)
        c4, c5, c6 = st.columns(3)
        operacion = c4.selectbox("Operación", db.OPERACIONES)
        cantidad = c5.number_input("Cantidad", min_value=0.0, step=1.0, format="%.6g")
        precio = c6.number_input("Precio unitario ($)", min_value=0.0, step=1.0, format="%.2f")
        enviado = st.form_submit_button("Guardar", type="primary")

    if enviado:
        ticker_norm = ticker.strip().upper()
        disponible = 0.0
        fila = tenencias[tenencias["ticker"] == ticker_norm]
        if not fila.empty:
            disponible = float(fila["cantidad"].iloc[0])
        if operacion == "Venta" and cantidad > disponible + 1e-9:
            st.error(
                f"No podés vender {cantidad:g} de {ticker_norm or '—'}: "
                f"tenés {disponible:g}."
            )
        else:
            try:
                db.agregar_operacion(
                    engine, usuario.id,
                    fecha=fecha, ticker=ticker, tipo_activo=tipo_activo,
                    operacion=operacion, cantidad=cantidad, precio=precio,
                )
            except ValueError as e:
                st.error(str(e))
            else:
                st.success("Operación guardada.")
                st.rerun()

    st.divider()
    st.subheader("Tenencia actual")
    if tenencias.empty:
        st.info("Sin activos todavía.")
    else:
        st.dataframe(
            tenencias.rename(columns={
                "ticker": "Ticker", "tipo_activo": "Tipo", "cantidad": "Cantidad",
                "precio_promedio": "Precio promedio", "invertido": "Invertido",
            }),
            hide_index=True, width="stretch",
            column_config={
                "Precio promedio": st.column_config.NumberColumn(format="$ %.2f"),
                "Invertido": st.column_config.NumberColumn(format="$ %.2f"),
            },
        )

    st.subheader("Historial de operaciones")
    if operaciones.empty:
        st.info("Sin operaciones todavía.")
    else:
        st.dataframe(
            operaciones.drop(columns=["id"]).rename(columns={
                "fecha": "Fecha", "ticker": "Ticker", "tipo_activo": "Tipo",
                "operacion": "Operación", "cantidad": "Cantidad",
                "precio": "Precio", "total": "Total",
            }),
            hide_index=True, width="stretch",
            column_config={
                "Precio": st.column_config.NumberColumn(format="$ %.2f"),
                "Total": st.column_config.NumberColumn(format="$ %.2f"),
            },
        )
        with st.expander("Borrar una operación"):
            opciones = {
                f"{r.fecha} · {r.operacion} {r.cantidad:g} {r.ticker} a {pesos(r.precio)}": int(r.id)
                for r in operaciones.itertuples()
            }
            elegida = st.selectbox("Operación a borrar", list(opciones))
            if st.button("Borrar", type="secondary"):
                db.borrar_operacion(engine, usuario.id, opciones[elegida])
                st.rerun()

elif pagina == "Análisis de activos":

    st.title("Análisis de activos")
    st.write("Espacio de consulta y evaluación de instrumentos financieros.")
    st.info("Próximamente: acciones, CEDEARs y datos históricos.")

elif pagina == "Análisis técnico":

    st.title("Análisis técnico")
    st.write("Herramientas para estudiar el comportamiento de los precios.")
    st.info("Próximamente: gráficos, medias móviles e indicador RSI.")

elif pagina == "Reportes":

    st.title("Reportes")
    st.write("Informes y exportación de información financiera.")
    if operaciones.empty:
        st.info("Cuando registres operaciones vas a poder descargarlas acá.")
    else:
        st.download_button(
            "Descargar mis operaciones (CSV)",
            operaciones.drop(columns=["id"]).to_csv(index=False).encode("utf-8"),
            file_name="atlas_operaciones.csv",
            mime="text/csv",
        )
    st.info("Próximamente: reportes en Excel.")

st.sidebar.divider()
st.sidebar.caption("ATLAS FINANCE © 2026")
