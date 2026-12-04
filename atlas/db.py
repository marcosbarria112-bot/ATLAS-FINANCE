"""Acceso a datos de ATLAS FINANCE.

Toda función que lee o modifica operaciones recibe el ``user_id`` del usuario
logueado y filtra por él. Así cada usuario ve y toca solo su propia cartera.
"""

from __future__ import annotations

import datetime as dt
from decimal import Decimal

import pandas as pd
from sqlalchemy import (
    Date,
    DateTime,
    Integer,
    Numeric,
    String,
    create_engine,
    delete,
    func,
    select,
)
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

TIPOS_ACTIVO = ["Acción", "CEDEAR", "Bono", "FCI", "Cripto", "Otro"]
OPERACIONES = ["Compra", "Venta"]


class Base(DeclarativeBase):
    pass


class Operacion(Base):
    """Una compra o venta registrada por un usuario."""

    __tablename__ = "operaciones"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(String(255), index=True)
    fecha: Mapped[dt.date] = mapped_column(Date)
    ticker: Mapped[str] = mapped_column(String(20))
    tipo_activo: Mapped[str] = mapped_column(String(20))
    operacion: Mapped[str] = mapped_column(String(10))
    cantidad: Mapped[Decimal] = mapped_column(Numeric(20, 6))
    precio: Mapped[Decimal] = mapped_column(Numeric(20, 4))
    creado: Mapped[dt.datetime] = mapped_column(DateTime, server_default=func.now())


def crear_engine(url: str) -> Engine:
    """Crea el engine y las tablas si no existen."""
    if url.startswith("postgres://"):
        # Algunos proveedores (Heroku, Supabase viejos) usan este esquema.
        url = url.replace("postgres://", "postgresql+psycopg://", 1)
    elif url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+psycopg://", 1)
    engine = create_engine(url, pool_pre_ping=True)
    Base.metadata.create_all(engine)
    return engine


def agregar_operacion(
    engine: Engine,
    user_id: str,
    *,
    fecha: dt.date,
    ticker: str,
    tipo_activo: str,
    operacion: str,
    cantidad: float,
    precio: float,
) -> None:
    if not user_id:
        raise ValueError("Se necesita un usuario")
    ticker = ticker.strip().upper()
    if not ticker:
        raise ValueError("El ticker no puede estar vacío")
    if operacion not in OPERACIONES:
        raise ValueError(f"Operación inválida: {operacion}")
    if tipo_activo not in TIPOS_ACTIVO:
        raise ValueError(f"Tipo de activo inválido: {tipo_activo}")
    if cantidad <= 0 or precio <= 0:
        raise ValueError("Cantidad y precio deben ser mayores a cero")
    with Session(engine) as s:
        s.add(
            Operacion(
                user_id=user_id,
                fecha=fecha,
                ticker=ticker,
                tipo_activo=tipo_activo,
                operacion=operacion,
                cantidad=Decimal(str(cantidad)),
                precio=Decimal(str(precio)),
            )
        )
        s.commit()


def borrar_operacion(engine: Engine, user_id: str, operacion_id: int) -> bool:
    """Borra una operación solo si pertenece al usuario. Devuelve si borró."""
    with Session(engine) as s:
        res = s.execute(
            delete(Operacion).where(
                Operacion.id == operacion_id, Operacion.user_id == user_id
            )
        )
        s.commit()
        return res.rowcount > 0


def listar_operaciones(engine: Engine, user_id: str) -> pd.DataFrame:
    columnas = ["id", "fecha", "ticker", "tipo_activo", "operacion", "cantidad", "precio"]
    with Session(engine) as s:
        filas = s.execute(
            select(*(getattr(Operacion, c) for c in columnas))
            .where(Operacion.user_id == user_id)
            .order_by(Operacion.fecha.desc(), Operacion.id.desc())
        ).all()
    df = pd.DataFrame(filas, columns=columnas)
    if not df.empty:
        df["cantidad"] = df["cantidad"].astype(float)
        df["precio"] = df["precio"].astype(float)
    df["total"] = df["cantidad"] * df["precio"] if not df.empty else pd.Series(dtype=float)
    return df


def posiciones(operaciones: pd.DataFrame) -> pd.DataFrame:
    """Calcula la tenencia actual por ticker con costo promedio ponderado.

    Las ventas reducen la cantidad al costo promedio vigente (no cambian el
    precio promedio). Se ignoran los tickers con tenencia cero.
    """
    columnas = ["ticker", "tipo_activo", "cantidad", "precio_promedio", "invertido"]
    if operaciones.empty:
        return pd.DataFrame(columns=columnas)

    estado: dict[str, dict] = {}
    for op in operaciones.sort_values(["fecha", "id"]).itertuples():
        e = estado.setdefault(
            op.ticker, {"tipo_activo": op.tipo_activo, "cantidad": 0.0, "costo": 0.0}
        )
        if op.operacion == "Compra":
            e["cantidad"] += op.cantidad
            e["costo"] += op.cantidad * op.precio
        else:
            if e["cantidad"] > 0:
                promedio = e["costo"] / e["cantidad"]
                vendido = min(op.cantidad, e["cantidad"])
                e["cantidad"] -= vendido
                e["costo"] -= vendido * promedio

    filas = [
        {
            "ticker": t,
            "tipo_activo": e["tipo_activo"],
            "cantidad": e["cantidad"],
            "precio_promedio": e["costo"] / e["cantidad"],
            "invertido": e["costo"],
        }
        for t, e in sorted(estado.items())
        if e["cantidad"] > 1e-9
    ]
    return pd.DataFrame(filas, columns=columnas)
