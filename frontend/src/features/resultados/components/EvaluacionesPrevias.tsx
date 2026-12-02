import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { PrediccionResumen } from "@/api/types";
import { Badge, cn } from "@/components/ui";
import { fechaHora } from "@/lib/formato";

export function EvaluacionesPrevias({ items, actualId }: { items: PrediccionResumen[]; actualId: string }) {
  if (items.length <= 1)
    return <p className="text-sm text-slate-500">Esta es la primera evaluación de este perfil.</p>;

  return (
    <ol className="relative space-y-3 border-l-2 border-slate-200 pl-5">
      {items.map((p, i) => {
        const actual = p.id === actualId;
        const anterior = items[i + 1];
        const cambio = anterior && anterior.clase !== p.clase;
        return (
          <li key={p.id} className="relative">
            <span
              className={cn(
                "absolute -left-[27px] top-3 size-3 rounded-full ring-4 ring-white",
                actual ? "bg-brand-700" : "bg-slate-300",
              )}
            />
            <Link
              to={`/resultados/${p.id}`}
              className={cn(
                "flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 transition-colors",
                actual ? "border-brand-200 bg-brand-50/50" : "border-slate-200 hover:bg-slate-50",
              )}
            >
              <div>
                <p className="text-sm font-semibold">{p.clase_legible}</p>
                <p className="text-xs text-slate-500">
                  {fechaHora(p.fecha_prediccion)} · modelo {p.version_modelo}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {cambio && <Badge tono="ambar">Cambió desde {anterior.clase_legible.toLowerCase()}</Badge>}
                {actual ? <Badge tono="azul">Viendo</Badge> : <ArrowRight className="size-4 text-slate-400" />}
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}