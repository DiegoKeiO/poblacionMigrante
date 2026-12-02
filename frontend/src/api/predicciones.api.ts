import { api, descargar } from "./client";
import type { Prediccion, PrediccionResumen } from "./types";

export const prediccionesApi = {
  ejecutar: (perfilId: string) => api<Prediccion>("/predicciones", { method: "POST", body: { perfil_id: perfilId } }),

  obtener: (id: string) => api<Prediccion>(`/predicciones/${id}`),

  listarPorPerfil: (perfilId: string) => api<PrediccionResumen[]>("/predicciones", { query: { perfil_id: perfilId } }),

  descargarPdf: (id: string, nombre?: string) =>
    descargar(`/predicciones/${id}/pdf`, undefined, nombre ?? `informe_${id}.pdf`),
};