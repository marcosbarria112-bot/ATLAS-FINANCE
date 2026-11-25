
import streamlit as st
import pandas as pd
import plotly.express as px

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

    col1, col2, col3, col4 = st.columns(4)

    col1.metric("Capital invertido", "$ 2.500.000")
    col2.metric("Valor de cartera", "$ 2.680.000", "+7.2%")
    col3.metric("Activos registrados", "5")
    col4.metric("Rendimiento", "+$ 180.000")

    st.divider()

    st.subheader("Evolución de cartera")

    datos = pd.DataFrame({
        "Mes": ["Jun", "Jul", "Ago", "Sep", "Oct", "Nov"],
        "Valor": [2100000, 2250000, 2180000, 2400000, 2510000, 2680000]
    })

    grafico = px.line(
        datos,
        x="Mes",
        y="Valor",
        markers=True,
        template="plotly_dark",
        title="Evolución ilustrativa del capital"
    )

    grafico.update_layout(
        paper_bgcolor="#101722",
        plot_bgcolor="#101722"
    )

    st.plotly_chart(grafico, use_container_width=True)

    st.info("Los valores actuales son datos ficticios de demostración.")

elif pagina == "Mi cartera":

    st.title("Mi cartera")
    st.write("Aquí administraremos nuestras inversiones.")
    st.info("Próximamente: registro de compras, cantidades y rendimientos.")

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
