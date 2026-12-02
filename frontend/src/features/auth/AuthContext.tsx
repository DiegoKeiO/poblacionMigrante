import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/api/auth.api";
import { AUTH_EXPIRED_EVENT, expiracionDelToken, tokenStorage } from "@/api/client";
import type { Rol, TokenOut, Usuario } from "@/api/types";

interface AuthValor {
  usuario: Usuario | null;
  cargando: boolean;
  sesionVencida: boolean;
  minutosRestantes: number | null;
  login: (correo: string, password: string) => Promise<Usuario>;
  iniciarSesion: (t: TokenOut) => Usuario;
  logout: () => void;
}

const AuthContext = createContext<AuthValor | null>(null);

export function rutaInicio(rol: Rol): string {
  return rol === "administrador" ? "/admin" : "/casos";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(() => Boolean(tokenStorage.get()));
  const [sesionVencida, setSesionVencida] = useState(false);
  const [expira, setExpira] = useState<number | null>(() => {
    const t = tokenStorage.get();
    return t ? expiracionDelToken(t) : null;
  });
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    if (!tokenStorage.get()) return;
    authApi
      .me()
      .then(setUsuario)
      .catch(() => tokenStorage.clear())
      .finally(() => setCargando(false));
  }, []);

  useEffect(() => {
    const alVencer = () => {
      setUsuario(null);
      setExpira(null);
      setSesionVencida(true);
      queryClient.clear();
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, alVencer);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, alVencer);
  }, [queryClient]);

  useEffect(() => {
    if (!expira) return;
    const id = window.setInterval(() => setAhora(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [expira]);

  const iniciarSesion = useCallback(
    ({ access_token, usuario }: TokenOut) => {
      queryClient.clear();
      tokenStorage.set(access_token);
      setExpira(expiracionDelToken(access_token));
      setAhora(Date.now());
      setSesionVencida(false);
      setUsuario(usuario);
      setCargando(false);
      return usuario;
    },
    [queryClient],
  );

  const login = useCallback(
    async (correo: string, password: string) => iniciarSesion(await authApi.login(correo, password)),
    [iniciarSesion],
  );

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUsuario(null);
    setExpira(null);
    queryClient.clear();
  }, [queryClient]);

  const minutosRestantes = expira ? Math.max(0, Math.round((expira - ahora) / 60_000)) : null;

  const valor = useMemo(
    () => ({ usuario, cargando, sesionVencida, minutosRestantes, login, iniciarSesion, logout }),
    [usuario, cargando, sesionVencida, minutosRestantes, login, iniciarSesion, logout],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValor {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}