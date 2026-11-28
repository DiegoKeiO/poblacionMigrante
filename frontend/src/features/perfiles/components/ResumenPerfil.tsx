import { Calculator, Fingerprint } from "lucide-react";
import type { Catalogos } from "@/api/types";
import { Badge, cn } from "@/components/ui";
import { ETIQUETA_CORTA, PASOS, campoVisible, valorLegible, type Errores, type FormPerfil } from "../schema";

function Anillo({ valor, total }: { valor: number; total: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const pct = total ? valor / total : 0;
  return (
    <div className="relative size-16 shrink-0">
      <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="7" className="stroke-slate-200" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className={cn("transition-all duration-500", pct === 1 ? "stroke-emerald-500" : "stroke-brand-600")}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-sm font-bold">{Math.round(pct * 100)}%</span>
    </div>
  );
}

/** Panel lateral con el avance y un resumen vivo de lo ingresado. */
export function ResumenPerfil({ form, cat, codigo, estado, completados, requeridos, errores, onIrPaso }: {
  form: FormPerfil;
  cat: Catalogos;
  codigo?: string;
  estado: "nuevo" | "borrador" | "completo";
  completados: number;
  requeridos: number;
  errores: Errores;
  onIrPaso: (i: number) => void;
}) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-32">
      <div className="animate-aparecer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <Anillo valor={completados} total={requeridos} />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate font-semibold">
              <Fingerprint className="size-4 text-slate-400" />
              {codigo ?? "Perfil nuevo"}
            </p>
            <p className="text-xs text-slate-500">
              {completados} de {requeridos} campos obligatorios
            </p>
            <Badge tono={estado === "completo" ? "verde" : estado === "borrador" ? "ambar" : "gris"} className="mt-1.5">
              {estado === "completo" ? "Completo" : estado === "borrador" ? "Borrador" : "Sin guardar"}
            </Badge>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {PASOS.slice(0, 3).map((paso, i) => (
            <div key={paso.id}>
              <button onClick={() => onIrPaso(i)} className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400 hover:text-brand-700">
                {paso.titulo}
              </button>
              <dl className="space-y-1">
                {paso.campos
                  .filter((c) => campoVisible(c, form, cat))
                  .map((c) => {
                    const texto = valorLegible(c, form, cat);
                    return (
                      <div key={c} className="flex justify-between gap-3 text-sm">
                        <dt className="shrink-0 text-slate-500">{ETIQUETA_CORTA[c]}</dt>
                        <dd
                          className={cn(
                            "min-w-0 truncate text-right font-medium",
                            errores[c] ? "text-red-600" : texto ? "text-slate-900" : "text-slate-300",
                          )}
                          title={texto}
                        >
                          {texto || "—"}
                        </dd>
                      </div>
                    );
                  })}
              </dl>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3 rounded-2xl border border-dashed border-slate-300 p-4 text-xs text-slate-500">
        <Calculator className="size-4 shrink-0 text-slate-400" />
        <p>
          Los <strong>años de escolaridad</strong> y la <strong>brecha educativa</strong> se calculan en el servidor a
          partir de los niveles educativos. No se piden nombres ni documentos de identidad.
        </p>
      </div>
    </aside>
  );
}