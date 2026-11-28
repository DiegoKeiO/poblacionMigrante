import { AlertCircle, Check } from "lucide-react";
import { cn } from "@/components/ui";

export interface PasoEstado {
  titulo: string;
  descripcion: string;
  completo: boolean;
  conErrores: boolean;
}

export function Stepper({ pasos, actual, onIr }: { pasos: PasoEstado[]; actual: number; onIr: (i: number) => void }) {
  return (
    <ol className="grid grid-cols-2 gap-2 md:grid-cols-4">
      {pasos.map((p, i) => {
        const activo = i === actual;
        return (
          <li key={p.titulo}>
            <button
              type="button"
              onClick={() => onIr(i)}
              aria-current={activo ? "step" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all",
                activo ? "border-brand-600 bg-brand-50/60 ring-1 ring-brand-600" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50",
              )}
            >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors",
                  p.conErrores
                    ? "bg-red-100 text-red-700"
                    : p.completo
                      ? "bg-emerald-500 text-white"
                      : activo
                        ? "bg-brand-700 text-white"
                        : "bg-slate-100 text-slate-500",
                )}
              >
                {p.conErrores ? <AlertCircle className="size-4" /> : p.completo ? <Check className="size-4" /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={cn("block truncate text-sm font-semibold", activo ? "text-brand-800" : "text-slate-800")}>{p.titulo}</span>
                <span className="block truncate text-xs text-slate-500">{p.descripcion}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}