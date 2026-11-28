import { AlertCircle, CheckCircle2, CircleDashed, ShieldAlert } from "lucide-react";
import { Spinner } from "@/components/ui";
import type { EstadoAutoguardado } from "../hooks/useAutoguardado";

const hora = (d: Date) => d.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });

export function EstadoGuardado({ estado, ultimo, sinConsentimiento, conErrores, esCompleto, onReintentar }: {
  estado: EstadoAutoguardado;
  ultimo: Date | null;
  sinConsentimiento: boolean;
  conErrores: boolean;
  esCompleto: boolean;
  onReintentar: () => void;
}) {
  const base = "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold";

  if (sinConsentimiento)
    return (
      <span className={`${base} bg-amber-100 text-amber-800`}>
        <ShieldAlert className="size-3.5" /> Marque el consentimiento para guardar
      </span>
    );
  if (conErrores && !esCompleto)
    return (
      <span className={`${base} bg-amber-100 text-amber-800`}>
        <AlertCircle className="size-3.5" /> Corrija los campos marcados para guardar
      </span>
    );
  if (estado === "guardando")
    return (
      <span className={`${base} bg-brand-50 text-brand-700`}>
        <Spinner className="size-3" /> Guardando…
      </span>
    );
  if (estado === "error")
    return (
      <button onClick={onReintentar} className={`${base} bg-red-50 text-red-700 hover:bg-red-100`}>
        <AlertCircle className="size-3.5" /> No se pudo guardar · Reintentar
      </button>
    );
  if (estado === "pendiente")
    return (
      <span className={`${base} bg-slate-100 text-slate-600`}>
        <CircleDashed className="size-3.5" /> {esCompleto ? "Cambios sin guardar" : "Guardando en unos segundos…"}
      </span>
    );
  if (ultimo)
    return (
      <span className={`${base} bg-emerald-50 text-emerald-700`}>
        <CheckCircle2 className="size-3.5" /> {esCompleto ? "Guardado" : "Borrador guardado"} {hora(ultimo)}
      </span>
    );
  return null;
}