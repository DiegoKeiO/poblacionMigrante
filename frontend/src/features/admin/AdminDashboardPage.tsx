import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FileDown, FileSpreadsheet, Lock, UserRound } from "lucide-react";
import { ApiError } from "@/api/client";
import { estadisticasApi } from "@/api/estadisticas.api";
import type { ItemDistribucion } from "@/api/types";
import { Alert, Button, Card, Cargando, cn, Field, Select } from "@/components/ui";
import { BarrasDistribucion, FiltrosBarra, PanelEstadisticas, ResumenKpis } from "@/components/estadisticas";
import { useAuth } from "@/features/auth/AuthContext";
import { filtrosValidos, useFiltrosUrl } from "@/hooks/useFiltrosUrl";

export default function AdminDashboardPage() {
  const { usuario } = useAuth();
  const { filtros, cambiar, limpiar, activos } = useFiltrosUrl();
  const { filtros: enviados, error } = filtrosValidos(filtros);
  const [exportando, setExportando] = useState<"csv" | "pdf" | null>(null);
  const [errorExportar, setErrorExportar] = useState<string | null>(null);

  const stats = useQuery({
    queryKey: ["estadisticas", "admin", enviados],
    queryFn: () => estadisticasApi.admin(enviados),
    placeholderData: keepPreviousData,
  });

  async function exportar(formato: "csv" | "pdf") {
    setErrorExportar(null);
    setExportando(formato);
    try {
      await estadisticasApi.exportar(formato, enviados);
    } catch (e) {
      setErrorExportar(e instanceof ApiError ? e.message : "No se pudo exportar.");
    } finally {
      setExportando(null);
    }
  }

  if (stats.isLoading) return <Cargando texto="Calculando estadísticas de la institución…" />;
  if (stats.isError || !stats.data)
    return <Alert tono="error">{stats.error instanceof ApiError ? stats.error.message : "No se pudieron cargar las estadísticas."}</Alert>;

  const d = stats.data;
  const totalTrab = d.por_trabajador.reduce((s, t) => s + t.perfiles_evaluados, 0);
  const porTrabajador: ItemDistribucion[] = d.por_trabajador.map((t) => ({
    clave: t.usuario_id,
    etiqueta: t.nombre,
    cantidad: t.perfiles_evaluados,
    porcentaje: totalTrab ? (100 * t.perfiles_evaluados) / totalTrab : 0,
  }));

  return (
    <div className="space-y-6">
      {/* Encabezado institucional */}
      <div className="relative overflow-hidden rounded-2xl bg-night p-6 text-white">
        <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-100">Dashboard institucional</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">{usuario?.institucion?.nombre ?? "Mi institución"}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-300">
              <Lock className="size-3.5" /> Solo datos agregados: el administrador no accede a perfiles individuales.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variante="claro" onClick={() => exportar("csv")} cargando={exportando === "csv"} disabled={exportando !== null}>
              {exportando !== "csv" && <FileSpreadsheet className="size-4" />} Exportar CSV
            </Button>
            <Button variante="claro" onClick={() => exportar("pdf")} cargando={exportando === "pdf"} disabled={exportando !== null}>
              {exportando !== "pdf" && <FileDown className="size-4" />} Informe PDF
            </Button>
          </div>
        </div>
      </div>
      {errorExportar && <Alert tono="error">{errorExportar}</Alert>}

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
          extra={
            <Field label="Trabajador(a)" htmlFor="f-trabajador" className="max-w-xs">
              <Select id="f-trabajador" value={filtros.trabajador_id ?? ""} onChange={(e) => cambiar({ trabajador_id: e.target.value || undefined })} className="h-10">
                <option value="">Todo el equipo</option>
                {d.por_trabajador.map((t) => (
                  <option key={t.usuario_id} value={t.usuario_id}>
                    {t.nombre}
                  </option>
                ))}
              </Select>
            </Field>
          }
        />
        <p className="mt-3 text-sm text-slate-500">
          <strong className="text-slate-900">{d.total_filtrado}</strong> {d.total_filtrado === 1 ? "perfil coincide" : "perfiles coinciden"} con los filtros. La exportación usa los mismos filtros.
        </p>
      </Card>

      <div className={cn("transition-opacity", stats.isFetching && "opacity-60")}>
        <PanelEstadisticas
          datos={d}
          filtros={filtros}
          onCambiar={cambiar}
          antes={
            <Card titulo="Perfiles evaluados por trabajador(a)" subtitulo="Haga clic en una persona para ver solo sus evaluaciones.">
              {porTrabajador.length === 0 ? (
                <p className="flex items-center gap-2 py-6 text-sm text-slate-500">
                  <UserRound className="size-4" /> Aún no hay trabajadores en la institución.
                </p>
              ) : (
                <BarrasDistribucion
                  items={porTrabajador}
                  colorPorDefecto="#4f46e5"
                  seleccionado={filtros.trabajador_id}
                  onSeleccionar={(id) => cambiar({ trabajador_id: filtros.trabajador_id === id ? undefined : id })}
                />
              )}
            </Card>
          }
        />
      </div>
    </div>
  );
}