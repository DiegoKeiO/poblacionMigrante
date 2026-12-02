import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class InstitucionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    nombre: str
    siglas: str | None = None


class UsuarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    nombre_completo: str
    correo: str
    rol: str
    institucion_id: uuid.UUID
    institucion: InstitucionOut | None = None


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioOut


class EnlaceInfoOut(BaseModel):
    """Lo que ve la persona al abrir el enlace, antes de definir su contraseña."""
    tipo: Literal["invitacion", "restablecimiento"]
    nombre_completo: str
    correo: EmailStr
    institucion: str
    expira: datetime


class DefinirPasswordIn(BaseModel):
    password: str = Field(min_length=8, max_length=72)