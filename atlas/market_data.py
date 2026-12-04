"""Fuente de cotizaciones.

Usa yfinance (datos de Yahoo Finance). Los precios tienen demora
(normalmente 15-20 minutos) y no es una API oficial: sirve para la
versión educativa, pero para un lanzamiento comercial conviene un
proveedor con licencia.
"""
from __future__ import annotations

from dataclasses import dataclass

import pandas as pd

MERCADOS = {
    "EE.UU. (NYSE / NASDAQ)": "",
    "Argentina - BYMA (CEDEARs y acciones locales)": ".BA",
}

PERIODOS = {
    "1 mes": "1mo",
    "3 meses": "3mo",
    "6 meses": "6mo",
    "1 año": "1y",
    "2 años": "2y",
    "5 años": "5y",
}

# Sugerencias para el selector. Los CEDEARs cotizan en BYMA con el mismo
# símbolo que en EE.UU. (en Yahoo llevan el sufijo .BA).
SUGERIDOS = {
    "": ["AAPL", "MSFT", "GOOGL", "AMZN", "NVDA", "TSLA", "KO", "MELI", "YPF", "GGAL"],
    ".BA": ["GGAL", "YPF", "PAMP", "BMA", "TXAR", "ALUA", "AAPL", "MELI", "KO", "SPY"],
}


class MarketDataError(Exception):
    """No se pudieron obtener datos para el símbolo pedido."""


@dataclass
class AssetInfo:
    symbol: str
    name: str | None = None
    currency: str | None = None
    exchange: str | None = None
    sector: str | None = None
    industry: str | None = None
    market_cap: float | None = None
    trailing_pe: float | None = None
    fifty_two_week_high: float | None = None
    fifty_two_week_low: float | None = None


def yahoo_symbol(ticker: str, sufijo: str) -> str:
    """Normaliza lo que escribe el usuario al símbolo de Yahoo."""
    ticker = ticker.strip().upper()
    if not ticker:
        raise MarketDataError("Ingresá un símbolo.")
    if sufijo and not ticker.endswith(sufijo):
        ticker += sufijo
    return ticker


def get_history(symbol: str, period: str = "1y", interval: str = "1d") -> pd.DataFrame:
    """Devuelve OHLCV con índice de fechas. Lanza MarketDataError si no hay datos."""
    import yfinance as yf

    try:
        df = yf.Ticker(symbol).history(period=period, interval=interval, auto_adjust=True)
    except Exception as exc:  # errores de red, símbolo inválido, etc.
        raise MarketDataError(f"No se pudo consultar {symbol}: {exc}") from exc

    if df is None or df.empty:
        raise MarketDataError(
            f"No hay datos para {symbol}. Revisá el símbolo y el mercado elegido."
        )
    df = df[["Open", "High", "Low", "Close", "Volume"]].dropna(subset=["Close"])
    if getattr(df.index, "tz", None) is not None:
        df.index = df.index.tz_localize(None)
    return df


def get_info(symbol: str) -> AssetInfo:
    """Datos descriptivos. Si Yahoo no responde devuelve lo que haya, sin fallar."""
    import yfinance as yf

    try:
        raw = yf.Ticker(symbol).info or {}
    except Exception:
        raw = {}
    return AssetInfo(
        symbol=symbol,
        name=raw.get("longName") or raw.get("shortName"),
        currency=raw.get("currency"),
        exchange=raw.get("fullExchangeName") or raw.get("exchange"),
        sector=raw.get("sector"),
        industry=raw.get("industry"),
        market_cap=raw.get("marketCap"),
        trailing_pe=raw.get("trailingPE"),
        fifty_two_week_high=raw.get("fiftyTwoWeekHigh"),
        fifty_two_week_low=raw.get("fiftyTwoWeekLow"),
    )
