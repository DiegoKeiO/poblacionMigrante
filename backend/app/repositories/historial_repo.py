import uuid
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone

from sqlalchemy import and_, case, desc, exists, func, select
from sqlalchemy.orm import Session

from app.models.catalogo_regla import CatalogoRegla
from app.models.perfil_migrante import PerfilMigrante
from app.models.prediccion import Prediccion
from app.models.prediccion_recomendacion import PrediccionRecomendacion
from app.models.usuario import Usuario

LIMA = timezone(timedelta(hours=-5))


@dataclass
class FiltrosHistorial:
    fecha_desde: date | None = None
    fecha_hasta: date | None = None
    resultado: str | None = None
    nacionalidad: str | None = None
    sexo: str | None = None
    q: str | None = None
    trabajador_id: uuid.UUID | None = None


def _scope(institucion_id: uuid.UUID, usuario_id: uuid.UUID | None):
    cond = PerfilMigrante.institucion_id == institucion_id
    if usuario_id is None:
        return cond
    return and_(cond, PerfilMigrante.usuario_registro_id == usuario_id)


def _ultimas(institucion_id: uuid.UUID, usuario_id: uuid.UUID, f: FiltrosHistorial):
    """Una fila por perfil con su ÚLTIMA predicción, ya filtrada. Base de listado y estadísticas."""
    rn = func.row_number().over(
        partition_by=Prediccion.perfil_id,
        order_by=(Prediccion.fecha_prediccion.desc(), Prediccion.id.desc()),
    ).label("rn")
    n_eval = func.count().over(partition_by=Prediccion.perfil_id).label("n_eval")

    sub = (
        select(
            Prediccion.id.label("prediccion_id"),
            Prediccion.perfil_id,
            Prediccion.fecha_prediccion,
            Prediccion.clase_predicha,
            Prediccion.nivel_riesgo_desempleo,
            Prediccion.nivel_prob_formalidad,
            rn,
            n_eval,
        )
        .join(PerfilMigrante, Prediccion.perfil_id == PerfilMigrante.id)
        .where(_scope(institucion_id, usuario_id))
        .subquery()
    )

    q = (
        select(
            sub.c.prediccion_id,
            sub.c.perfil_id,
            sub.c.fecha_prediccion,
            sub.c.clase_predicha,
            sub.c.nivel_riesgo_desempleo,
            sub.c.nivel_prob_formalidad,
            sub.c.n_eval,
            PerfilMigrante.usuario_registro_id,
            PerfilMigrante.codigo_identificador,
            PerfilMigrante.sexo,
            PerfilMigrante.edad,
            PerfilMigrante.nacionalidad,
        )
        .join(PerfilMigrante, sub.c.perfil_id == PerfilMigrante.id)
        .where(sub.c.rn == 1)
    )
    if f.fecha_desde:
        q = q.where(sub.c.fecha_prediccion >= datetime.combine(f.fecha_desde, time.min, tzinfo=LIMA))
    if f.fecha_hasta:
        q = q.where(sub.c.fecha_prediccion < datetime.combine(f.fecha_hasta + timedelta(days=1), time.min, tzinfo=LIMA))
    if f.resultado:
        q = q.where(sub.c.clase_predicha == f.resultado)
    if f.sexo:
        q = q.where(PerfilMigrante.sexo == f.sexo)
    if f.nacionalidad:
        q = q.where(PerfilMigrante.nacionalidad == f.nacionalidad)
    if f.q:
        q = q.where(PerfilMigrante.codigo_identificador.ilike(f"%{f.q}%"))
    if f.trabajador_id:
        q = q.where(PerfilMigrante.usuario_registro_id == f.trabajador_id)
    return q


