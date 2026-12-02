import { api } from "./client";
import type { EnlaceInfo, TokenOut, Usuario } from "./types";

export const authApi = {
  login: (correo: string, password: string) =>
    api<TokenOut>("/auth/login", {
      method: "POST",
      form: { username: correo, password },
      auth: false,
    }),

  me: () => api<Usuario>("/auth/me"),

  consultarEnlace: (token: string) => api<EnlaceInfo>(`/auth/enlaces/${encodeURIComponent(token)}`, { auth: false }),

  usarEnlace: (token: string, password: string) =>
    api<TokenOut>(`/auth/enlaces/${encodeURIComponent(token)}`, { method: "POST", body: { password }, auth: false }),
};