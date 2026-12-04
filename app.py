
import streamlit as st
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from plotly.subplots import make_subplots

from atlas import indicators as ind
from atlas.market_data import (
    MERCADOS,
    PERIODOS,
    SUGERIDOS,
    MarketDataError,
    get_history,
    get_info,
    yahoo_symbol,
)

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


FONDO = "#101722"


@st.cache_data(ttl=900, show_spinner=False)
def historial(symbol: str, period: str) -> pd.DataFrame:
    return get_history(symbol, period=period)


@st.cache_data(ttl=3600, show_spinner=False)
def info_activo(symbol: str):
    return get_info(symbol)


def selector_activo(clave: str, periodo_default: str = "1 año"):
    """Selector de mercado, símbolo y período. Recuerda el último activo elegido."""
    st.session_state.setdefault("activo_mercado", list(MERCADOS)[0])
    st.session_state.setdefault("activo_ticker", "AAPL")

    c1, c2, c3 = st.columns([2, 2, 1])
    mercado = c1.selectbox(
        "Mercado",
        list(MERCADOS),
        index=list(MERCADOS).index(st.session_state["activo_mercado"]),
        key=f"{clave}_mercado",
    )
    sufijo = MERCADOS[mercado]
    ticker = c2.text_input(
        "Símbolo",
        value=st.session_state["activo_ticker"],
        key=f"{clave}_ticker",
        help="Ejemplos: " + ", ".join(SUGERIDOS[sufijo]),
    )
    periodo = c3.selectbox(
        "Período", list(PERIODOS), index=list(PERIODOS).index(periodo_default), key=f"{clave}_periodo"
    )
    st.session_state["activo_mercado"] = mercado
    st.session_state["activo_ticker"] = ticker.strip().upper()

    try:
        symbol = yahoo_symbol(ticker, sufijo)
        with st.spinner(f"Consultando {symbol}..."):
            df = historial(symbol, PERIODOS[periodo])
    except MarketDataError as err:
        st.error(str(err))
        st.stop()
    return symbol, df


def fmt_num(valor, decimales: int = 2) -> str:
    """Formato argentino: 1.234.567,89"""
    if valor is None or pd.isna(valor):
        return "-"
    texto = f"{valor:,.{decimales}f}"
    return texto.replace(",", "X").replace(".", ",").replace("X", ".")


def fmt_pct(valor) -> str:
    if valor is None or pd.isna(valor):
        return "-"
    return f"{valor * 100:+.2f}%".replace(".", ",")


def fmt_grande(valor) -> str:
    if valor is None or pd.isna(valor):
        return "-"
    for limite, sufijo in ((1e12, " B"), (1e9, " MM"), (1e6, " M")):
        if abs(valor) >= limite:
            return fmt_num(valor / limite) + sufijo
    return fmt_num(valor, 0)


def estilo(fig, alto: int = 520):
    fig.update_layout(
        template="plotly_dark",
        paper_bgcolor=FONDO,
        plot_bgcolor=FONDO,
        height=alto,
        margin=dict(l=10, r=10, t=40, b=10),
        legend=dict(orientation="h", y=1.02, x=0),
        xaxis_rangeslider_visible=False,
    )
    return fig


AVISO = (
    "Datos de Yahoo Finance con demora de 15 a 20 minutos. "
    "Información educativa: no es una recomendación de inversión."
)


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

    st.plotly_chart(grafico, width="stretch")

    st.info("Los valores actuales son datos ficticios de demostración.")

elif pagina == "Mi cartera":

    st.title("Mi cartera")
    st.write("Aquí administraremos nuestras inversiones.")
    st.info("Próximamente: registro de compras, cantidades y rendimientos.")

