
import streamlit as st
import pandas as pd
import plotly.express as px
from datetime import date

import cartera
import db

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

st.sidebar.title("ATLAS FINANCE")
st.sidebar.caption("Financial Analysis Platform")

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
st.sidebar.caption("Versión 1.0 | Proyecto educativo")

if pagina == "Dashboard":

    st.title("Dashboard financiero")
    st.caption("Panel general de seguimiento de inversiones")

    compras = db.listar_compras()
    pos = cartera.posiciones(compras, db.listar_precios())
    res = cartera.resumen(pos)

    if not compras:
        st.info("Todavía no cargaste compras. Andá a **Mi cartera** para registrar la primera.")

    col1, col2, col3, col4 = st.columns(4)

    col1.metric("Capital invertido", cartera.formato_pesos(res["invertido"]))
    col2.metric(
        "Valor de cartera",
        cartera.formato_pesos(res["valor"]),
        f"{res['rendimiento']:+.1f}%" if compras else None,
    )
    col3.metric("Activos registrados", res["activos"])
    col4.metric("Rendimiento", cartera.formato_pesos(res["resultado"]))

    if compras:
        st.divider()

        izq, der = st.columns(2)

        with izq:
            st.subheader("Capital invertido acumulado")
            grafico = px.line(
                cartera.capital_acumulado(compras),
                x="Fecha",
                y="Capital invertido",
                markers=True,
                line_shape="hv",
                template="plotly_dark",
            )
            grafico.update_layout(paper_bgcolor="#101722", plot_bgcolor="#101722")
            st.plotly_chart(grafico, use_container_width=True)

        with der:
            st.subheader("Distribución por activo")
            torta = px.pie(
                pos,
                names="Activo",
                values="Valor actual",
                hole=0.5,
                template="plotly_dark",
            )
            torta.update_layout(paper_bgcolor="#101722", plot_bgcolor="#101722")
            st.plotly_chart(torta, use_container_width=True)

        st.caption(
            "El valor actual usa los precios que cargaste en Mi cartera. "
            "Si un activo no tiene precio cargado, se toma el de su última compra."
        )

elif pagina == "Mi cartera":

    st.title("Mi cartera")
    st.caption("Registrá tus compras y seguí el rendimiento de cada activo")

    with st.form("nueva_compra", clear_on_submit=True):
        st.subheader("Registrar compra")
        c1, c2, c3, c4 = st.columns(4)
        activo = c1.text_input("Activo", placeholder="Ej: GGAL, AAPL, AL30")
        cantidad = c2.number_input("Cantidad", min_value=0.0, step=1.0, format="%.4f")
        precio = c3.number_input("Precio de compra ($)", min_value=0.0, step=1.0, format="%.2f")
        fecha = c4.date_input("Fecha", value=date.today(), max_value=date.today(), format="DD/MM/YYYY")
        if st.form_submit_button("Guardar compra", type="primary"):
            try:
                db.agregar_compra(activo, cantidad, precio, fecha)
                st.success(f"Compra de {cantidad:g} {db.normalizar_activo(activo)} guardada.")
            except ValueError as e:
                st.error(str(e))

    compras = db.listar_compras()
    precios = db.listar_precios()

    if not compras:
        st.info("Todavía no hay compras registradas.")
    else:
        st.divider()
        st.subheader("Posiciones")
        pos = cartera.posiciones(compras, precios)
        st.dataframe(
            pos,
            hide_index=True,
            use_container_width=True,
            column_config={
                "Cantidad": st.column_config.NumberColumn(format="%.4g"),
                "Precio promedio": st.column_config.NumberColumn(format="$ %.2f"),
                "Capital invertido": st.column_config.NumberColumn(format="$ %.0f"),
                "Precio actual": st.column_config.NumberColumn(format="$ %.2f"),
                "Valor actual": st.column_config.NumberColumn(format="$ %.0f"),
                "Resultado": st.column_config.NumberColumn(format="$ %.0f"),
                "Rendimiento %": st.column_config.NumberColumn(format="%.2f %%"),
            },
        )

        with st.expander("Actualizar precio actual de un activo"):
            # SUPUESTO: precio manual hasta conectar una fuente de cotizaciones.
            with st.form("precio_actual"):
                p1, p2 = st.columns(2)
                activo_precio = p1.selectbox("Activo", pos["Activo"].tolist())
                nuevo_precio = p2.number_input("Precio actual ($)", min_value=0.0, step=1.0, format="%.2f")
                if st.form_submit_button("Guardar precio"):
                    try:
                        db.guardar_precio(activo_precio, nuevo_precio)
                        st.rerun()
                    except ValueError as e:
                        st.error(str(e))

        st.divider()
        st.subheader("Historial de compras")
        historial = pd.DataFrame(compras)
        historial["total"] = historial["cantidad"] * historial["precio"]
        historial["fecha"] = pd.to_datetime(historial["fecha"]).dt.strftime("%d/%m/%Y")
        st.dataframe(
            historial.rename(columns={
                "id": "N°", "activo": "Activo", "cantidad": "Cantidad",
                "precio": "Precio", "fecha": "Fecha", "total": "Total",
            }),
            hide_index=True,
            use_container_width=True,
            column_config={
                "Precio": st.column_config.NumberColumn(format="$ %.2f"),
                "Total": st.column_config.NumberColumn(format="$ %.0f"),
            },
        )

        with st.expander("Borrar una compra"):
            opciones = {
                f"N° {c['id']} · {c['activo']} · {c['cantidad']:g} × $ {c['precio']:,.2f} · {c['fecha']}": c["id"]
                for c in compras
            }
            elegida = st.selectbox("Compra", list(opciones))
            if st.button("Borrar compra"):
                db.borrar_compra(opciones[elegida])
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
    st.info("Próximamente: generación de reportes y archivos Excel.")

st.sidebar.divider()
st.sidebar.caption("ATLAS FINANCE © 2026")
