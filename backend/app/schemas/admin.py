import uuid

from pydantic import BaseModel

from app.schemas.historial import EstadisticasOut


class TrabajadorResumenOut(BaseModel):
    usuario_id: uuid.UUID
    nombre: str
    perfiles_evaluados: int


class AdminEstadisticasOut(EstadisticasOut):
    por_trabajador: list[TrabajadorResumenOut]