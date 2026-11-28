import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, ClipboardList, LayoutDashboard, LogOut, UserPlus, type LucideIcon } from "lucide-react";
import { authApi } from "@/api/auth.api";
import type { Rol } from "@/api/types";
import { useAuth } from "@/features/auth/AuthContext";
import { Alert, Badge, cn } from "@/components/ui";
import { Logo } from "./Logo";

interface ItemNav {
  to: string;
  texto: string;
  icono: LucideIcon;
  end?: boolean;
}

const NAV: Record<Rol, ItemNav[]> = {
  trabajador: [
    { to: "/casos", texto: "Mis casos", icono: ClipboardList },
    { to: "/perfiles/nuevo", texto: "Nueva evaluación", icono: UserPlus },
    { to: "/estadisticas", texto: "Estadísticas", icono: BarChart3 },
  ],
  administrador: [{ to: "/admin", texto: "Dashboard institucional", icono: LayoutDashboard, end: true }],
};

const ROL_LEGIBLE: Record<Rol, string> = { trabajador: "Trabajador de ONG", administrador: "Administrador" };

function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter((p) => p && !p.endsWith("."))
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function AppLayout() {
  const { usuario, logout, minutosRestantes } = useAuth();
  const navigate = useNavigate();
  const instituciones = useQuery({ queryKey: ["instituciones"], queryFn: authApi.instituciones, staleTime: Infinity });

  if (!usuario) return null;
  const institucion = instituciones.data?.find((i) => i.id === usuario.institucion_id);
  const nombreInstitucion = institucion?.siglas || institucion?.nombre;

  const salir = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo subtitulo={nombreInstitucion ? `Apoyo al diagnóstico de empleabilidad · ${nombreInstitucion}` : undefined} />

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-900">{usuario.nombre_completo}</p>
              <Badge tono={usuario.rol === "administrador" ? "violeta" : "verde"}>{ROL_LEGIBLE[usuario.rol]}</Badge>
            </div>
            <span className="grid size-9 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700 ring-1 ring-brand-100">
              {iniciales(usuario.nombre_completo)}
            </span>
            <button
              onClick={salir}
              className="grid size-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-red-600"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
          {NAV[usuario.rol].map(({ to, texto, icono: Icono, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2 whitespace-nowrap border-b-2 px-3 pb-3 pt-1 text-sm font-medium transition-colors",
                  isActive
                    ? "border-brand-700 text-brand-700"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800",
                )
              }
            >
              <Icono className="size-4" />
              {texto}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {minutosRestantes !== null && minutosRestantes <= 5 && (
          <Alert tono="aviso" titulo="Su sesión está por vencer." className="mb-6">
            Quedan {minutosRestantes} min. Guarde su trabajo; luego tendrá que volver a ingresar.
          </Alert>
        )}
        <Outlet />
      </main>
    </div>
  );
}