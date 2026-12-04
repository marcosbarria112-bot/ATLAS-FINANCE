"""Indicadores técnicos y estadísticas de precios.

Funciones puras sobre pandas, sin dependencias de red, para poder testearlas.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

TRADING_DAYS = 252


def sma(close: pd.Series, window: int) -> pd.Series:
    """Media móvil simple."""
    return close.rolling(window=window, min_periods=window).mean()


def ema(close: pd.Series, window: int) -> pd.Series:
    """Media móvil exponencial."""
    return close.ewm(span=window, adjust=False, min_periods=window).mean()


def rsi(close: pd.Series, window: int = 14) -> pd.Series:
    """RSI con el suavizado de Wilder (el que usan la mayoría de las plataformas)."""
    delta = close.diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)
    avg_gain = gain.ewm(alpha=1 / window, adjust=False, min_periods=window).mean()
    avg_loss = loss.ewm(alpha=1 / window, adjust=False, min_periods=window).mean()
    rs = avg_gain / avg_loss
    out = 100 - (100 / (1 + rs))
    # Sin pérdidas en la ventana: RSI = 100. Sin movimiento: 50.
    out = out.where(avg_loss != 0, 100.0)
    out = out.where(~((avg_gain == 0) & (avg_loss == 0)), 50.0)
    out[avg_gain.isna()] = np.nan
    return out


def period_return(close: pd.Series) -> float:
    """Rendimiento total del período, en fracción (0.1 = +10%)."""
    close = close.dropna()
    if len(close) < 2:
        return float("nan")
    return float(close.iloc[-1] / close.iloc[0] - 1)


def annualized_volatility(close: pd.Series, periods_per_year: int = TRADING_DAYS) -> float:
    """Desvío estándar anualizado de los rendimientos diarios."""
    returns = close.pct_change().dropna()
    if len(returns) < 2:
        return float("nan")
    return float(returns.std() * np.sqrt(periods_per_year))


def max_drawdown(close: pd.Series) -> float:
    """Mayor caída desde un máximo previo, en fracción negativa (-0.25 = -25%)."""
    close = close.dropna()
    if close.empty:
        return float("nan")
    drawdown = close / close.cummax() - 1
    return float(drawdown.min())


def crossovers(fast: pd.Series, slow: pd.Series) -> pd.Series:
    """+1 donde la rápida cruza por encima de la lenta, -1 por debajo, 0 si no hay cruce."""
    above = (fast > slow).astype("float")
    above[fast.isna() | slow.isna()] = np.nan
    change = above.diff()
    return change.fillna(0).astype(int)


def rsi_zone(value: float, low: float = 30, high: float = 70) -> str:
    if value is None or np.isnan(value):
        return "sin datos"
    if value >= high:
        return "sobrecompra"
    if value <= low:
        return "sobreventa"
    return "neutral"
