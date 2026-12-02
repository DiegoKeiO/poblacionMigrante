import type { Nivel, NivelOut } from "@/api/types";
import { cn } from "@/components/ui";

const PALETAS: Record<"desempleo" | "formalidad", Record<Nivel, string>> = {
  desempleo: { Bajo: "bg-[#3E8E5A]", Medio: "bg-[#D9A21B]", Alto: "bg-[#C0504D]" },
  formalidad: { Bajo: "bg-[#C0504D]", Medio: "bg-[#D9A21B]", Alto: "bg-[#3E8E5A]" },
};
const TEXTO: Record<string, string> = { "bg-[#3E8E5A]": "text-[#2f6e45]", "bg-[#D9A21B]": "text-[#9a720f]", "bg-[#C0504D]": "text-[#a43f3c]" };
const NIVELES: Nivel[] = ["Bajo", "Medio", "Alto"];

export function MedidorNivel({ titulo, tipo, nivel }: { titulo: string; tipo: "desempleo" | "formalidad"; nivel: NivelOut }) {
  const paleta = PALETAS[tipo];
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-slate-800">{titulo}</p>
        <p className={cn("text-lg font-bold", TEXTO[paleta[nivel.nivel]])}>{nivel.nivel}</p>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5" role="img" aria-label={`${titulo}: ${nivel.nivel}`}>
        {NIVELES.map((n) => {
          const activo = n === nivel.nivel;
          return (
            <div key={n} className="text-center">
              <div
                className={cn(
                  "h-2.5 rounded-full transition-all duration-500",
                  activo ? cn(paleta[n], "scale-y-125 shadow-sm") : "bg-slate-200",
                )}
              />
              <span className={cn("mt-1 block text-[11px]", activo ? "font-bold text-slate-900" : "text-slate-400")}>{n}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500">{nivel.lectura}</p>
    </div>
  );
}