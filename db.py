"""Persistencia de la cartera en SQLite.

Tablas:
- compras: cada operación de compra que carga el usuario.
- precios: último precio conocido de cada activo (cargado a mano por ahora).
"""

import os
import sqlite3
from contextlib import contextmanager
from datetime import date, datetime

# SUPUESTO: un solo archivo local, junto a la app. Configurable por variable de entorno
# para cuando se despliegue (en Streamlit Cloud el disco no es persistente).
DB_PATH = os.environ.get("ATLAS_DB_PATH", os.path.join(os.path.dirname(__file__), "atlas.db"))

ESQUEMA = """
CREATE TABLE IF NOT EXISTS compras (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    activo    TEXT    NOT NULL,
    cantidad  REAL    NOT NULL CHECK (cantidad > 0),
    precio    REAL    NOT NULL CHECK (precio > 0),
    fecha     TEXT    NOT NULL,
    creado_en TEXT    NOT NULL
);
CREATE TABLE IF NOT EXISTS precios (
    activo         TEXT PRIMARY KEY,
    precio         REAL NOT NULL CHECK (precio > 0),
    actualizado_en TEXT NOT NULL
);
"""


@contextmanager
def conectar(path=None):
    con = sqlite3.connect(path or DB_PATH)
    con.row_factory = sqlite3.Row
    try:
        con.executescript(ESQUEMA)
        yield con
        con.commit()
    finally:
        con.close()


def normalizar_activo(activo: str) -> str:
    return activo.strip().upper()


def agregar_compra(activo: str, cantidad: float, precio: float, fecha: date, path=None) -> int:
    activo = normalizar_activo(activo)
    if not activo:
        raise ValueError("El activo no puede estar vacío.")
    if cantidad <= 0 or precio <= 0:
        raise ValueError("Cantidad y precio deben ser mayores a cero.")
    with conectar(path) as con:
        cur = con.execute(
            "INSERT INTO compras (activo, cantidad, precio, fecha, creado_en) VALUES (?, ?, ?, ?, ?)",
            (activo, float(cantidad), float(precio), fecha.isoformat(), datetime.now().isoformat(timespec="seconds")),
        )
        return cur.lastrowid


def borrar_compra(compra_id: int, path=None) -> None:
    with conectar(path) as con:
        con.execute("DELETE FROM compras WHERE id = ?", (int(compra_id),))


def listar_compras(path=None) -> list[dict]:
    with conectar(path) as con:
        filas = con.execute(
            "SELECT id, activo, cantidad, precio, fecha FROM compras ORDER BY fecha, id"
        ).fetchall()
    return [dict(f) for f in filas]


def guardar_precio(activo: str, precio: float, path=None) -> None:
    activo = normalizar_activo(activo)
    if precio <= 0:
        raise ValueError("El precio debe ser mayor a cero.")
    with conectar(path) as con:
        con.execute(
            "INSERT INTO precios (activo, precio, actualizado_en) VALUES (?, ?, ?) "
            "ON CONFLICT(activo) DO UPDATE SET precio = excluded.precio, actualizado_en = excluded.actualizado_en",
            (activo, float(precio), datetime.now().isoformat(timespec="seconds")),
        )


def listar_precios(path=None) -> dict[str, float]:
    with conectar(path) as con:
        filas = con.execute("SELECT activo, precio FROM precios").fetchall()
    return {f["activo"]: f["precio"] for f in filas}
