import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "./cn";

type Tono = "info" | "exito" | "aviso" | "error";

const estilos: Record<Tono, { caja: string; icono: typeof Info }> = {
  info: { caja: "bg-brand-50 border-brand-100 text-brand-800", icono: Info },
  exito: { caja: "bg-emerald-50 border-emerald-200 text-emerald-800", icono: CheckCircle2 },
  aviso: { caja: "bg-amber-50 border-amber-200 text-amber-900", icono: AlertTriangle },
  error: { caja: "bg-red-50 border-red-200 text-red-800", icono: XCircle },
};

export function Alert({ tono = "info", titulo, children, className, accion }: {
  tono?: Tono;
  titulo?: ReactNode;
  children?: ReactNode;
  className?: string;
  accion?: ReactNode;
}) {
  const { caja, icono: Icono } = estilos[tono];
  return (
    <div role={tono === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-xl border px-4 py-3 text-sm", caja, className)}>
      <Icono className="mt-0.5 size-4 shrink-0" />
      <div className="flex-1 leading-relaxed">
        {titulo && <span className="font-semibold">{titulo} </span>}
        {children}
      </div>
      {accion}
    </div>
  );
}