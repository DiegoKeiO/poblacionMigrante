import hashlib
import hmac
import re
import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.perfil_migrante import PerfilMigrante
from app.models.prediccion import Prediccion
from app.services.prediccion_service import CLASES_LEGIBLES


def _clave() -> bytes:
    return (settings.VERIFICACION_KEY or settings.SECRET_KEY).encode()


def _mensaje(prediccion_id: uuid.UUID, fecha: datetime, clase: str) -> bytes:
    f = fecha.astimezone(timezone.utc).replace(microsecond=0).isoformat()
    return f"{prediccion_id}|{f}|{clase}".encode()


def generar_codigo(prediccion_id: uuid.UUID, fecha: datetime, clase: str) -> str:
    h = hmac.new(_clave(), _mensaje(prediccion_id, fecha, clase), hashlib.sha256).hexdigest()[:12].upper()
    return f"{h[:4]}-{h[4:8]}-{h[8:]}"


def normalizar_codigo(codigo: str) -> str:
    """Acepta 'abcd1234ef56', 'ABCD-1234-EF56' o con espacios → 'ABCD-1234-EF56'."""
    c = re.sub(r"[^0-9A-Za-z]", "", codigo or "").upper()
    return f"{c[:4]}-{c[4:8]}-{c[8:12]}" if len(c) == 12 else c


def es_valido(codigo: str, prediccion_id: uuid.UUID, fecha: datetime, clase: str) -> bool:
    esperado = generar_codigo(prediccion_id, fecha, clase)
    return hmac.compare_digest(esperado, normalizar_codigo(codigo))


def _respuesta(db: Session, p: Prediccion) -> dict:
    posterior = db.scalar(
        select(Prediccion.id).where(Prediccion.perfil_id == p.perfil_id, Prediccion.fecha_prediccion > p.fecha_prediccion).limit(1)
    )
    return {
        "valido": True,
        "fecha": p.fecha_prediccion,
        "resultado": CLASES_LEGIBLES.get(p.clase_predicha, p.clase_predicha),
        "codigo_perfil": p.perfil.codigo_identificador,
        "version_modelo": p.version_modelo.codigo_version,
        "institucion": p.perfil.institucion.nombre,
        "hay_evaluacion_posterior": posterior is not None,
    }


def por_enlace(db: Session, prediccion_id: uuid.UUID, codigo: str) -> dict:
    """Verificación desde el QR (id de la predicción + código)."""
    p = db.get(Prediccion, prediccion_id)
    if p is None or not es_valido(codigo, p.id, p.fecha_prediccion, p.clase_predicha):
        return {"valido": False}
    return _respuesta(db, p)


def por_codigos(db: Session, codigo_perfil: str, codigo: str) -> dict:
    """Verificación manual con los dos códigos impresos en el informe."""
    perfil = (codigo_perfil or "").strip().upper()
    if not perfil or len(normalizar_codigo(codigo)) != 14:
        return {"valido": False}
    candidatas = db.scalars(
        select(Prediccion).join(PerfilMigrante, Prediccion.perfil_id == PerfilMigrante.id)
        .where(PerfilMigrante.codigo_identificador == perfil)
    ).all()
    for p in candidatas:
        if es_valido(codigo, p.id, p.fecha_prediccion, p.clase_predicha):
            return _respuesta(db, p)
    return {"valido": False}