import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ClipboardList, FilePen, UserPlus } from "lucide-react";
import { ApiError } from "@/api/client";
import { estadisticasApi, historialApi } from "@/api/estadisticas.api";
import { Alert, Button, Card, Cargando, cn, Paginacion } from "@/components/ui";
import { FiltrosBarra, ResumenKpis } from "@/components/estadisticas";
import { filtrosValidos, useFiltrosUrl } from "@/hooks/useFiltrosUrl";
import { ListaBorradores } from "./ListaBorradores";
import { TablaEvaluados } from "./TablaEvaluados";

const TAMANO = 10;

export default function CasosPage() {
  const { filtros, page, cambiar, irAPagina, limpiar, activos, params, setParams } = useFiltrosUrl();
  const { filtros: enviados, error } = filtrosValidos(filtros);
  const tab = params.get("tab") === "borradores" ? "borradores" : "evaluados";

  const setTab = (t: "evaluados" | "borradores") =>
    setParams(
      (prev) => {
        const sig = new URLSearchParams(prev);
        if (t === "borradores") sig.set("tab", t);
        else sig.delete("tab");
        return sig;
      },
      { replace: true },
    );

  const stats = useQuery({ queryKey: ["estadisticas", "trabajador", enviados], queryFn: () => estadisticasApi.trabajador(enviados), placeholderData: keepPreviousData });
  const historial = useQuery({
    queryKey: ["historial", enviados, page],
    queryFn: () => historialApi.listar(enviados, page, TAMANO),
    placeholderData: keepPreviousData,
    enabled: tab === "evaluados",
  });

  const opciones = stats.data
    ? { resultado: stats.data.por_resultado, sexo: stats.data.por_sexo, nacionalidad: stats.data.por_nacionalidad }
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mis casos</h1>
          <p className="mt-1 text-sm text-slate-500">Perfiles que registró y su última evaluación. Haga clic en una fila para ver el resultado.</p>
        </div>
        <Link to="/perfiles/nuevo">
          <Button>
            <UserPlus className="size-4" /> Nueva evaluación
          </Button>
        </Link>
      </div>

      {stats.data && (
        <ResumenKpis
          resumen={stats.data.resumen}
          onBorradores={() => setTab(tab === "borradores" ? "evaluados" : "borradores")}
          borradoresActivo={tab === "borradores"}
        />
      )}

      <Card className="p-0 sm:p-0">
        {/* Pestañas */}
        <div className="flex gap-1 border-b border-slate-200 px-4 pt-3 sm:px-6">
          {(
            [
              ["evaluados", "Evaluados", ClipboardList, stats.data?.resumen.perfiles_evaluados],
              ["borradores", "Borradores", FilePen, stats.data?.resumen.borradores],
            ] as const
          ).map(([id, texto, Icono, n]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "-mb-px flex items-center gap-2 border-b-2 px-3 pb-3 pt-1 text-sm font-semibold transition-colors",
                tab === id ? "border-brand-700 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800",
              )}
            >
              <Icono className="size-4" /> {texto}
              {n !== undefined && (
                <span className={cn("rounded-full px-2 py-0.5 text-xs", tab === id ? "bg-brand-50" : "bg-slate-100")}>{n}</span>
              )}
            </button>
          ))}
        </div>

        <div className="space-y-5 p-6">
          {tab === "evaluados" ? (
            <>
              <FiltrosBarra filtros={filtros} opciones={opciones} onCambiar={cambiar} onLimpiar={limpiar} activos={activos} error={error} />
              {historial.isLoading ? (
                <Cargando texto="Cargando casos…" />
              ) : historial.isError ? (
                <Alert tono="error">{historial.error instanceof ApiError ? historial.error.message : "No se pudo cargar el historial."}</Alert>
              ) : (
                <div className={cn("space-y-4 transition-opacity", historial.isFetching && "opacity-60")}>
                  <TablaEvaluados items={historial.data?.items ?? []} hayFiltros={activos > 0} />
                  {historial.data && (
                    <Paginacion page={page} pageSize={TAMANO} total={historial.data.total} onCambiar={irAPagina} />
                  )}
                </div>
              )}
            </>
          ) : (
            <ListaBorradores />
          )}
        </div>
      </Card>
    </div>
  );
}