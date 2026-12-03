import uuid
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import AppError
from app.models.usuario import Usuario
from app.repositories import prediccion_repo
from app.services import prediccion_service
from app.services.pdf_service import construir_pdf
from app.services.verificacion import generar_codigo


def generar_pdf(db: Session, usuario: Usuario, prediccion_id: uuid.UUID) -> tuple[bytes, str]:
    p = prediccion_repo.get(db, prediccion_id, usuario.institucion_id, usuario.id)
    if p is None:
        raise AppError(404, "Predicción no encontrada.")
    pred = prediccion_service.a_respuesta(p).model_dump()
    codigo = generar_codigo(p.id, p.fecha_prediccion, p.clase_predicha)
    url = f"{settings.FRONTEND_URL.rstrip('/')}/verificar/{p.id}?codigo={codigo}"
    pdf = construir_pdf(pred, p.inputs_snapshot, codigo, url)
    return pdf, f"informe_{p.perfil.codigo_identificador}.pdf"