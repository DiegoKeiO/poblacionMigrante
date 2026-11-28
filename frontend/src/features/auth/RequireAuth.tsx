import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { Rol } from "@/api/types";
import { Cargando } from "@/components/ui";
import { rutaInicio, useAuth } from "./AuthContext";

export function RequireAuth({ rol }: { rol?: Rol }) {
  const { usuario, cargando } = useAuth();
  const location = useLocation();

  if (cargando) return <Cargando texto="Verificando sesión…" />;
  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  if (rol && usuario.rol !== rol) return <Navigate to={rutaInicio(usuario.rol)} replace />;
  return <Outlet />;
}

export function SoloInvitados() {
  const { usuario, cargando } = useAuth();
  if (cargando) return <Cargando texto="Verificando sesión…" />;
  if (usuario) return <Navigate to={rutaInicio(usuario.rol)} replace />;
  return <Outlet />;
}