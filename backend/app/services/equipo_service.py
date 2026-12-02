"""Gestión del equipo de una institución por su administrador: invitar, enlaces y desactivar."""
import secrets
import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.core.security import hash_password
from app.models.usuario import Usuario
from app.repositories import usuario_repo
from app.schemas.equipo import EnlaceOut, InvitarIn, MiembroOut
from app.services import enlace_service as enlaces


def _estado(u: Usuario) -> str:
    if u.activo:
        return "activo"
    if u.token_recuperacion:
        return "pendiente" if enlaces.enlace_vigente(u) else "invitacion_vencida"
    return "desactivado"


def _a_salida(u: Usuario, perfiles: int) -> MiembroOut:
    vigente = enlaces.enlace_vigente(u)
    return MiembroOut(
        id=u.id,
        nombre_completo=u.nombre_completo,
        correo=u.correo,
        estado=_estado(u),
        fecha_creacion=enlaces.con_zona(u.fecha_creacion),
        perfiles_registrados=perfiles,
        enlace_tipo=enlaces.tipo_de(u) if vigente else None,
        enlace_expira=enlaces.con_zona(u.token_expiracion) if vigente else None,
    )


def _miembro(db: Session, admin: Usuario, usuario_id: uuid.UUID) -> Usuario:
    u = usuario_repo.get_by_id(db, usuario_id)
    if u is None or u.institucion_id != admin.institucion_id or u.rol != "trabajador":
        raise AppError(404, "Trabajador no encontrado en su institución.")
    return u


def listar(db: Session, admin: Usuario) -> list[MiembroOut]:
    filas = usuario_repo.trabajadores_con_conteo(db, admin.institucion_id)
    return [_a_salida(u, n) for u, n in filas]


def invitar(db: Session, admin: Usuario, datos: InvitarIn) -> EnlaceOut:
    correo = datos.correo.lower()
    existente = usuario_repo.get_by_correo(db, correo)
    if existente is not None:
        if existente.institucion_id == admin.institucion_id and existente.rol == "trabajador" and not existente.activo:
            raise AppError(409, "Ese correo ya tiene una invitación o una cuenta desactivada. Use «Generar enlace» o «Reactivar» en la lista.")
        raise AppError(409, "Ya existe una cuenta con ese correo.")

    u = Usuario(
        institucion_id=admin.institucion_id,
        nombre_completo=datos.nombre_completo.strip(),
        correo=correo,
        password_hash=hash_password(secrets.token_urlsafe(32)),
        rol="trabajador",
        activo=False,
    )
    url, expira = enlaces.emitir(u)
    usuario_repo.guardar(db, u)
    return EnlaceOut(miembro=_a_salida(u, 0), tipo="invitacion", url=url, expira=expira)


def generar_enlace(db: Session, admin: Usuario, usuario_id: uuid.UUID) -> EnlaceOut:
    """Cuenta activa → enlace de restablecimiento. Invitación pendiente o vencida → nueva invitación."""
    u = _miembro(db, admin, usuario_id)
    if _estado(u) == "desactivado":
        raise AppError(409, "La cuenta está desactivada. Reactívela antes de generar un enlace.")
    url, expira = enlaces.emitir(u)
    usuario_repo.guardar(db, u)
    perfiles = usuario_repo.contar_perfiles(db, u.id)
    return EnlaceOut(miembro=_a_salida(u, perfiles), tipo=enlaces.tipo_de(u), url=url, expira=expira)


def cambiar_estado(db: Session, admin: Usuario, usuario_id: uuid.UUID, activo: bool) -> MiembroOut:
    u = _miembro(db, admin, usuario_id)
    estado = _estado(u)
    if activo:
        if estado in ("pendiente", "invitacion_vencida"):
            raise AppError(409, "La persona aún no aceptó la invitación. Genere un nuevo enlace de invitación.")
        u.activo = True
    else:
        u.activo = False
        u.token_recuperacion = None
        u.token_expiracion = None
    usuario_repo.guardar(db, u)
    return _a_salida(u, usuario_repo.contar_perfiles(db, u.id))