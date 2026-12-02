import uuid
from datetime import datetime

from pydantic import BaseModel


class HistorialItemOut(BaseModel):
    perfil_id: uuid.UUID
    codigo_identificador: str
    prediccion_id: uuid.UUID
    fecha_ultima_evaluacion: datetime
    n_evaluaciones: int 
    clase: str
    clase_legible: str
    nivel_riesgo_desempleo: str
    nivel_prob_formalidad: str
    sexo: str | None
    sexo_etiqueta: str | None
    edad: int | None
    nacionalidad: str | None
    nacionalidad_etiqueta: str | None
    condicion_laboral_actual: str | None = None


class HistorialListOut(BaseModel):
    items: list[HistorialItemOut]
    total: int
    page: int
    page_size: int


class ItemDistribucion(BaseModel):
    clave: str
    etiqueta: str
    cantidad: int
    porcentaje: float


class ResumenOut(BaseModel):
    """Totales del trabajador (no dependen de los filtros)."""
    perfiles_registrados: int
    borradores: int
    pendientes_de_evaluar: int
    perfiles_evaluados: int
    evaluaciones_realizadas: int


class ActividadMes(BaseModel):
    mes: str
    cantidad: int


class EstadisticasOut(BaseModel):
    resumen: ResumenOut
    total_filtrado: int
    por_resultado: list[ItemDistribucion]
    por_nivel_desempleo: list[ItemDistribucion]
    por_nivel_formalidad: list[ItemDistribucion]
    por_sexo: list[ItemDistribucion]
    por_nacionalidad: list[ItemDistribucion]
    por_edad: list[ItemDistribucion]
    areas_recomendadas: list[ItemDistribucion]
    actividad_mensual: list[ActividadMes]