import { useState } from "react";
import { Check, ClipboardCopy, Compass } from "lucide-react";
import type { AreaRecomendada, Recomendacion } from "@/api/types";
import { Badge, Button, cn } from "@/components/ui";

export function PlanAccion({ areas, recomendaciones }: { areas: AreaRecomendada[]; recomendaciones: Recomendacion[] }) {
  const [filtro, setFiltro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);

  const visibles = filtro ? recomendaciones.filter((r) => r.area === filtro) : recomendaciones;
  const areaId = (area: string) => recomendaciones.find((r) => r.area === area)?.area_id;

  async function copiar(clave: string, texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(clave);
      window.setTimeout(() => setCopiado((c) => (c === clave ? null : c)), 1800);
    } catch {
      /* el navegador no permitió copiar */
    }
  }

  const planCompleto = recomendaciones.map((r) => `${r.orden}. ${r.texto}`).join("\n\n");

  return (
    <div>
      {/* Áreas de orientación */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
          <Compass className="size-4 text-brand-700" /> Áreas de orientación:
        </span>
        <button
          onClick={() => setFiltro(null)}
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
            filtro === null ? "border-brand-600 bg-brand-700 text-white" : "border-slate-300 text-slate-600 hover:bg-slate-50",
          )}
        >
          Todas ({recomendaciones.length})
        </button>
        {areas.map((a) => (
          <button
            key={a.area}
            onClick={() => setFiltro(filtro === a.area ? null : a.area)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
              filtro === a.area ? "border-brand-600 bg-brand-700 text-white" : "border-slate-300 text-slate-600 hover:bg-slate-50",
            )}
          >
            {areaId(a.area) && <span className="opacity-70">{areaId(a.area)} · </span>}
            {a.area} ({a.cantidad})
          </button>
        ))}
      </div>

      {/* Recomendaciones */}
      <ol className="mt-4 space-y-3">
        {visibles.map((r) => (
          <li key={r.id} className="group animate-aparecer rounded-xl border border-slate-200 p-4 transition-colors hover:border-slate-300">
            <div className="flex gap-4">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
                {r.orden}
              </span>
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <Badge tono="azul">{r.area_id}</Badge>
                  <span className="text-xs font-semibold text-slate-500">{r.area}</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-800">{r.texto}</p>
              </div>
              <button
                onClick={() => copiar(r.id, r.texto)}
                className="self-start rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-slate-100 hover:text-slate-700 focus:opacity-100 group-hover:opacity-100"
                title="Copiar recomendación"
                aria-label="Copiar recomendación"
              >
                {copiado === r.id ? <Check className="size-4 text-emerald-600" /> : <ClipboardCopy className="size-4" />}
              </button>
            </div>
          </li>
        ))}
      </ol>

      {recomendaciones.length > 0 && (
        <div className="mt-4 flex justify-end">
          <Button variante="secundario" tamano="sm" onClick={() => copiar("todo", planCompleto)}>
            {copiado === "todo" ? <Check className="size-3.5 text-emerald-600" /> : <ClipboardCopy className="size-3.5" />}
            {copiado === "todo" ? "Plan copiado" : "Copiar plan completo"}
          </Button>
        </div>
      )}
    </div>
  );
}