def listar(db: Session, institucion_id, usuario_id, f: FiltrosHistorial, page: int, page_size: int):
    base = _ultimas(institucion_id, usuario_id, f).subquery()
    total = db.scalar(select(func.count()).select_from(base)) or 0
    filas = db.execute(
        select(base)
        .order_by(base.c.fecha_prediccion.desc(), base.c.prediccion_id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).mappings().all()
    return filas, total


def estadisticas(db: Session, institucion_id, usuario_id, f: FiltrosHistorial) -> dict:
    scope = _scope(institucion_id, usuario_id)
    base = _ultimas(institucion_id, usuario_id, f).subquery()

    def agrupar(expr) -> dict:
        filas = db.execute(select(expr, func.count()).select_from(base).group_by(expr)).all()
        return {k: n for k, n in filas}

    grupo_edad = case(
        (base.c.edad < 18, "14-17"),
        (base.c.edad < 30, "18-29"),
        (base.c.edad < 45, "30-44"),
        (base.c.edad < 60, "45-59"),
        else_="60+",
    )

    registrados = db.scalar(select(func.count()).select_from(PerfilMigrante).where(scope)) or 0
    borradores = db.scalar(
        select(func.count()).select_from(PerfilMigrante).where(scope, PerfilMigrante.estado_formulario == "borrador")
    ) or 0
    pendientes = db.scalar(
        select(func.count()).select_from(PerfilMigrante).where(
            scope,
            PerfilMigrante.estado_formulario == "completo",
            ~exists().where(Prediccion.perfil_id == PerfilMigrante.id),
        )
    ) or 0
    evaluados, evaluaciones = db.execute(
        select(func.count(func.distinct(Prediccion.perfil_id)), func.count())
        .select_from(Prediccion)
        .join(PerfilMigrante, Prediccion.perfil_id == PerfilMigrante.id)
        .where(scope)
    ).one()

    n_perfiles_area = func.count(func.distinct(PrediccionRecomendacion.prediccion_id))
    areas = db.execute(
        select(CatalogoRegla.area_tematica, n_perfiles_area)
        .join(CatalogoRegla, PrediccionRecomendacion.regla_id == CatalogoRegla.id)
        .where(PrediccionRecomendacion.prediccion_id.in_(select(base.c.prediccion_id)))
        .group_by(CatalogoRegla.area_tematica)
        .order_by(desc(n_perfiles_area), CatalogoRegla.area_tematica)
    ).all()

    ahora = datetime.now(LIMA)
    primer_mes = (ahora.year * 12 + ahora.month - 1) - 11
    desde = datetime(primer_mes // 12, primer_mes % 12 + 1, 1, tzinfo=LIMA)
    mes = func.date_trunc("month", func.timezone("America/Lima", Prediccion.fecha_prediccion)).label("mes")
    actividad = db.execute(
        select(mes, func.count())
        .join(PerfilMigrante, Prediccion.perfil_id == PerfilMigrante.id)
        .where(scope, Prediccion.fecha_prediccion >= desde)
        .group_by(mes)
    ).all()

    return {
        "resumen": {
            "perfiles_registrados": registrados,
            "borradores": borradores,
            "pendientes_de_evaluar": pendientes,
            "perfiles_evaluados": evaluados,
            "evaluaciones_realizadas": evaluaciones,
        },
        "total_filtrado": db.scalar(select(func.count()).select_from(base)) or 0,
        "por_resultado": agrupar(base.c.clase_predicha),
        "por_nivel_desempleo": agrupar(base.c.nivel_riesgo_desempleo),
        "por_nivel_formalidad": agrupar(base.c.nivel_prob_formalidad),
        "por_sexo": agrupar(base.c.sexo),
        "por_nacionalidad": agrupar(base.c.nacionalidad),
        "por_edad": agrupar(grupo_edad),
        "areas": [(a, n) for a, n in areas],
        "actividad": {m.strftime("%Y-%m"): n for m, n in actividad},
        "meses": [f"{(primer_mes + i) // 12}-{(primer_mes + i) % 12 + 1:02d}" for i in range(12)],
    }

def por_trabajador(db: Session, institucion_id, f: FiltrosHistorial):
    base = _ultimas(institucion_id, None, f).subquery()
    cnt = (select(base.c.usuario_registro_id.label("uid"), func.count().label("n"))
           .group_by(base.c.usuario_registro_id).subquery())
    n = func.coalesce(cnt.c.n, 0)
    return db.execute(
        select(Usuario.id, Usuario.nombre_completo, n)
        .outerjoin(cnt, cnt.c.uid == Usuario.id)
        .where(Usuario.institucion_id == institucion_id, Usuario.rol == "trabajador")
        .order_by(desc(n), Usuario.nombre_completo)
    ).all()


def registros_anonimos(db: Session, institucion_id, f: FiltrosHistorial):
    base = _ultimas(institucion_id, None, f).subquery()
    return db.execute(
        select(base.c.fecha_prediccion, base.c.sexo, base.c.edad, base.c.nacionalidad, base.c.clase_predicha,
               base.c.nivel_riesgo_desempleo, base.c.nivel_prob_formalidad, base.c.n_eval)
        .order_by(base.c.fecha_prediccion.desc())
    ).mappings().all()