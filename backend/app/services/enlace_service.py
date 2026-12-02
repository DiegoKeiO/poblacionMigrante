import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import AppError
from app.core.security import create_access_token, hash_password
from app.models.usuario import Usuario
from app.repositories import usuario_repo

ENLACE_INVALIDO = "El enlace no es válido o ya venció. Solicite uno nuevo al administrador de su institución."


def ahora() -> datetime:
    return datetime.now(timezone.utc)


def con_zona(dt: datetime | None) -> datetime | None:
    """Algunas BD devuelven fechas sin zona: se asumen en UTC."""
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def huella(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def tipo_de(usuario: Usuario) -> str:
    return "restablecimiento" if usuario.activo else "invitacion"


def enlace_vigente(usuario: Usuario) -> bool:
    exp = con_zona(usuario.token_expiracion)
    return bool(usuario.token_recuperacion and exp and exp > ahora())


def emitir(usuario: Usuario) -> tuple[str, datetime]:
    """Genera un token nuevo (invalida el anterior) y devuelve (url, expiración). No hace commit."""
    token = secrets.token_urlsafe(32)
    horas = settings.HORAS_RESTABLECIMIENTO if usuario.activo else settings.HORAS_INVITACION
    expira = ahora() + timedelta(hours=horas)
    usuario.token_recuperacion = huella(token)
    usuario.token_expiracion = expira
    return f"{settings.FRONTEND_URL.rstrip('/')}/activar/{token}", expira


def _por_token(db: Session, token: str) -> Usuario:
    usuario = usuario_repo.get_by_token(db, huella(token))
    if usuario is None or not enlace_vigente(usuario):
        raise AppError(410, ENLACE_INVALIDO)
    return usuario


def consultar(db: Session, token: str) -> dict:
    u = _por_token(db, token)
    return {
        "tipo": tipo_de(u),
        "nombre_completo": u.nombre_completo,
        "correo": u.correo,
        "institucion": u.institucion.nombre,
        "expira": con_zona(u.token_expiracion),
    }


def usar(db: Session, token: str, password: str) -> tuple[str, Usuario]:
    """Define la contraseña, activa la cuenta si era una invitación y devuelve una sesión iniciada."""
    u = _por_token(db, token)
    u.password_hash = hash_password(password)
    u.activo = True
    u.token_recuperacion = None
    u.token_expiracion = None
    usuario_repo.guardar(db, u)
    return create_access_token(str(u.id), u.rol), u