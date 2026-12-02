import type { LucideIcon } from "lucide-react";
import { cn } from "@/components/ui";

export function KpiCard({ titulo, valor, detalle, icono: Icono, tono = "azul", onClick, activo }: {
  titulo: string;
  valor: number | string;
  detalle?: string;
  icono: LucideIcon;
  tono?: "azul" | "verde" | "ambar" | "gris" | "violeta";
  onClick?: () => void;
  activo?: boolean;
}) {
  const tonos = {
    azul: "bg-brand-50 text-brand-700",
    verde: "bg-emerald-50 text-emerald-700",
    ambar: "bg-amber-50 text-amber-700",
    gris: "bg-slate-100 text-slate-600",
    violeta: "bg-indigo-50 text-indigo-700",
  };
  const Contenedor = onClick ? "button" : "div";
  return (
    <Contenedor
      onClick={onClick}
      className={cn(
        "flex animate-aparecer items-center gap-4 rounded-2xl border bg-white p-4 text-left shadow-sm transition",
        activo ? "border-brand-600 ring-1 ring-brand-600" : "border-slate-200",
        onClick && "hover:-translate-y-0.5 hover:shadow-md",
      )}
    >
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tonos[tono])}>
        <Icono className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-extrabold tracking-tight text-slate-900">
          {typeof valor === "number" ? valor.toLocaleString("es-PE") : valor}
        </p>
        <p className="truncate text-xs font-medium text-slate-500">{titulo}</p>
        {detalle && <p className="truncate text-[11px] text-slate-400">{detalle}</p>}
      </div>
    </Contenedor>
  );
}