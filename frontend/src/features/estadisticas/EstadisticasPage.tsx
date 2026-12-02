import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ApiError } from "@/api/client";
import { estadisticasApi } from "@/api/estadisticas.api";
import { Alert, Card, Cargando, cn } from "@/components/ui";
import { FiltrosBarra, PanelEstadisticas, ResumenKpis } from "@/components/estadisticas";
import { filtrosValidos, useFiltrosUrl } from "@/hooks/useFiltrosUrl";

export default function EstadisticasPage() {
  const { filtros, cambiar, limpiar, activos } = useFiltrosUrl();
  const { filtros: enviados, error } = filtrosValidos(filtros);
  const stats = useQuery({
    queryKey: ["estadisticas", "trabajador", enviados],
    queryFn: () => estadisticasApi.trabajador(enviados),
    placeholderData: keepPreviousData,
  });

  if (stats.isLoading) return <Cargando texto="Calculando estadísticas…" />;
  if (stats.isError || !stats.data)
    return <Alert tono="error">{stats.error instanceof ApiError ? stats.error.message : "No se pudieron cargar las estadísticas."}</Alert>;

  const d = stats.data;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mis estadísticas</h1>
        <p className="mt-1 text-sm text-slate-500">
          Resumen descriptivo de sus evaluaciones. Los gráficos usan la última evaluación de cada perfil.
        </p>
      </div>

      <ResumenKpis resumen={d.resumen} />

      <Card>
        <FiltrosBarra
          filtros={filtros}
          opciones={{ resultado: d.por_resultado, sexo: d.por_sexo, nacionalidad: d.por_nacionalidad }}
          onCambiar={cambiar}
          onLimpiar={limpiar}
          activos={activos}
          error={error}
          busqueda={false}
        />
        <p className="mt-3 text-sm text-slate-500">
          <strong className="text-slate-900">{d.total_filtrado}</strong> {d.total_filtrado === 1 ? "perfil coincide" : "perfiles coinciden"} con los filtros.
        </p>
      </Card>

      <div className={cn("transition-opacity", stats.isFetching && "opacity-60")}>
        <PanelEstadisticas datos={d} filtros={filtros} onCambiar={cambiar} />
      </div>
    </div>
  );
}