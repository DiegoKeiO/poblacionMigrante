import { api } from "./client";
import type { Institucion, RegistroIn, TokenOut, Usuario } from "./types";

export const authApi = {
  instituciones: () => api<Institucion[]>("/auth/instituciones", { auth: false }),

  registro: (datos: RegistroIn) =>
    api<Usuario>("/auth/registro", { method: "POST", body: datos, auth: false }),

  login: (correo: string, password: string) =>
    api<TokenOut>("/auth/login", {
      method: "POST",
      form: { username: correo, password },
      auth: false,
    }),

  me: () => api<Usuario>("/auth/me"),
};