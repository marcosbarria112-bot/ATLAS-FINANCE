"""Cálculos de la cartera a partir de las compras guardadas. Sin Streamlit, para poder testearlo."""

import pandas as pd

COLUMNAS_POSICIONES = [
    "Activo", "Cantidad", "Precio promedio", "Capital invertido",
    "Precio actual", "Valor actual", "Resultado", "Rendimiento %",
]


def posiciones(compras: list[dict], precios: dict[str, float]) -> pd.DataFrame:
    """Una fila por activo: cantidad total, costo promedio, valor y rendimiento.

    Si no hay precio actual cargado para un activo, se usa el precio de su última
    compra (SUPUESTO: así el activo no "desaparece" del valor de la cartera).
    """
    if not compras:
        return pd.DataFrame(columns=COLUMNAS_POSICIONES)

    df = pd.DataFrame(compras)
    df["costo"] = df["cantidad"] * df["precio"]
    df = df.sort_values(["fecha", "id"])

    agrupado = df.groupby("activo").agg(
        cantidad=("cantidad", "sum"),
        invertido=("costo", "sum"),
        ultimo_precio=("precio", "last"),
    ).reset_index()

    agrupado["precio_actual"] = agrupado.apply(
        lambda f: precios.get(f["activo"], f["ultimo_precio"]), axis=1
    )
    agrupado["valor"] = agrupado["cantidad"] * agrupado["precio_actual"]
    agrupado["resultado"] = agrupado["valor"] - agrupado["invertido"]
    agrupado["rendimiento"] = agrupado["resultado"] / agrupado["invertido"] * 100
    agrupado["precio_promedio"] = agrupado["invertido"] / agrupado["cantidad"]

    salida = agrupado[[
        "activo", "cantidad", "precio_promedio", "invertido",
        "precio_actual", "valor", "resultado", "rendimiento",
    ]]
    salida.columns = COLUMNAS_POSICIONES
    return salida.sort_values("Valor actual", ascending=False).reset_index(drop=True)


def resumen(pos: pd.DataFrame) -> dict:
    invertido = float(pos["Capital invertido"].sum()) if len(pos) else 0.0
    valor = float(pos["Valor actual"].sum()) if len(pos) else 0.0
    resultado = valor - invertido
    return {
        "invertido": invertido,
        "valor": valor,
        "resultado": resultado,
        "rendimiento": (resultado / invertido * 100) if invertido else 0.0,
        "activos": int(len(pos)),
    }


def capital_acumulado(compras: list[dict]) -> pd.DataFrame:
    """Capital invertido acumulado por fecha de compra (sin precios históricos todavía)."""
    if not compras:
        return pd.DataFrame(columns=["Fecha", "Capital invertido"])
    df = pd.DataFrame(compras)
    df["costo"] = df["cantidad"] * df["precio"]
    df["fecha"] = pd.to_datetime(df["fecha"])
    serie = df.groupby("fecha")["costo"].sum().sort_index().cumsum()
    return serie.reset_index().rename(columns={"fecha": "Fecha", "costo": "Capital invertido"})


def formato_pesos(valor: float) -> str:
    """$ 1.234.567 (separador de miles con punto, estilo argentino)."""
    signo = "-" if valor < 0 else ""
    return f"{signo}$ {abs(valor):,.0f}".replace(",", ".")
