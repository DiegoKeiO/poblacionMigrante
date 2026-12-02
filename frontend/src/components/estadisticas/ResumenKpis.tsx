import { ClipboardCheck, FilePen, Hourglass, Repeat, Users } from "lucide-react";
import type { Estadisticas } from "@/api/types";
import { KpiCard } from "./KpiCard";

export function ResumenKpis({ resumen, onBorradores, borradoresActivo }: {
  resumen: Estadisticas["resumen"];
  onBorradores?: () => void;
  borradoresActivo?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <KpiCard titulo="Perfiles registrados" valor={resumen.perfiles_registrados} icono={Users} />
      <KpiCard titulo="Perfiles evaluados" valor={resumen.perfiles_evaluados} icono={ClipboardCheck} tono="verde" />
      <KpiCard
        titulo="Evaluaciones realizadas"
        valor={resumen.evaluaciones_realizadas}
        detalle={resumen.perfiles_evaluados ? `${(resumen.evaluaciones_realizadas / resumen.perfiles_evaluados).toFixed(1)} por perfil` : undefined}
        icono={Repeat}
        tono="violeta"
      />
      <KpiCard titulo="Borradores" valor={resumen.borradores} icono={FilePen} tono="ambar" onClick={onBorradores} activo={borradoresActivo} detalle={onBorradores ? "Ver y continuar" : undefined} />
      <KpiCard titulo="Pendientes de evaluar" valor={resumen.pendientes_de_evaluar} icono={Hourglass} tono="gris" detalle="Completos sin predicción" />
    </div>
  );
}