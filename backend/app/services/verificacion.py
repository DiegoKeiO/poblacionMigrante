import hashlib
import hmac
import uuid
from datetime import datetime, timezone

from app.core.config import settings


def _mensaje(prediccion_id: uuid.UUID, fecha: datetime, clase: str) -> bytes:
    f = fecha.astimezone(timezone.utc).replace(microsecond=0).isoformat()
    return f"{prediccion_id}|{f}|{clase}".encode()


def generar_codigo(prediccion_id: uuid.UUID, fecha: datetime, clase: str) -> str:
    mac = hmac.new(settings.SECRET_KEY.encode(), _mensaje(prediccion_id, fecha, clase), hashlib.sha256)
    h = mac.hexdigest()[:12].upper()
    return f"{h[:4]}-{h[4:8]}-{h[8:]}"


def es_valido(codigo: str, prediccion_id: uuid.UUID, fecha: datetime, clase: str) -> bool:
    esperado = generar_codigo(prediccion_id, fecha, clase)
    return hmac.compare_digest(esperado, codigo.strip().upper())