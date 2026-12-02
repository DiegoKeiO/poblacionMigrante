import { api } from "./client";
import type { Verificacion } from "./types";

export const verificacionApi = {
  porEnlace: (prediccionId: string, codigo: string) =>
    api<Verificacion>(`/verificar/${encodeURIComponent(prediccionId)}`, { query: { codigo }, auth: false }),

  porCodigos: (perfil: string, codigo: string) =>
    api<Verificacion>("/verificar", { query: { perfil, codigo }, auth: false }),
};