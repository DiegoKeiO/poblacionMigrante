import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { EnConstruccion } from "@/components/layout/EnConstruccion";
import { NoEncontrado } from "@/components/layout/NoEncontrado";
import { rutaInicio, useAuth } from "@/features/auth/AuthContext";
import LoginPage from "@/features/auth/LoginPage";
import ResultadoPage from "@/features/resultados/ResultadoPage";
import PerfilFormPage from "@/features/perfiles/PerfilFormPage";
import CasosPage from "@/features/casos/CasosPage";
import EstadisticasPage from "@/features/estadisticas/EstadisticasPage";
import { RequireAuth, SoloInvitados } from "@/features/auth/RequireAuth";

function Inicio() {
  const { usuario, cargando } = useAuth();
  if (cargando) return null;
  return <Navigate to={usuario ? rutaInicio(usuario.rol) : "/login"} replace />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />

      <Route element={<SoloInvitados />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Trabajador de ONG */}
      <Route element={<RequireAuth rol="trabajador" />}>
        <Route element={<AppLayout />}>
          <Route path="/casos" element={<CasosPage />} />
          <Route path="/perfiles/nuevo" element={<PerfilFormPage />} />
          <Route path="/perfiles/:id/editar" element={<PerfilFormPage />} />
          <Route path="/resultados/:id" element={<ResultadoPage />} />
          <Route path="/estadisticas" element={<EstadisticasPage />} />
        </Route>
      </Route>

      {/* Administrador */}
      <Route element={<RequireAuth rol="administrador" />}>
        <Route element={<AppLayout />}>
          <Route path="/admin" element={<EnConstruccion titulo="Dashboard institucional" />} />
        </Route>
      </Route>

      <Route path="*" element={<NoEncontrado />} />
    </Routes>
  );
}