elif pagina == "Análisis de activos":

    st.title("Análisis de activos")
    st.caption("Cotización, rendimiento y riesgo de acciones y CEDEARs")

    symbol, df = selector_activo("activos")
    info = info_activo(symbol)
    close = df["Close"]

    nombre = info.name or symbol
    detalle = " · ".join(x for x in [symbol, info.exchange, info.currency] if x)
    st.subheader(nombre)
    st.caption(detalle)

    ultimo = close.iloc[-1]
    variacion_dia = close.iloc[-1] / close.iloc[-2] - 1 if len(close) > 1 else None

    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Último precio", fmt_num(ultimo), fmt_pct(variacion_dia), help=f"Cierre del {df.index[-1]:%d/%m/%Y}")
    c2.metric("Rendimiento del período", fmt_pct(ind.period_return(close)))
    c3.metric("Volatilidad anual", fmt_pct(ind.annualized_volatility(close)).lstrip("+"))
    c4.metric("Caída máxima", fmt_pct(ind.max_drawdown(close)), help="Mayor caída desde un máximo dentro del período")

    c5, c6, c7, c8 = st.columns(4)
    c5.metric("Máximo del período", fmt_num(df["High"].max()))
    c6.metric("Mínimo del período", fmt_num(df["Low"].min()))
    c7.metric("Capitalización", fmt_grande(info.market_cap))
    c8.metric("P/E (últimos 12 meses)", fmt_num(info.trailing_pe))

    fig = make_subplots(rows=2, cols=1, shared_xaxes=True, row_heights=[0.75, 0.25], vertical_spacing=0.03)
    fig.add_trace(
        go.Candlestick(
            x=df.index, open=df["Open"], high=df["High"], low=df["Low"], close=df["Close"], name="Precio"
        ),
        row=1, col=1,
    )
    fig.add_trace(go.Bar(x=df.index, y=df["Volume"], name="Volumen", marker_color="#4C6A8A"), row=2, col=1)
    st.plotly_chart(estilo(fig, 600), width="stretch")

    if info.sector or info.industry:
        st.write(f"**Sector:** {info.sector or '-'} · **Industria:** {info.industry or '-'}")

    with st.expander("Ver datos históricos"):
        tabla = df.sort_index(ascending=False).copy()
        tabla.index = tabla.index.strftime("%d/%m/%Y")
        tabla.columns = ["Apertura", "Máximo", "Mínimo", "Cierre", "Volumen"]
        st.dataframe(tabla, width="stretch")
        st.download_button(
            "Descargar CSV",
            tabla.to_csv().encode("utf-8"),
            file_name=f"{symbol}_historico.csv",
            mime="text/csv",
        )

    st.caption(AVISO)

