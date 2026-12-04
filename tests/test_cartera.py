import sys
from datetime import date
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import cartera  # noqa: E402
import db  # noqa: E402


@pytest.fixture
def ruta(tmp_path):
    return str(tmp_path / "test.db")


def test_guardar_y_listar_compras(ruta):
    db.agregar_compra(" ggal ", 10, 100, date(2026, 1, 5), path=ruta)
    db.agregar_compra("AAPL", 2, 50, date(2026, 2, 1), path=ruta)
    compras = db.listar_compras(path=ruta)
    assert [c["activo"] for c in compras] == ["GGAL", "AAPL"]


def test_rechaza_valores_invalidos(ruta):
    with pytest.raises(ValueError):
        db.agregar_compra("GGAL", 0, 100, date(2026, 1, 1), path=ruta)
    with pytest.raises(ValueError):
        db.agregar_compra("", 1, 100, date(2026, 1, 1), path=ruta)


def test_borrar_compra(ruta):
    cid = db.agregar_compra("GGAL", 1, 100, date(2026, 1, 1), path=ruta)
    db.borrar_compra(cid, path=ruta)
    assert db.listar_compras(path=ruta) == []


def test_posiciones_y_resumen(ruta):
    db.agregar_compra("GGAL", 10, 100, date(2026, 1, 1), path=ruta)
    db.agregar_compra("GGAL", 10, 200, date(2026, 2, 1), path=ruta)
    db.agregar_compra("AAPL", 5, 40, date(2026, 3, 1), path=ruta)
    db.guardar_precio("ggal", 180, path=ruta)

    pos = cartera.posiciones(db.listar_compras(path=ruta), db.listar_precios(path=ruta))
    ggal = pos.set_index("Activo").loc["GGAL"]
    assert ggal["Cantidad"] == 20
    assert ggal["Precio promedio"] == 150
    assert ggal["Valor actual"] == 3600
    assert ggal["Resultado"] == 600
    # AAPL sin precio cargado: usa el de la última compra
    assert pos.set_index("Activo").loc["AAPL", "Valor actual"] == 200

    res = cartera.resumen(pos)
    assert res["invertido"] == 3200
    assert res["valor"] == 3800
    assert res["rendimiento"] == pytest.approx(18.75)


def test_capital_acumulado():
    compras = [
        {"id": 1, "activo": "A", "cantidad": 1, "precio": 100, "fecha": "2026-01-01"},
        {"id": 2, "activo": "B", "cantidad": 2, "precio": 50, "fecha": "2026-02-01"},
    ]
    serie = cartera.capital_acumulado(compras)
    assert serie["Capital invertido"].tolist() == [100, 200]


def test_cartera_vacia():
    pos = cartera.posiciones([], {})
    assert cartera.resumen(pos)["activos"] == 0
    assert cartera.formato_pesos(-1234567) == "-$ 1.234.567"
