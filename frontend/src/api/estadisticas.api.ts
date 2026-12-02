import { api, descargar } from "./client";
import type { AdminEstadisticas, Estadisticas, FiltrosHistorial, HistorialItem, Paginado } from "./types";

export const historialApi = {
  listar: (filtros: FiltrosHistorial, page = 1, page_size = 10) =>
    api<Paginado<HistorialItem>>("/historial", { query: { ...filtros, page, page_size } }),
};

export const estadisticasApi = {
  trabajador: (filtros: FiltrosHistorial) => api<Estadisticas>("/estadisticas", { query: filtros }),

  admin: (filtros: FiltrosHistorial) => api<AdminEstadisticas>("/admin/estadisticas", { query: filtros }),

  exportar: (formato: "csv" | "pdf", filtros: FiltrosHistorial) =>
    descargar("/admin/estadisticas/exportar", { ...filtros, formato }, `consolidado.${formato}`),
};