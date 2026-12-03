import os

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "clave-solo-para-pruebas"
os.environ["FRONTEND_URL"] = "http://frontend.test"
os.environ["VERIFICACION_KEY"] = ""

from collections.abc import Callable, Iterator
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


from app.core.deps import get_db
from app.core.security import hash_password
from app.db.base import Base
from app.main import app
from app.models import Institucion, PerfilMigrante, Prediccion, Usuario, VersionModelo

CLAVE = "Clave12345"
DATOS_PERFIL = {
    "sexo": "2", "edad": 31, "estado_civil": "1", "nacionalidad": "2",
    "nivel_educ_venezuela": "8.0", "nivel_educ_peru": "13.0",
    "obtuvo_titulo": "1", "homologo_titulo_peru": "2",
    "tipo_permiso_migratorio": "1", "tiempo_residencia_anios": 2.5,
}


@pytest.fixture
def sesion_factory() -> Iterator[sessionmaker]:
    """Base de datos nueva y vacía para cada prueba (aislamiento total)."""
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    yield sessionmaker(bind=engine, autoflush=False)
    engine.dispose()


@pytest.fixture
def db(sesion_factory) -> Iterator[Session]:
    s = sesion_factory()
    yield s
    s.close()


@pytest.fixture
def client(sesion_factory) -> Iterator[TestClient]:
    """Cliente HTTP contra la app real (rutas, validaciones y manejo de errores reales)."""
    def _get_db():
        s = sesion_factory()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = _get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def crear_institucion(db) -> Callable[..., Institucion]:
    def _crear(nombre: str = "ONG Uno", siglas: str | None = "O1") -> Institucion:
        i = Institucion(nombre=nombre, siglas=siglas)
        db.add(i)
        db.commit()
        return i
    return _crear


@pytest.fixture
def crear_usuario(db) -> Callable[..., Usuario]:
    def _crear(institucion: Institucion, correo: str, rol: str = "trabajador", activo: bool = True) -> Usuario:
        u = Usuario(institucion_id=institucion.id, nombre_completo=correo.split("@")[0].title(), correo=correo,
                    password_hash=hash_password(CLAVE), rol=rol, activo=activo)
        db.add(u)
        db.commit()
        return u
    return _crear


@pytest.fixture
def crear_prediccion(db) -> Callable[..., Prediccion]:
    """Crea (si hace falta) versión de modelo y perfil, y registra una predicción."""
    def _crear(usuario: Usuario, codigo_perfil: str = "MIG-C60813EE", fecha: datetime | None = None,
               clase: str = "Empleado_Informal") -> Prediccion:
        version = db.query(VersionModelo).filter_by(codigo_version="v1").one_or_none()
        if version is None:
            version = VersionModelo(codigo_version="v1", archivo_etapa1_cbm="e1.cbm", archivo_etapa2_cbm="e2.cbm")
            db.add(version)
        perfil = db.query(PerfilMigrante).filter_by(codigo_identificador=codigo_perfil).one_or_none()
        if perfil is None:
            perfil = PerfilMigrante(institucion_id=usuario.institucion_id, usuario_registro_id=usuario.id,
                                    codigo_identificador=codigo_perfil, estado_formulario="completo",
                                    consentimiento_datos=True, datos_formulario=DATOS_PERFIL,
                                    sexo="2", edad=31, nacionalidad="2")
            db.add(perfil)
        db.flush()
        p = Prediccion(
            perfil_id=perfil.id, usuario_ejecutor_id=usuario.id, version_modelo_id=version.id,
            inputs_snapshot=DATOS_PERFIL, clase_predicha=clase, clase_etapa2="Empleado_Informal",
            prob_formal=0.1, prob_informal=0.7, prob_desempleado=0.2,
            nivel_riesgo_desempleo="Bajo", nivel_prob_formalidad="Bajo",
            valores_shap={"etapa": "E2", "sentido": "SHAP > 0 empuja hacia Empleado_Informal", "factores": []},
            fecha_prediccion=fecha or datetime(2026, 11, 28, 15, 0, tzinfo=timezone.utc),
        )
        db.add(p)
        db.commit()
        return p
    return _crear


def login(client: TestClient, correo: str, password: str = CLAVE):
    return client.post("/api/v1/auth/login", data={"username": correo, "password": password})


def token(client: TestClient, correo: str, password: str = CLAVE) -> dict:
    r = login(client, correo, password)
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def token_de_url(url: str) -> str:
    return url.rsplit("/", 1)[1]