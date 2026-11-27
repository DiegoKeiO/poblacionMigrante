import json
import sys
from pathlib import Path

import pandas as pd

K_SUAVIZADO = 20
MIN_CASOS = 25
MIN_RESP_DISC = 10
UMBRAL_DISC = 0.55
PESOS = {"acceso": 0.20, "formalidad": 0.55, "discriminacion": 0.25}

RAMAS = {
    1: "Agricultura y ganadería", 2: "Silvicultura", 3: "Pesca y acuicultura", 6: "Extracción de petróleo y gas",
    7: "Minería de metales", 8: "Otras minas y canteras", 9: "Servicios de apoyo a la minería",
    10: "Elaboración de alimentos", 11: "Elaboración de bebidas", 13: "Fabricación de textiles",
    14: "Confección de prendas de vestir", 15: "Cuero y calzado", 16: "Madera y corcho", 17: "Papel",
    18: "Impresión", 19: "Refinación de petróleo", 20: "Fabricación de químicos", 21: "Productos farmacéuticos",
    22: "Caucho y plástico", 23: "Minerales no metálicos", 24: "Metalurgia", 25: "Productos de metal",
    27: "Equipo eléctrico", 28: "Maquinaria y equipo", 29: "Vehículos automotores", 30: "Otro equipo de transporte",
    31: "Fabricación de muebles", 32: "Otras industrias manufactureras", 33: "Reparación e instalación de maquinaria",
    35: "Electricidad y gas", 36: "Suministro de agua", 38: "Gestión de residuos", 41: "Construcción de edificios",
    42: "Ingeniería civil", 43: "Construcción especializada", 45: "Venta y reparación de vehículos",
    46: "Comercio al por mayor", 47: "Comercio al por menor", 49: "Transporte terrestre", 50: "Transporte acuático",
    51: "Transporte aéreo", 52: "Almacenamiento y logística", 53: "Mensajería y correo", 55: "Alojamiento",
    56: "Restaurantes y servicio de comidas", 59: "Producción audiovisual", 61: "Telecomunicaciones",
    62: "Programación e informática", 63: "Servicios de información", 64: "Servicios financieros",
    65: "Seguros", 66: "Actividades auxiliares financieras", 68: "Actividades inmobiliarias",
    69: "Actividades jurídicas y contables", 70: "Consultoría de gestión", 71: "Arquitectura e ingeniería",
    73: "Publicidad y estudios de mercado", 74: "Diseño y otras actividades profesionales",
    75: "Veterinaria", 77: "Alquiler de equipos", 78: "Empleo y selección de personal",
    79: "Agencias de viajes", 80: "Seguridad e investigación", 81: "Limpieza y mantenimiento de edificios",
    82: "Servicios administrativos y de oficina", 84: "Administración pública", 85: "Enseñanza",
    86: "Salud humana", 87: "Cuidado residencial", 88: "Asistencia social sin alojamiento",
    90: "Artes y espectáculos", 92: "Juegos de azar", 93: "Deportes y recreación",
    94: "Organizaciones asociativas", 95: "Reparación de computadoras y enseres", 96: "Otros servicios personales",
    97: "Trabajo del hogar",
}


def nivel_formacion(nivel_educ_origen, obtuvo_titulo=None) -> str:
    """alta = universitaria completa o posgrado CON título; media = secundaria completa a superior
    (incluye universitaria completa sin título); baja = el resto.
    DEBE ser idéntica a app/inference/areas_empleo.py::nivel_formacion."""
    n = int(float(nivel_educ_origen))
    if n in (10, 11):
        return "media" if str(obtuvo_titulo).strip() == "2" else "alta"
    if n in (6, 7, 8, 9):
        return "media"
    return "baja"


def main(ruta: str) -> None:
    d = pd.read_csv(ruta)
    e = d[d.tiene_ocupacion_actual == 1].copy()
    e["formal"] = (e.condicion_laboral == "Empleado_Formal").astype(float)
    e["disc"] = pd.to_numeric(e.discriminado_centro_trabajo, errors="coerce")
    e["formacion"] = [nivel_formacion(n, t) for n, t in zip(e.nivel_educ_venezuela, e.obtuvo_titulo)]
    e["rama"] = e.rama_division.astype(int)

    disc_global = e.disc.mean()
    por_rama = e.groupby("rama").agg(n=("formal", "size"), formal=("formal", "mean"),
                                     disc=("disc", "mean"), dn=("disc", "count"))
    salida = {"meta": {"fuente": "dataset_bi_historico.csv (ENAHOPV)", "empleados": int(len(e)),
                       "pesos": PESOS, "min_casos": MIN_CASOS, "k_suavizado": K_SUAVIZADO,
                       "tasa_discriminacion_global": round(float(disc_global), 4),
                       "umbral_discriminacion": UMBRAL_DISC},
              "ramas": {str(k): v for k, v in RAMAS.items()}, "formaciones": {}}

    for form, g in e.groupby("formacion"):
        n_form = len(g)
        formal_form = g.formal.mean()
        filas = []
        for rama, s in g.groupby("rama"):
            if len(s) < MIN_CASOS:
                continue
            pr = por_rama.loc[rama]
            formal = (s.formal.sum() + K_SUAVIZADO * pr.formal) / (len(s) + K_SUAVIZADO)
            dn = int(s.disc.count())
            disc = (s.disc.sum() + K_SUAVIZADO * disc_global) / (dn + K_SUAVIZADO)
            filas.append({"rama": int(rama), "casos": int(len(s)), "acceso": len(s) / n_form,
                          "formalidad": float(formal), "discriminacion": float(disc), "resp_disc": dn})
        t = pd.DataFrame(filas)
        for c in ("acceso", "formalidad", "discriminacion"):
            rng = t[c].max() - t[c].min()
            t[c + "_n"] = (t[c] - t[c].min()) / rng if rng else 0.5
        t["puntaje"] = (PESOS["acceso"] * t.acceso_n + PESOS["formalidad"] * t.formalidad_n
                        + PESOS["discriminacion"] * (1 - t.discriminacion_n))
        t = t.sort_values("puntaje", ascending=False)
        salida["formaciones"][form] = {
            "casos": int(n_form), "formalidad_promedio": round(float(formal_form), 4),
            "areas": [{"rama": int(r.rama), "nombre": RAMAS.get(int(r.rama), f"Rama {int(r.rama)}"),
                       "casos": int(r.casos), "pct_formal": round(float(r.formalidad), 3),
                       "pct_discriminacion": round(float(r.discriminacion), 3) if r.resp_disc >= MIN_RESP_DISC else None,
                       "alto_reporte_discriminacion": bool(r.resp_disc >= MIN_RESP_DISC and r.discriminacion >= UMBRAL_DISC),
                       "puntaje": round(float(r.puntaje), 4)} for r in t.itertuples()]}
    out = Path(__file__).resolve().parents[1] / "app/inference/artifacts/v1/areas_empleo.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding="utf-8")
    print("escrito", out)
    for f, v in salida["formaciones"].items():
        print(f, v["casos"], [(a["nombre"], a["casos"], a["pct_formal"], a["pct_discriminacion"]) for a in v["areas"][:6]])


if __name__ == "__main__":
    main(sys.argv[1])