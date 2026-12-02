import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, require_role
from app.models.usuario import Usuario
from app.schemas.equipo import EnlaceOut, EstadoIn, InvitarIn, MiembroOut
from app.services import equipo_service

router = APIRouter(prefix="/admin/equipo", tags=["administrador"])

administrador = require_role("administrador")


@router.get("", response_model=list[MiembroOut])
def listar(db: Session = Depends(get_db), admin: Usuario = Depends(administrador)):
    """Trabajadores de la institución con su estado (activo, pendiente, vencida, desactivado)."""
    return equipo_service.listar(db, admin)


@router.post("/invitaciones", response_model=EnlaceOut, status_code=status.HTTP_201_CREATED)
def invitar(datos: InvitarIn, db: Session = Depends(get_db), admin: Usuario = Depends(administrador)):
    """Crea la cuenta pendiente y devuelve el enlace de invitación (solo esta vez)."""
    return equipo_service.invitar(db, admin, datos)


@router.post("/{usuario_id}/enlace", response_model=EnlaceOut)
def generar_enlace(usuario_id: uuid.UUID, db: Session = Depends(get_db), admin: Usuario = Depends(administrador)):
    """Nueva invitación (si aún no la aceptó) o enlace de restablecimiento de contraseña (si ya está activo)."""
    return equipo_service.generar_enlace(db, admin, usuario_id)


@router.patch("/{usuario_id}", response_model=MiembroOut)
def cambiar_estado(usuario_id: uuid.UUID, datos: EstadoIn, db: Session = Depends(get_db),
                   admin: Usuario = Depends(administrador)):
    """Desactivar (cierra el acceso de inmediato) o reactivar una cuenta."""
    return equipo_service.cambiar_estado(db, admin, usuario_id, datos.activo)