elif pagina == "Análisis técnico":

    st.title("Análisis técnico")
    st.caption("Medias móviles y RSI sobre precios reales")

    symbol, df = selector_activo("tecnico")
    close = df["Close"]

    with st.expander("Parámetros", expanded=False):
        p1, p2, p3, p4 = st.columns(4)
        tipo_media = p1.radio("Tipo de media", ["Simple (SMA)", "Exponencial (EMA)"])
        rapida = p2.number_input("Media rápida", 5, 100, 20)
        lenta = p3.number_input("Media lenta", 10, 250, 50)
        rsi_n = p4.number_input("Períodos RSI", 5, 50, 14)

    media = ind.sma if tipo_media.startswith("Simple") else ind.ema
    abreviatura = "SMA" if tipo_media.startswith("Simple") else "EMA"
    m_rapida = media(close, int(rapida))
    m_lenta = media(close, int(lenta))
    rsi_serie = ind.rsi(close, int(rsi_n))

    if m_lenta.dropna().empty:
        st.warning(
            f"El período elegido tiene {len(close)} ruedas: no alcanza para la media de {lenta}. "
            "Elegí un período más largo o una media más corta."
        )

    fig = make_subplots(rows=2, cols=1, shared_xaxes=True, row_heights=[0.7, 0.3], vertical_spacing=0.04)
    fig.add_trace(go.Scatter(x=df.index, y=close, name="Cierre", line=dict(color="#E8EDF5", width=1.5)), row=1, col=1)
    fig.add_trace(go.Scatter(x=df.index, y=m_rapida, name=f"{abreviatura} {rapida}", line=dict(color="#3FA7F5")), row=1, col=1)
    fig.add_trace(go.Scatter(x=df.index, y=m_lenta, name=f"{abreviatura} {lenta}", line=dict(color="#F5A623")), row=1, col=1)

    cruces = ind.crossovers(m_rapida, m_lenta)
    alcistas = cruces[cruces == 1].index
    bajistas = cruces[cruces == -1].index
    fig.add_trace(go.Scatter(x=alcistas, y=close[alcistas], mode="markers", name="Cruce alcista",
                             marker=dict(symbol="triangle-up", size=12, color="#2ECC71")), row=1, col=1)
    fig.add_trace(go.Scatter(x=bajistas, y=close[bajistas], mode="markers", name="Cruce bajista",
                             marker=dict(symbol="triangle-down", size=12, color="#E74C3C")), row=1, col=1)

    fig.add_trace(go.Scatter(x=df.index, y=rsi_serie, name=f"RSI {rsi_n}", line=dict(color="#B07CF5")), row=2, col=1)
    for nivel, color in ((70, "#E74C3C"), (30, "#2ECC71")):
        fig.add_hline(y=nivel, line_dash="dash", line_color=color, row=2, col=1)
    fig.update_yaxes(range=[0, 100], row=2, col=1)
    st.plotly_chart(estilo(fig, 650), width="stretch")

    st.subheader("Lectura actual")
    ultimo = close.iloc[-1]
    rsi_actual = rsi_serie.iloc[-1]
    c1, c2, c3 = st.columns(3)

    def vs_media(valor_media):
        if pd.isna(valor_media):
            return "-", None
        return fmt_num(valor_media), fmt_pct(ultimo / valor_media - 1)

    v, d = vs_media(m_rapida.iloc[-1])
    c1.metric(f"{abreviatura} {rapida}", v, d, help="La variación es la distancia del precio a la media")
    v, d = vs_media(m_lenta.iloc[-1])
    c2.metric(f"{abreviatura} {lenta}", v, d, help="La variación es la distancia del precio a la media")
    c3.metric(f"RSI {rsi_n} · {ind.rsi_zone(rsi_actual)}", fmt_num(rsi_actual, 1))

    lecturas = []
    if not pd.isna(m_lenta.iloc[-1]):
        if m_rapida.iloc[-1] > m_lenta.iloc[-1]:
            lecturas.append(f"La media de {rapida} está **por encima** de la de {lenta}: tendencia de corto plazo alcista.")
        else:
            lecturas.append(f"La media de {rapida} está **por debajo** de la de {lenta}: tendencia de corto plazo bajista.")
    ultimos_cruces = cruces[cruces != 0]
    if not ultimos_cruces.empty:
        fecha = ultimos_cruces.index[-1]
        tipo = "alcista" if ultimos_cruces.iloc[-1] == 1 else "bajista"
        lecturas.append(f"Último cruce **{tipo}** el {fecha:%d/%m/%Y}.")
    zona = ind.rsi_zone(rsi_actual)
    if zona == "sobrecompra":
        lecturas.append("El RSI está en zona de **sobrecompra** (70 o más).")
    elif zona == "sobreventa":
        lecturas.append("El RSI está en zona de **sobreventa** (30 o menos).")
    elif zona == "neutral":
        lecturas.append("El RSI está en zona **neutral** (entre 30 y 70).")
    for linea in lecturas:
        st.markdown(f"- {linea}")

    st.caption(AVISO)

elif pagina == "Reportes":

    st.title("Reportes")
    st.write("Informes y exportación de información financiera.")
    st.info("Próximamente: generación de reportes y archivos Excel.")

st.sidebar.divider()
st.sidebar.caption("ATLAS FINANCE © 2026")
