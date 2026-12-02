import { Briefcase, Users } from "lucide-react";
import type { AreasEmpleo as AreasEmpleoT } from "@/api/types";
import { Badge } from "@/components/ui";

export function AreasEmpleo({ datos }: { datos: AreasEmpleoT }) {
  const maximo = Math.max(...datos.areas.map((a) => a.pct_formal), 0.0001);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <Badge tono="azul">
          <Users className="size-3" /> {datos.casos_referencia.toLocaleString("es-PE")} casos de referencia
        </Badge>
        <span>
          Migrantes con <strong>{datos.descripcion_formacion}</strong>.
        </span>
      </div>

      {datos.areas.length === 0 ? (
        <p className="text-sm text-slate-500">No hay áreas con información suficiente para este perfil.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {datos.areas.map((a, i) => (
            <li key={a.rama} className="animate-aparecer rounded-xl border border-slate-200 p-4" style={{ animationDelay: `${i * 70}ms` }}>
              <div className="flex items-start justify-between gap-3">
                <p className="flex items-center gap-2 font-semibold text-slate-900">
                  <Briefcase className="size-4 text-brand-700" /> {a.nombre}
                </p>
                <span className="text-2xl font-extrabold text-brand-700">{Math.round(a.pct_formal * 100)}%</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-slate-100">
                <div
                  className="h-2 rounded-full bg-brand-600 transition-all duration-700"
                  style={{ width: `${(a.pct_formal / maximo) * 100}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                con empleo formal entre migrantes similares · <span className="font-semibold">n = {a.casos}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-slate-500">{datos.nota}</p>
    </div>
  );
}