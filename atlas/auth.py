"""Login de ATLAS FINANCE con el login nativo de Streamlit (OpenID Connect).

Con ``[auth]`` en los secrets, los usuarios entran con su cuenta de Google y la
app usa el identificador estable de esa cuenta (``sub``) para separar carteras.

Sin ``[auth]``, la app no deja entrar a nadie, salvo que se defina la variable
de entorno ``ATLAS_MODO_LOCAL=1``: eso crea un único usuario de prueba y sirve
solo para desarrollar en la propia computadora.
"""

from __future__ import annotations

import os
from dataclasses import dataclass

import streamlit as st

PROVEEDOR = "google"


@dataclass(frozen=True)
class Usuario:
    id: str
    nombre: str
    email: str


def _hay_login_configurado() -> bool:
    try:
        return "auth" in st.secrets
    except Exception:  # sin archivo de secrets
        return False


def _pantalla_bienvenida() -> None:
    st.title("ATLAS FINANCE")
    st.subheader("Tu cartera de inversiones, en un solo lugar")
    st.write(
        "Registrá tus compras y ventas de acciones, CEDEARs, bonos y más, "
        "y seguí cuánto invertiste en cada activo. Tus datos son privados: "
        "solo vos podés verlos."
    )
    if st.button("Ingresar con Google", type="primary"):
        st.login(PROVEEDOR)


def requerir_usuario() -> Usuario:
    """Devuelve el usuario logueado o frena la página mostrando el login."""
    if _hay_login_configurado():
        if not st.user.get("is_logged_in", False):
            _pantalla_bienvenida()
            st.stop()
        uid = st.user.get("sub") or st.user.get("email")
        if not uid:
            st.error("El proveedor de login no devolvió un identificador de usuario.")
            st.stop()
        return Usuario(
            id=f"{PROVEEDOR}:{uid}",
            nombre=st.user.get("name") or st.user.get("email") or "Usuario",
            email=st.user.get("email") or "",
        )

    if os.environ.get("ATLAS_MODO_LOCAL") == "1":
        return Usuario(id="local:dev", nombre="Usuario local", email="")

    st.error(
        "El login no está configurado. Agregá la sección `[auth]` en los secrets "
        "(ver README) o, para probar en tu computadora, ejecutá con "
        "`ATLAS_MODO_LOCAL=1`."
    )
    st.stop()


def boton_salir() -> None:
    if _hay_login_configurado() and st.user.get("is_logged_in", False):
        if st.sidebar.button("Cerrar sesión"):
            st.logout()
