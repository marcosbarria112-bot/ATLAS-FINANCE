"""Prueba de humo de la app con datos simulados (sin red)."""
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
import streamlit as st
from streamlit.testing.v1 import AppTest

import atlas.market_data as md

APP = str(Path(__file__).resolve().parent.parent / "app.py")


def datos_falsos(symbol, period="1y", interval="1d"):
    n = 260
    rng = np.random.default_rng(0)
    close = 100 * np.exp(np.cumsum(rng.normal(0, 0.02, n)))
    idx = pd.bdate_range(end="2026-12-01", periods=n)
    return pd.DataFrame(
        {"Open": close, "High": close * 1.01, "Low": close * 0.99, "Close": close, "Volume": 1000},
        index=idx,
    )


@pytest.fixture(autouse=True)
def sin_red(monkeypatch):
    st.cache_data.clear()
    monkeypatch.setattr(md, "get_history", datos_falsos)
    monkeypatch.setattr(md, "get_info", lambda s: md.AssetInfo(symbol=s, name="Empresa de prueba", currency="USD"))


@pytest.mark.parametrize("pagina", ["Dashboard", "Análisis de activos", "Análisis técnico"])
def test_paginas_cargan(pagina):
    at = AppTest.from_file(APP, default_timeout=30).run()
    at.sidebar.radio[0].set_value(pagina).run()
    assert not at.exception
    assert not at.error


def test_simbolo_invalido_muestra_error(monkeypatch):
    def falla(*a, **k):
        raise md.MarketDataError("No hay datos para XXXX.")
    monkeypatch.setattr(md, "get_history", falla)
    at = AppTest.from_file(APP, default_timeout=30).run()
    at.sidebar.radio[0].set_value("Análisis técnico").run()
    assert not at.exception
    assert at.error and "No hay datos" in at.error[0].value
