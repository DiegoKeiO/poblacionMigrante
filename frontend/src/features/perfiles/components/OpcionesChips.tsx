import { Check } from "lucide-react";
import type { Opcion } from "@/api/types";
import { cn } from "@/components/ui";

export function OpcionesChips({ id, opciones, valor, onChange, invalido, permitirVacio }: {
  id: string;
  opciones: Opcion[];
  valor: string;
  onChange: (valor: string) => void;
  invalido?: boolean;
  permitirVacio?: boolean;
}) {
  return (
    <div id={id} role="radiogroup" className="flex flex-wrap gap-2">
      {opciones.map((o) => {
        const activo = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => onChange(activo && permitirVacio ? "" : o.valor)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
              activo
                ? "border-brand-600 bg-brand-50 text-brand-800 shadow-sm ring-1 ring-brand-600"
                : invalido
                  ? "border-red-300 bg-white text-slate-700 hover:border-red-400"
                  : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50",
            )}
          >
            {activo && <Check className="size-3.5" />}
            {o.etiqueta}
          </button>
        );
      })}
    </div>
  );
}