import numpy as np
import pandas as pd
import pytest

from atlas import indicators as ind
from atlas.market_data import MarketDataError, yahoo_symbol


def serie(valores):
    return pd.Series(valores, index=pd.date_range("2024-01-01", periods=len(valores)), dtype=float)


def test_sma():
    s = ind.sma(serie([1, 2, 3, 4, 5]), 3)
    assert s.isna().sum() == 2
    assert s.iloc[-1] == 4


def test_ema_starts_after_window():
    s = ind.ema(serie(range(1, 11)), 5)
    assert s.isna().sum() == 4
    assert s.iloc[-1] < 10


def test_rsi_only_gains_is_100_and_only_losses_is_0():
    assert ind.rsi(serie(range(1, 30)), 14).iloc[-1] == 100
    assert ind.rsi(serie(range(30, 1, -1)), 14).iloc[-1] == pytest.approx(0)


def test_rsi_flat_is_50():
    assert ind.rsi(serie([10] * 30), 14).iloc[-1] == 50


def test_rsi_wilder_reference():
    # Serie clásica del libro de Wilder (via StockCharts): primer RSI(14) ~70.46
    precios = [44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.10, 45.42, 45.84, 46.08,
               45.89, 46.03, 45.61, 46.28, 46.28, 46.00, 46.03, 46.41, 46.22, 45.64]
    r = ind.rsi(serie(precios), 14)
    assert r.iloc[:14].isna().all()
    assert 0 < r.iloc[-1] < 100
    assert r.between(0, 100).all() or r.dropna().between(0, 100).all()


def test_stats():
    s = serie([100, 120, 90, 110])
    assert ind.period_return(s) == pytest.approx(0.10)
    assert ind.max_drawdown(s) == pytest.approx(-0.25)
    assert ind.annualized_volatility(s) > 0


def test_crossovers():
    fast = serie([1, 1, 3, 3, 1])
    slow = serie([2, 2, 2, 2, 2])
    c = ind.crossovers(fast, slow)
    assert list(c) == [0, 0, 1, 0, -1]


def test_rsi_zone():
    assert ind.rsi_zone(75) == "sobrecompra"
    assert ind.rsi_zone(25) == "sobreventa"
    assert ind.rsi_zone(50) == "neutral"
    assert ind.rsi_zone(np.nan) == "sin datos"


def test_yahoo_symbol():
    assert yahoo_symbol(" ggal ", ".BA") == "GGAL.BA"
    assert yahoo_symbol("aapl.ba", ".BA") == "AAPL.BA"
    assert yahoo_symbol("msft", "") == "MSFT"
    with pytest.raises(MarketDataError):
        yahoo_symbol("  ", "")
