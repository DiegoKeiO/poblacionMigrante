import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, BrainCircuit, CalendarClock, FileDown, Pencil, UserPlus } from "lucide-react";
import { ApiError } from "@/api/client";
import { perfilesApi } from "@/api/perfiles.api";
import { prediccionesApi } from "@/api/predicciones.api";
import type { Catalogos, Perfil } from "@/api/types";
import { Alert, Badge, Button, Card, Cargando } from "@/components/ui";
import { fechaHora } from "@/lib/formato";
import { desdePerfil, valorLegible, type CampoForm } from "@/features/perfiles/schema";
import { AreasEmpleo } from "./components/AreasEmpleo";
import { EvaluacionesPrevias } from "./components/EvaluacionesPrevias";
import { GraficoShap } from "./components/GraficoShap";
import { MedidorNivel } from "./components/MedidorNivel";
import { PlanAccion } from "./components/PlanAccion";

const RESUMEN: CampoForm[] = ["sexo", "edad", "nacionalidad", "nivel_educ_venezuela", "tipo_permiso_migratorio"];

function resumenPerfil(perfil: Perfil, cat: Catalogos): string[] {
  const f = desdePerfil(perfil);
  return RESUMEN.map((c) => valorLegible(c, f, cat)).filter(Boolean);
}

export default function ResultadoPage() {
  const { id = "" } = useParams();
  const [descargando, setDescargando] = useState(false);
  const [errorPdf, setErrorPdf] = useState<string | null>(null);

  // Si se viene del formulario, el resultado ya está en caché (no se vuelve a pedir).
  const pred = useQuery({ queryKey: ["prediccion", id], queryFn: () => prediccionesApi.obtener(id), staleTime: Infinity });
  const perfilId = pred.data?.perfil_id;
  const perfil = useQuery({ queryKey: ["perfil", perfilId], queryFn: () => perfilesApi.obtener(perfilId!), enabled: Boolean(perfilId) });
  const catalogos = useQuery({ queryKey: ["catalogos"], queryFn: perfilesApi.catalogos, staleTime: Infinity });
  const previas = useQuery({
    queryKey: ["predicciones-perfil", perfilId],
    queryFn: () => prediccionesApi.listarPorPerfil(perfilId!),
    enabled: Boolean(perfilId),
  });

  async function descargarPdf() {
    setErrorPdf(null);
    setDescargando(true);
    try {
      await prediccionesApi.descargarPdf(id, pred.data ? `informe_${pred.data.codigo_identificador}.pdf` : undefined);
    } catch (e) {
      setErrorPdf(e instanceof ApiError ? e.message : "No se pudo generar el informe.");
    } finally {
      setDescargando(false);
    }
  }

  if (pred.isLoading) return <Cargando texto="Cargando resultado…" />;
  if (pred.isError || !pred.data)
    return (
      <Alert tono="error" titulo="No se pudo abrir el resultado.">
        {pred.error instanceof ApiError ? pred.error.message : "Error inesperado."}{" "}
        <Link to="/casos" className="font-semibold underline">Volver a mis casos</Link>
      </Alert>
    );

  const p = pred.data;
  const datosPerfil = perfil.data && catalogos.data ? resumenPerfil(perfil.data, catalogos.data) : [];

  return (
    <div className="space-y-6">
      {/* Advertencia (RNF-11): siempre visible junto al resultado */}
      <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
        <p className="leading-relaxed">
          <strong>Importante.</strong> {p.advertencia}
        </p>
      </div>

      {/* Cabecera del caso */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <Badge tono="gris" className="font-mono text-sm">{p.codigo_identificador}</Badge>
          {datosPerfil.map((d, i) => (
            <span key={i} className="after:ml-2 after:text-slate-300 after:content-['·'] last:after:content-none">
              {d}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/perfiles/${p.perfil_id}/editar`}>
            <Button variante="secundario">
              <Pencil className="size-4" /> Editar perfil y recalcular
            </Button>
          </Link>
          <Button onClick={descargarPdf} cargando={descargando}>
            {!descargando && <FileDown className="size-4" />} Exportar informe PDF
          </Button>
        </div>
      </div>
      {errorPdf && <Alert tono="error">{errorPdf}</Alert>}

      {/* Resultado + factores */}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card titulo="Predicción de empleabilidad" subtitulo="Resultado del modelo en cascada y niveles calibrados.">
          <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-brand-50 to-white p-5 ring-1 ring-brand-100">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-700 text-white shadow-md shadow-brand-700/30">
              <BrainCircuit className="size-7" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Situación más probable</p>
              <p className="text-3xl font-extrabold tracking-tight text-[#1F3A5F]">{p.clase_legible}</p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <MedidorNivel titulo="Riesgo de desempleo" tipo="desempleo" nivel={p.niveles_riesgo.desempleo} />
            <MedidorNivel titulo="Probabilidad de empleo formal" tipo="formalidad" nivel={p.niveles_riesgo.formalidad} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            La probabilidad de empleo formal se estima suponiendo que la persona estuviera empleada.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <CalendarClock className="size-3.5" /> {fechaHora(p.fecha_prediccion)}
            </span>
            <span>Modelo {p.version_modelo}</span>
          </div>
        </Card>

        <Card titulo="Qué influye en este resultado" subtitulo="Factores del perfil con mayor peso en la predicción (SHAP).">
          <GraficoShap factores={p.factores} etapa={p.etapa_explicada} sentido={p.sentido_shap} clase={p.clase} />
        </Card>
      </div>

      {/* Orden requerido: áreas de empleo → áreas de orientación → recomendaciones */}
      {p.areas_empleo && (
        <Card titulo="Áreas de inserción laboral sugeridas" subtitulo="Calculadas con datos históricos de migrantes con formación similar.">
          <AreasEmpleo datos={p.areas_empleo} />
        </Card>
      )}

      <Card titulo="Plan de acción y derivación" subtitulo="Recomendaciones activadas por el perfil, ordenadas por prioridad.">
        <PlanAccion areas={p.areas_recomendadas} recomendaciones={p.recomendaciones} />
      </Card>

      <Card titulo="Evaluaciones de este perfil" subtitulo="Cada cálculo queda registrado; puede comparar resultados anteriores.">
        {previas.isLoading ? <Cargando texto="Cargando evaluaciones…" /> : <EvaluacionesPrevias items={previas.data ?? []} actualId={p.id} />}
      </Card>

      <div className="flex justify-center pb-4">
        <Link to="/perfiles/nuevo">
          <Button variante="fantasma">
            <UserPlus className="size-4" /> Registrar una nueva evaluación
          </Button>
        </Link>
      </div>
    </div>
  );
}