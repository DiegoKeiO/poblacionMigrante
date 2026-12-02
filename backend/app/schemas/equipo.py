import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field

EstadoMiembro = Literal["activo", "pendiente", "invitacion_vencida", "desactivado"]
TipoEnlace = Literal["invitacion", "restablecimiento"]


class InvitarIn(BaseModel):
    nombre_completo: str = Field(min_length=3, max_length=150)
    correo: EmailStr


class EstadoIn(BaseModel):
    activo: bool


class MiembroOut(BaseModel):
    id: uuid.UUID
    nombre_completo: str
    correo: str
    estado: EstadoMiembro
    fecha_creacion: datetime
    perfiles_registrados: int
    enlace_tipo: TipoEnlace | None = None
    enlace_expira: datetime | None = None


class EnlaceOut(BaseModel):
    """Respuesta al generar un enlace. `url` solo se entrega esta vez."""
    miembro: MiembroOut
    tipo: TipoEnlace
    url: str
    expira: datetime