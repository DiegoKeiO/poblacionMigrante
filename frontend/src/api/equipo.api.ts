import { api } from "./client";
import type { EnlaceGenerado, Miembro } from "./types";

export const equipoApi = {
  listar: () => api<Miembro[]>("/admin/equipo"),

  invitar: (nombre_completo: string, correo: string) =>
    api<EnlaceGenerado>("/admin/equipo/invitaciones", { method: "POST", body: { nombre_completo, correo } }),

  generarEnlace: (id: string) => api<EnlaceGenerado>(`/admin/equipo/${id}/enlace`, { method: "POST" }),

  cambiarEstado: (id: string, activo: boolean) => api<Miembro>(`/admin/equipo/${id}`, { method: "PATCH", body: { activo } }),
};