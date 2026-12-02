import type { ReactNode } from "react";
import type { Estadisticas, FiltrosHistorial } from "@/api/types";
import { Card } from "@/components/ui";
import { COLOR_NIVEL_DESEMPLEO, COLOR_NIVEL_FORMALIDAD } from "@/lib/colores";
import { BarrasDistribucion } from "./BarrasDistribucion";
import { DonaResultado } from "./DonaResultado";
import { GraficoActividad } from "./GraficoActividad";
import { GraficoEdad } from "./GraficoEdad";

export function PanelEstadisticas({ datos, filtros, onCambiar, antes }: {
  datos: Estadisticas;
  filtros: FiltrosHistorial;
  onCambiar: (c: Partial<FiltrosHistorial>) => void;
  antes?: ReactNode;
}) {
  const alternar = (campo: "resultado" | "sexo" | "nacionalidad") => (clave: string) =>
    onCambiar({ [campo]: filtros[campo] === clave ? undefined : clave });

  return (
    <div className="space-y-6">
      {antes}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card titulo="Resultado de la predicción" subtitulo="Última evaluación de cada perfil. Haga clic para filtrar.">
          <DonaResultado
            items={datos.por_resultado}
            total={datos.total_filtrado}
            seleccionado={filtros.resultado || undefined}
            onSeleccionar={alternar("resultado")}
          />
        </Card>
        <Card titulo="Niveles calibrados" subtitulo="En desempleo «Alto» es malo; en formalidad «Alto» es bueno.">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Riesgo de desempleo</p>
              <BarrasDistribucion items={datos.por_nivel_desempleo} colores={COLOR_NIVEL_DESEMPLEO} />
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Probabilidad de empleo formal</p>
              <BarrasDistribucion items={datos.por_nivel_formalidad} colores={COLOR_NIVEL_FORMALIDAD} />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card titulo="Grupos de edad">
          <GraficoEdad items={datos.por_edad} />
        </Card>
        <Card titulo="Sexo" subtitulo="Haga clic para filtrar.">
          <BarrasDistribucion items={datos.por_sexo} seleccionado={filtros.sexo} onSeleccionar={alternar("sexo")} />
        </Card>
        <Card titulo="Nacionalidad" subtitulo="Haga clic para filtrar.">
          <BarrasDistribucion items={datos.por_nacionalidad} seleccionado={filtros.nacionalidad} onSeleccionar={alternar("nacionalidad")} />
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card titulo="Áreas de orientación más recomendadas" subtitulo="% de perfiles que recibieron al menos una recomendación del área.">
          <BarrasDistribucion items={datos.areas_recomendadas} colorPorDefecto="#1F3A5F" vacio="Sin recomendaciones con estos filtros." />
        </Card>
        <Card titulo="Actividad de los últimos 12 meses" subtitulo="Evaluaciones realizadas por mes (no depende de los filtros).">
          <GraficoActividad datos={datos.actividad_mensual} />
        </Card>
      </div>
    </div>
  );
}