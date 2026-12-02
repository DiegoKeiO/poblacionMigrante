import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.perfil_migrante import PerfilMigrante
from app.models.usuario import Usuario


def get_by_id(db: Session, user_id: uuid.UUID) -> Usuario | None:
    return db.get(Usuario, user_id)


def get_by_correo(db: Session, correo: str) -> Usuario | None:
    return db.scalar(select(Usuario).where(Usuario.correo == correo.lower()))


def get_by_token(db: Session, huella: str) -> Usuario | None:
    return db.scalar(select(Usuario).where(Usuario.token_recuperacion == huella))


def create(db: Session, usuario: Usuario) -> Usuario:
    return guardar(db, usuario)


def guardar(db: Session, usuario: Usuario) -> Usuario:
    db.add(usuario)
    db.commit()
    db.refresh(usuario)
    return usuario


def contar_perfiles(db: Session, usuario_id: uuid.UUID) -> int:
    return db.scalar(
        select(func.count()).select_from(PerfilMigrante).where(PerfilMigrante.usuario_registro_id == usuario_id)
    ) or 0


def trabajadores_con_conteo(db: Session, institucion_id: uuid.UUID) -> list[tuple[Usuario, int]]:
    n = (
        select(PerfilMigrante.usuario_registro_id.label("uid"), func.count().label("n"))
        .group_by(PerfilMigrante.usuario_registro_id)
        .subquery()
    )
    filas = db.execute(
        select(Usuario, func.coalesce(n.c.n, 0))
        .outerjoin(n, n.c.uid == Usuario.id)
        .where(Usuario.institucion_id == institucion_id, Usuario.rol == "trabajador")
        .order_by(Usuario.activo.desc(), Usuario.nombre_completo)
    ).all()
    return [(u, int(c)) for u, c in filas]