import { api } from "./client";
import type { Catalogos, EstadoFormulario, Paginado, Perfil, PerfilIn } from "./types";

export const perfilesApi = {
  catalogos: () => api<Catalogos>("/perfiles/catalogos"),

  listar: (params: { estado?: EstadoFormulario; q?: string; page?: number; page_size?: number } = {}) =>
    api<Paginado<Perfil>>("/perfiles", { query: params }),

  obtener: (id: string) => api<Perfil>(`/perfiles/${id}`),

  crear: (payload: PerfilIn) => api<Perfil>("/perfiles", { method: "POST", body: payload }),

  actualizar: (id: string, payload: PerfilIn) => api<Perfil>(`/perfiles/${id}`, { method: "PUT", body: payload }),

  eliminar: (id: string) => api<void>(`/perfiles/${id}`, { method: "DELETE" }),
};