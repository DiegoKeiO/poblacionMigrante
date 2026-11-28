import type { ReactNode } from "react";
import { cn } from "./cn";

export type TonoBadge = "gris" | "azul" | "verde" | "ambar" | "rojo" | "violeta";

const tonos: Record<TonoBadge, string> = {
  gris: "bg-slate-100 text-slate-700",
  azul: "bg-brand-50 text-brand-700",
  verde: "bg-emerald-50 text-emerald-700",
  ambar: "bg-amber-100 text-amber-800",
  rojo: "bg-red-50 text-red-700",
  violeta: "bg-indigo-100 text-indigo-700",
};

export function Badge({ tono = "gris", children, className }: { tono?: TonoBadge; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tonos[tono], className)}>
      {children}
    </span>
  );
}