from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

RUTA = Path(__file__).parent / "artifacts" / "v1" / "areas_empleo.json"

NOMBRE_FORMACION = {
    "alta": "estudios universitarios completos con título",
    "media": "secundaria completa o estudios superiores sin título",
    "baja": "estudios hasta secundaria incompleta",
}


def nivel_formacion(nivel_educ_origen, obtuvo_titulo=None) -> str:
    """DEBE ser idéntica a la de scripts/generar_areas_empleo.py."""
    n = int(float(nivel_educ_origen))
    if n in (10, 11):
        return "media" if str(obtuvo_titulo).strip() == "2" else "alta"
    if n in (6, 7, 8, 9):
        return "media"
    return "baja"


@lru_cache(maxsize=1)
def _catalogo() -> dict:
    return json.loads(RUTA.read_text(encoding="utf-8"))


def recomendar_areas(nivel_educ_origen, obtuvo_titulo=None, top_n: int = 4) -> dict:
    cat = _catalogo()
    formacion = nivel_formacion(nivel_educ_origen, obtuvo_titulo)
    grupo = cat["formaciones"][formacion]
    return {
        "formacion": formacion,
        "descripcion_formacion": NOMBRE_FORMACION[formacion],
        "casos_referencia": grupo["casos"],
        # las áreas con alto reporte de discriminación se excluyen de la recomendación
        "areas": [a for a in grupo["areas"] if not a["alto_reporte_discriminacion"]][:top_n],
        "nota": ("Áreas donde migrantes con formación similar lograron empleo con mayor formalidad, dejando fuera "
                 "las de alto reporte de discriminación. Es información histórica orientativa, no una garantía."),
    }