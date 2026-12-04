import datetime as dt

import pytest

from atlas import db


@pytest.fixture
def engine():
    return db.crear_engine("sqlite:///:memory:")


def _compra(engine, user, ticker="GGAL", cantidad=10, precio=100.0, op="Compra"):
    db.agregar_operacion(
        engine, user, fecha=dt.date(2026, 1, 1), ticker=ticker,
        tipo_activo="Acción", operacion=op, cantidad=cantidad, precio=precio,
    )


def test_cada_usuario_ve_solo_lo_suyo(engine):
    _compra(engine, "google:ana", "GGAL")
    _compra(engine, "google:beto", "AAPL")

    ana = db.listar_operaciones(engine, "google:ana")
    beto = db.listar_operaciones(engine, "google:beto")

    assert list(ana["ticker"]) == ["GGAL"]
    assert list(beto["ticker"]) == ["AAPL"]
    assert db.listar_operaciones(engine, "google:otro").empty


def test_no_se_puede_borrar_operacion_ajena(engine):
    _compra(engine, "google:ana")
    op_id = int(db.listar_operaciones(engine, "google:ana")["id"].iloc[0])

    assert db.borrar_operacion(engine, "google:beto", op_id) is False
    assert len(db.listar_operaciones(engine, "google:ana")) == 1
    assert db.borrar_operacion(engine, "google:ana", op_id) is True
    assert db.listar_operaciones(engine, "google:ana").empty


def test_ticker_se_normaliza(engine):
    _compra(engine, "u", ticker="  ggal ")
    assert db.listar_operaciones(engine, "u")["ticker"].iloc[0] == "GGAL"


@pytest.mark.parametrize("kwargs", [
    {"ticker": ""}, {"cantidad": 0}, {"precio": -1}, {"op": "Regalo"},
])
def test_valida_datos(engine, kwargs):
    with pytest.raises(ValueError):
        _compra(engine, "u", **kwargs)


def test_posiciones_costo_promedio(engine):
    _compra(engine, "u", cantidad=10, precio=100)
    _compra(engine, "u", cantidad=10, precio=200)
    _compra(engine, "u", cantidad=5, precio=999, op="Venta")

    pos = db.posiciones(db.listar_operaciones(engine, "u"))
    fila = pos.iloc[0]
    assert fila["cantidad"] == pytest.approx(15)
    assert fila["precio_promedio"] == pytest.approx(150)
    assert fila["invertido"] == pytest.approx(2250)


def test_posicion_cerrada_no_aparece(engine):
    _compra(engine, "u", cantidad=10)
    _compra(engine, "u", cantidad=10, op="Venta")
    assert db.posiciones(db.listar_operaciones(engine, "u")).empty
