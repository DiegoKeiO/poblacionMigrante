import { useState, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, FileDown, Inbox, RefreshCw } from "lucide-react";
import { prediccionesApi } from "@/api/predicciones.api";
import type { HistorialItem } from "@/api/types";
import { Spinner } from "@/components/ui";
import { InsigniaClase, InsigniaNivel } from "@/components/estadisticas";
import { fechaHora } from "@/lib/formato";

export function TablaEvaluados({ items, hayFiltros }: { items: HistorialItem[]; hayFiltros: boolean }) {
  const navigate = useNavigate();
  const [descargando, setDescargando] = useState<string | null>(null);
  const conSeguimiento = items.some((i) => i.condicion_laboral_actual !== undefined);

  async function pdf(e: MouseEvent, item: HistorialItem) {
    e.stopPropagation();
    setDescargando(item.prediccion_id);
    try {
      await prediccionesApi.descargarPdf(item.prediccion_id, `informe_${item.codigo_identificador}.pdf`);
    } finally {
      setDescargando(null);
    }
  }

  if (items.length === 0)
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
          <Inbox className="size-6" />
        </span>
        <p className="font-semibold">{hayFiltros ? "Ningún caso coincide con los filtros" : "Aún no ha evaluado perfiles"}</p>
        <p className="max-w-sm text-sm text-slate-500">
          {hayFiltros ? "Pruebe quitando algún filtro." : "Registre una nueva evaluación para verla aquí."}
        </p>
      </div>
    );

  const perfil = (i: HistorialItem) =>
    [i.sexo_etiqueta, i.edad ? `${i.edad} años` : null, i.nacionalidad_etiqueta].filter(Boolean).join(" · ");

  return (
    <div className="-mx-6 overflow-x-auto">
      <table className="w-full min-w-[920px] text-sm">
        <thead>
          <tr className="border-y border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <th className="px-6 py-3">Código</th>
            <th className="px-3 py-3">Última evaluación</th>
            <th className="px-3 py-3">Resultado</th>
            <th className="px-3 py-3">Riesgo desempleo</th>
            <th className="px-3 py-3">Prob. formal</th>
            <th className="px-3 py-3">Perfil</th>
            {conSeguimiento && <th className="px-3 py-3">Seguimiento</th>}
            <th className="px-3 py-3 text-center">Eval.</th>
            <th className="px-6 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((i) => (
            <tr
              key={i.perfil_id}
              onClick={() => navigate(`/resultados/${i.prediccion_id}`)}
              className="group cursor-pointer transition-colors hover:bg-brand-50/40"
            >
              <td className="whitespace-nowrap px-6 py-3 font-mono text-xs font-semibold text-slate-800">{i.codigo_identificador}</td>
              <td className="whitespace-nowrap px-3 py-3 text-slate-600">{fechaHora(i.fecha_ultima_evaluacion)}</td>
              <td className="px-3 py-3">
                <InsigniaClase clase={i.clase} texto={i.clase_legible} />
              </td>
              <td className="px-3 py-3">
                <InsigniaNivel tipo="desempleo" nivel={i.nivel_riesgo_desempleo} />
              </td>
              <td className="px-3 py-3">
                <InsigniaNivel tipo="formalidad" nivel={i.nivel_prob_formalidad} />
              </td>
              <td className="px-3 py-3 text-slate-600">{perfil(i) || "—"}</td>
              {conSeguimiento && <td className="px-3 py-3 text-slate-600">{i.condicion_laboral_actual || "—"}</td>}
              <td className="px-3 py-3 text-center tabular-nums text-slate-600">{i.n_evaluaciones}</td>
              <td className="px-6 py-3">
                <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                  <Link to={`/resultados/${i.prediccion_id}`} className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-brand-700" title="Ver resultado">
                    <Eye className="size-4" />
                  </Link>
                  <Link to={`/perfiles/${i.perfil_id}/editar`} className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-brand-700" title="Editar y recalcular">
                    <RefreshCw className="size-4" />
                  </Link>
                  <button onClick={(e) => pdf(e, i)} className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-brand-700" title="Descargar PDF">
                    {descargando === i.prediccion_id ? <Spinner className="size-4" /> : <FileDown className="size-4" />}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}